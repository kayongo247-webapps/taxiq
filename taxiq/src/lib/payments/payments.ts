import 'server-only';
import { randomBytes } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne, execute, withTransaction, type TxClient } from '@/lib/db/client';
import { ClientError } from '@/lib/api/handler';
import { getPaymentProvider, type PaymentChannel, type ProviderStatus } from './index';

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * PAYMENT STATE MACHINE
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *                        ┌──────────────────────────┐
 *      user picks tool   │  (no row yet)            │
 *      + phone + telco   └───────────┬──────────────┘
 *                                    │ initiatePayment()
 *                                    │ • amount read from `tools` SERVER-SIDE
 *                                    │ • row INSERTed BEFORE the provider call
 *                                    ▼
 *                        ┌──────────────────────────┐
 *                        │  pending                 │  provider_ref = NULL
 *                        │  (row exists, no ref)    │
 *                        └───────────┬──────────────┘
 *                                    │ provider.charge() returns ref
 *                                    │ → UPDATE … SET provider_ref = ?
 *                                    ▼
 *                        ┌──────────────────────────┐
 *          ┌─────────────│  pending (ref known)     │─────────────┐
 *          │             └───────────┬──────────────┘             │
 *          │                         │                            │
 *  webhook │                  poll   │                    expiry  │
 *  arrives │                  finds  │                    sweep   │
 *          ▼                         ▼                            ▼
 *  ┌───────────────┐         ┌───────────────┐          ┌──────────────┐
 *  │   success     │         │    failed     │          │   expired    │
 *  │ + entitlement │         │ + reason      │          │ (no grant)   │
 *  │ + document    │         └───────────────┘          └──────────────┘
 *  │ + invoice     │                 │                         │
 *  └───────────────┘                 └────── retry ────────────┘
 *          │                                  (new row)
 *          └── TERMINAL. Never re-granted; see settleSuccess().
 *
 * ───────────────────────────────────────────────────────────────────────────
 * RACE 1 — the webhook arrives before the client finishes polling,
 *          or even before we have committed provider_ref.
 * ───────────────────────────────────────────────────────────────────────────
 * Paypack's cashin accepts no metadata field, so `provider_ref` is the only
 * join key and it does not exist until cashin RETURNS. A fast callback can
 * therefore land while we are still in the `await`, i.e. for a ref no row
 * carries yet.
 *
 * Resolution: the webhook handler NEVER requires a matching payment row. It
 * always records the event (keyed by the provider's unique event_id) and
 * returns 200. Settlement then happens in whichever of these runs second:
 *   • the webhook itself, if the row already has the ref; or
 *   • reconcileByRef(), called by the status-poll endpoint, which sweeps
 *     recorded-but-unprocessed events for that ref.
 * Both paths funnel into the same settle() call, which is idempotent. So
 * arrival order genuinely does not matter — neither ordering loses the payment,
 * and neither grants twice.
 *
 * ───────────────────────────────────────────────────────────────────────────
 * RACE 2 — the webhook arrives during a redeploy.
 * ───────────────────────────────────────────────────────────────────────────
 * On Hostinger a redeploy replaces the running process. A callback delivered in
 * that window hits no listener, and Paypack does not document retry behaviour
 * (docs/PAYMENTS.md §3b), so we must assume it is simply LOST.
 *
 * Resolution: the webhook is the fast path, never the only path. The status
 * poll independently calls provider.lookup(ref) and can settle a payment
 * having never seen a callback at all. A user whose money left their phone mid
 * deploy still gets their pack, because the next poll — or their next visit to
 * My Documents — resolves it from the provider's own record.
 *
 * This is also why `payments` is a separate table from `payment_events`: the
 * intent must survive the total absence of any event.
 *
 * ───────────────────────────────────────────────────────────────────────────
 * INVARIANTS (CLAUDE.md)
 * ───────────────────────────────────────────────────────────────────────────
 * • Integer RWF only. No float touches a money path.
 * • The amount is NEVER read from the client. It comes from `tools.price_rwf`
 *   at initiation and is re-verified against the provider's reported amount
 *   before any grant.
 * • Entitlement is derived from tool_entitlements / subscriptions only. No
 *   client-supplied "paid" flag exists anywhere in this module.
 * • Every state transition that grants something runs inside one transaction.
 */

// ─── Constants ──────────────────────────────────────────────────────────────

/**
 * How long a handset prompt stays actionable.
 *
 * Mobile-money prompts commonly expire provider-side in a few minutes. 15
 * minutes is deliberately longer than that: expiring OUR row before the
 * provider expires theirs would create a window where we have written 'expired'
 * but money can still move — the one outcome that must never happen. Better to
 * hold pending a little too long and let the poll settle it.
 */
const PAYMENT_TTL_MS = 15 * 60 * 1000;

/** Paypack caps Idempotency-Key at 32 chars; 24 hex chars leaves headroom. */
const IDEMPOTENCY_KEY_BYTES = 12;

/**
 * Initiation throttle.
 *
 * Two separate keys, because they defend against different things:
 *
 * • PER USER — caps how fast one account can burn provider quota. 6 in 10
 *   minutes still allows buying every pack in the catalogue in one sitting.
 *
 * • PER DESTINATION PHONE — the important one. The phone number is supplied by
 *   the requester and does NOT have to be their own, so an attacker could enter
 *   a stranger's number and repeatedly ring their handset with mobile-money
 *   approval requests. That is harassment, and worse, a social-engineering
 *   setup: someone who sees enough prompts may eventually approve one. A
 *   per-user limit alone does not stop it, because the attacker controls how
 *   many accounts they have while the victim's number stays fixed.
 *
 * Counted from the `payments` table rather than an in-memory bucket: Hostinger
 * redeploys reset process memory (ARCHITECTURE.md notes this about the existing
 * auth limiter), and a throttle that forgets everything on deploy is not a
 * throttle. The rows are already being written, so this costs one COUNT.
 */
const INITIATE_WINDOW_MINUTES = 10;
const MAX_INITIATIONS_PER_USER = 6;
const MAX_INITIATIONS_PER_PHONE = 4;

// ─── Types ──────────────────────────────────────────────────────────────────

export type PaymentStatus = 'pending' | 'success' | 'failed' | 'expired';

export interface PaymentRow extends RowDataPacket {
  id: number;
  user_id: number;
  kind: 'pack' | 'subscription';
  tool_code: string | null;
  plan_code: string | null;
  amount_rwf: number;
  provider: string;
  provider_ref: string | null;
  channel: PaymentChannel | null;
  phone: string;
  status: PaymentStatus;
  idempotency_key: string;
  failure_reason: string | null;
  expires_at: Date;
  created_at: Date;
}

export interface InitiateResult {
  paymentId: number;
  status: PaymentStatus;
  amountRwf: number;
  /** Seconds until the pending row expires, for the waiting-state countdown. */
  expiresInSeconds: number;
}

export class PaymentError extends ClientError {}

/** MySQL duplicate-key, i.e. a unique constraint did its job. */
function isDuplicateKey(err: unknown): boolean {
  return (
    typeof err === 'object' && err !== null && (err as { code?: string }).code === 'ER_DUP_ENTRY'
  );
}

/**
 * Refuse a new initiation if this user, or this destination handset, has had too
 * many recently. See the constants above for why both are counted.
 *
 * Every attempt counts, not just failures — the abuse being prevented here is
 * made of *successful* initiations, each of which rings a phone.
 */
async function assertInitiationAllowed(userId: number, phone: string): Promise<void> {
  const row = await queryOne<RowDataPacket & { by_user: number; by_phone: number }>(
    `SELECT SUM(user_id = ?) AS by_user,
            SUM(phone   = ?) AS by_phone
       FROM payments
      WHERE created_at > NOW() - INTERVAL ? MINUTE
        AND (user_id = ? OR phone = ?)`,
    [userId, phone, INITIATE_WINDOW_MINUTES, userId, phone]
  );

  // SUM() over zero matching rows is NULL, not 0.
  const byUser = Number(row?.by_user ?? 0);
  const byPhone = Number(row?.by_phone ?? 0);

  if (byPhone >= MAX_INITIATIONS_PER_PHONE) {
    // Deliberately does not say "someone else has been targeting this number" —
    // that would confirm to an attacker that their target is on the platform.
    throw new PaymentError(
      'Too many payment requests have been sent to this number recently. Wait a few minutes and try again.'
    );
  }
  if (byUser >= MAX_INITIATIONS_PER_USER) {
    throw new PaymentError('Too many payment attempts. Wait a few minutes and try again.');
  }
}

// ─── Phone normalisation ────────────────────────────────────────────────────

/**
 * Normalise a Rwandan mobile number to E.164-without-plus: 250XXXXXXXXX.
 *
 * Accepts the shapes a real user types — `0788123456`, `788123456`,
 * `+250788123456`, with spaces or dashes — and rejects everything else. This is
 * validation, not a best-effort cleanup: a wrong number means the prompt goes
 * to a stranger's handset, so an unparseable input must fail loudly rather than
 * be guessed at.
 */
export function normaliseRwandaPhone(input: string): string {
  const digits = input.replace(/[^\d]/g, '');

  let local: string;
  if (digits.startsWith('250') && digits.length === 12) local = digits.slice(3);
  else if (digits.startsWith('0') && digits.length === 10) local = digits.slice(1);
  else if (digits.length === 9) local = digits;
  else throw new PaymentError('Enter a valid Rwandan mobile number.');

  // Rwandan mobile prefixes are 72/73 (Airtel) and 78/79 (MTN).
  if (!/^7[2389]\d{7}$/.test(local)) {
    throw new PaymentError('Enter a valid Rwandan mobile number.');
  }
  return `250${local}`;
}

/**
 * Which telco owns a prefix.
 *
 * Used only to WARN when the user's chosen channel disagrees with their number;
 * the provider decides for real, and the webhook reports what actually settled.
 * We do not silently rewrite the user's choice.
 */
export function channelForPhone(e164: string): PaymentChannel | null {
  const local = e164.slice(3);
  if (/^7[89]/.test(local)) return 'mtn';
  if (/^7[23]/.test(local)) return 'airtel';
  return null;
}

// ─── Initiation ─────────────────────────────────────────────────────────────

interface ToolPriceRow extends RowDataPacket {
  code: string;
  name: string;
  gate_type: string;
  price_rwf: number | null;
}

/**
 * Start a pack purchase.
 *
 * The amount is looked up from `tools`, never accepted from the caller. The
 * client sends a tool code and a phone number; that is all it is trusted for.
 */
export async function initiatePackPayment(args: {
  userId: number;
  toolCode: string;
  phoneInput: string;
  channel: PaymentChannel;
}): Promise<InitiateResult> {
  const phone = normaliseRwandaPhone(args.phoneInput);

  const tool = await queryOne<ToolPriceRow>(
    `SELECT code, name, gate_type, price_rwf FROM tools
      WHERE code = ? AND is_active = TRUE LIMIT 1`,
    [args.toolCode]
  );
  if (!tool) throw new PaymentError('That tool is not available.');
  if (tool.gate_type !== 'pack') {
    throw new PaymentError('That tool is not sold as a pack.');
  }
  if (tool.price_rwf === null || !Number.isInteger(tool.price_rwf) || tool.price_rwf <= 0) {
    // Fail closed rather than charge a guessed amount. The migration's CHECK
    // constraint should make this unreachable; if it fires, the data is wrong
    // and charging anyone would be worse than an error message.
    throw new PaymentError('That pack is not priced yet. Nothing has been charged.');
  }

  // Already own it? Don't take money for it twice.
  const owned = await queryOne<RowDataPacket & { n: number }>(
    `SELECT COUNT(*) AS n FROM tool_entitlements te
       JOIN tools t ON t.id = te.tool_id
      WHERE te.user_id = ? AND t.code = ?
        AND (te.expires_at IS NULL OR te.expires_at > NOW())`,
    [args.userId, args.toolCode]
  );
  if ((owned?.n ?? 0) > 0) {
    throw new PaymentError('You already own this pack. Find it under My Documents.');
  }

  // Throttle before anything else touches the provider. See the function's own
  // comment for why the destination phone is rate-limited separately from the
  // user: the phone belongs to whoever is being rung, who may not be the person
  // making the request.
  await assertInitiationAllowed(args.userId, phone);

  const provider = getPaymentProvider();
  const idempotencyKey = randomBytes(IDEMPOTENCY_KEY_BYTES).toString('hex');
  const expiresAt = new Date(Date.now() + PAYMENT_TTL_MS);

  // Insert the intent BEFORE calling the provider. If the process dies during
  // the charge, we still have a row to reconcile against; the reverse ordering
  // would leave money moving with no record that we asked for it.
  //
  // uq_payment_one_pending (migration 023) makes this insert the concurrency
  // gate: only ONE pending payment per (user, item) can exist, so two requests
  // racing here cannot both reach provider.charge() and bill the user twice.
  // The check is the database's, not this function's, because an application
  // "already pending?" query would itself be racy.
  let paymentId: number;
  try {
    const inserted = await execute(
      `INSERT INTO payments
         (user_id, kind, tool_code, amount_rwf, provider, channel, phone,
          status, idempotency_key, expires_at)
       VALUES (?, 'pack', ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [
        args.userId,
        tool.code,
        tool.price_rwf,
        provider.name,
        args.channel,
        phone,
        idempotencyKey,
        expiresAt,
      ]
    );
    paymentId = inserted.insertId;
  } catch (err) {
    if (isDuplicateKey(err)) {
      // A prompt for this exact pack is already on a handset. Point at it rather
      // than starting a second charge.
      throw new PaymentError(
        'A payment for this pack is already waiting for approval. Check your phone, or wait for it to time out before trying again.'
      );
    }
    throw err;
  }

  try {
    const charge = await provider.charge({
      amountRwf: tool.price_rwf,
      phone,
      channel: args.channel,
      idempotencyKey,
    });

    await execute(`UPDATE payments SET provider_ref = ? WHERE id = ? AND provider_ref IS NULL`, [
      charge.providerRef,
      paymentId,
    ]);

    // A callback may already have been recorded for this ref while we were
    // awaiting the charge (RACE 1). Sweep it now rather than waiting for the
    // first poll — it costs one query and removes a visible delay.
    await reconcileByRef(provider.name, charge.providerRef);
  } catch (err) {
    // The charge failed. Mark the row rather than leaving it pending, so the UI
    // shows a real failure instead of spinning until the TTL runs out.
    await execute(
      `UPDATE payments SET status = 'failed', failure_reason = ?, settled_at = NOW()
        WHERE id = ? AND status = 'pending'`,
      ['Could not reach the payment provider. You have not been charged.', paymentId]
    );
    console.error('[payments] charge failed', err);
    throw new PaymentError('Could not start the payment. You have not been charged.');
  }

  const row = await getPaymentForUser(paymentId, args.userId);
  return {
    paymentId,
    status: row?.status ?? 'pending',
    amountRwf: tool.price_rwf,
    expiresInSeconds: Math.max(0, Math.round((expiresAt.getTime() - Date.now()) / 1000)),
  };
}

// ─── Reads ──────────────────────────────────────────────────────────────────

export async function getPaymentForUser(
  paymentId: number,
  userId: number
): Promise<PaymentRow | null> {
  return queryOne<PaymentRow>(`SELECT * FROM payments WHERE id = ? AND user_id = ? LIMIT 1`, [
    paymentId,
    userId,
  ]);
}

// ─── Settlement ─────────────────────────────────────────────────────────────

export interface SettleOutcome {
  status: PaymentStatus;
  /** True only on the transition INTO success — i.e. the grant just happened. */
  granted: boolean;
  /**
   * Did THIS call move the row out of pending?
   *
   * Decided while holding the row lock, so it is the only trustworthy answer
   * under concurrency. Callers must not infer it from a status they read before
   * calling settle(): with several callbacks in flight for one ref, every one of
   * them can read 'pending' before any of them wins the lock, and each would
   * then claim to have settled the payment. Exactly one did.
   */
  appliedByThisCall: boolean;
  documentId: number | null;
  failureReason: string | null;
}

/**
 * Apply a provider-reported outcome to a payment, atomically and idempotently.
 *
 * `reportedAmountRwf` is the amount the PROVIDER says was paid. It is compared
 * against the stored pending amount before anything is granted. This is the
 * check that makes a tampered or replayed callback for a cheaper tool useless.
 */
async function settle(args: {
  paymentId: number;
  reportedStatus: ProviderStatus;
  reportedAmountRwf: number | null;
  reportedChannel: PaymentChannel | null;
  rawWebhook?: unknown;
}): Promise<SettleOutcome> {
  return withTransaction(async (tx) => {
    // Lock the row. Two concurrent settlers (a webhook and a poll landing
    // together) would otherwise both read 'pending' and both grant.
    const row = await tx.queryOne<PaymentRow>(`SELECT * FROM payments WHERE id = ? FOR UPDATE`, [
      args.paymentId,
    ]);
    if (!row) throw new PaymentError('Payment not found.', 404);

    // TERMINAL STATES ARE FINAL. This single guard is what makes a duplicate
    // webhook a no-op: the second delivery finds status = 'success' and returns
    // the existing outcome without touching entitlement, points, or documents.
    // Because the SELECT above took FOR UPDATE, concurrent callers queue here
    // and all but the first see a terminal status.
    if (row.status !== 'pending') {
      const existingDoc = await tx.queryOne<RowDataPacket & { id: number }>(
        `SELECT id FROM documents WHERE payment_id = ? LIMIT 1`,
        [row.id]
      );
      return {
        status: row.status,
        granted: false,
        appliedByThisCall: false,
        documentId: existingDoc?.id ?? null,
        failureReason: row.failure_reason,
      };
    }

    if (args.reportedStatus === 'pending') {
      return {
        status: 'pending',
        granted: false,
        appliedByThisCall: false,
        documentId: null,
        failureReason: null,
      };
    }

    if (args.reportedStatus === 'failed') {
      await tx.execute(
        `UPDATE payments SET status = 'failed', failure_reason = ?, settled_at = NOW(),
                raw_webhook = COALESCE(?, raw_webhook)
          WHERE id = ?`,
        ['The payment was declined or cancelled.', jsonOrNull(args.rawWebhook), row.id]
      );
      return {
        status: 'failed',
        granted: false,
        appliedByThisCall: true,
        documentId: null,
        failureReason: 'The payment was declined or cancelled.',
      };
    }

    // ── reportedStatus === 'success' ──────────────────────────────────────
    //
    // AMOUNT VERIFICATION. A null reported amount is treated as a FAILURE, not
    // a pass: granting on an amount we could not read would mean trusting the
    // callback's word that money arrived. Fail closed.
    if (args.reportedAmountRwf === null || args.reportedAmountRwf !== row.amount_rwf) {
      const reason = 'Payment amount did not match the price. Nothing has been granted.';
      await tx.execute(
        `UPDATE payments SET status = 'failed', failure_reason = ?, settled_at = NOW(),
                raw_webhook = COALESCE(?, raw_webhook)
          WHERE id = ?`,
        [reason, jsonOrNull(args.rawWebhook), row.id]
      );
      console.error(
        `[payments] AMOUNT MISMATCH payment=${row.id} expected=${row.amount_rwf} reported=${args.reportedAmountRwf}`
      );
      return {
        status: 'failed',
        granted: false,
        appliedByThisCall: true,
        documentId: null,
        failureReason: reason,
      };
    }

    await tx.execute(
      `UPDATE payments SET status = 'success', settled_at = NOW(),
              channel = COALESCE(?, channel),
              raw_webhook = COALESCE(?, raw_webhook)
        WHERE id = ?`,
      [args.reportedChannel, jsonOrNull(args.rawWebhook), row.id]
    );

    let documentId: number | null = null;
    if (row.kind === 'pack' && row.tool_code) {
      await grantPackEntitlement(tx, row);
      documentId = await createPackDocument(tx, row);
    }

    return {
      status: 'success',
      granted: true,
      appliedByThisCall: true,
      documentId,
      failureReason: null,
    };
  });
}

function jsonOrNull(value: unknown): string | null {
  return value === undefined || value === null ? null : JSON.stringify(value);
}

/**
 * Grant the per-tool entitlement and record the invoice, inside the caller's
 * transaction.
 *
 * Per-tool (not a role upgrade) was confirmed with the user 2026-08-05: the 8
 * pack tools carry different prices, so buying one must unlock exactly that
 * one. `tool_entitlements` has UNIQUE (user_id, tool_id, source), so INSERT
 * IGNORE makes a re-grant a no-op instead of an error.
 */
async function grantPackEntitlement(tx: TxClient, row: PaymentRow): Promise<void> {
  const tool = await tx.queryOne<RowDataPacket & { id: number; name: string }>(
    `SELECT id, name FROM tools WHERE code = ? LIMIT 1`,
    [row.tool_code]
  );
  if (!tool) {
    // A payment succeeded for a tool that has since vanished. Do not swallow
    // this: the money moved, so it must be visible rather than silently lost.
    throw new Error(`payment ${row.id} succeeded for unknown tool_code ${row.tool_code}`);
  }

  // Invoice first — tool_entitlements.invoice_id is the proof-of-payment link.
  const invoiceNumber = `INV-${row.id.toString().padStart(8, '0')}`;
  await tx.execute(
    `INSERT INTO invoices
       (invoice_number, user_id, invoice_date, amount_rwf, status, description)
     VALUES (?, ?, CURDATE(), ?, 'paid', ?)
     ON DUPLICATE KEY UPDATE status = 'paid'`,
    [invoiceNumber, row.user_id, row.amount_rwf, `Pack purchase — ${tool.name}`]
  );
  const invoice = await tx.queryOne<RowDataPacket & { id: number }>(
    `SELECT id FROM invoices WHERE invoice_number = ? LIMIT 1`,
    [invoiceNumber]
  );

  await tx.execute(
    `INSERT IGNORE INTO tool_entitlements
       (user_id, tool_id, source, invoice_id, expires_at)
     VALUES (?, ?, 'pack_purchase', ?, NULL)`,
    [row.user_id, tool.id, invoice?.id ?? null]
  );
}

/**
 * Record the purchased document.
 *
 * Stores INPUTS + the pinned rate-set version, never a rendered file — the
 * Phase 1 filesystem finding is still UNVERIFIED (ARCHITECTURE.md:359), and
 * regenerate-on-demand was confirmed with the user 2026-08-05. See
 * lib/documents/generate.ts for the render side.
 */
async function createPackDocument(tx: TxClient, row: PaymentRow): Promise<number> {
  const tool = await tx.queryOne<RowDataPacket & { name: string; category: string }>(
    `SELECT name, category FROM tools WHERE code = ? LIMIT 1`,
    [row.tool_code]
  );

  // Pin the rate set that was active AT PURCHASE. Re-reading "active" at
  // download time would let a rate change silently rewrite a document the user
  // already paid for.
  const rateSet = await tx.queryOne<RowDataPacket & { code: string }>(
    `SELECT code FROM tax_rate_sets
      WHERE country = 'Rwanda' AND is_active = TRUE
      ORDER BY effective_from DESC LIMIT 1`
  );

  const inputJson = {
    toolCode: row.tool_code,
    paymentId: row.id,
    purchasedAt: new Date().toISOString(),
    phone: row.phone,
    amountRwf: row.amount_rwf,
  };

  const res = await tx.execute(
    `INSERT INTO documents
       (user_id, payment_id, tool_code, kind, title, input_json, rate_set_version, amount_rwf)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      row.user_id,
      row.id,
      row.tool_code,
      tool?.category ?? 'pack',
      tool?.name ?? (row.tool_code as string),
      JSON.stringify(inputJson),
      rateSet?.code ?? 'RW-2026.1',
      row.amount_rwf,
    ]
  );
  return res.insertId;
}

// ─── Webhook ingestion ──────────────────────────────────────────────────────

export interface WebhookIngestResult {
  /**
   * What we actually DID. Always accompanied by a 200 except for a rejected
   * signature.
   *
   * 'settled'    — this event moved the payment out of pending.
   * 'no-op'      — the event was valid and new, but the payment was ALREADY
   *                terminal, so nothing changed. Distinct from 'settled' on
   *                purpose: reporting a late callback as "settled" when it
   *                granted nothing makes an audit log actively misleading, and
   *                this is exactly the case that arises when a provider
   *                confirms success after we expired the row.
   * 'duplicate'  — the same provider event id was already recorded.
   * 'unmatched'  — recorded, but no payment row carries this ref yet (RACE 1).
   */
  outcome: 'settled' | 'no-op' | 'duplicate' | 'unmatched' | 'rejected-signature' | 'ignored';
  paymentId: number | null;
  /** Set on 'no-op' so a log line explains why nothing happened. */
  note?: string;
}

/**
 * Ingest a raw callback.
 *
 * Returns 200 in every non-signature case, including 'unmatched'. A provider
 * that receives a 4xx may retry or may disable the endpoint; since we can
 * always reconcile later from the stored event, there is no benefit to telling
 * it we failed.
 */
export async function ingestWebhook(
  rawBody: string,
  signatureHeader: string | null
): Promise<WebhookIngestResult> {
  const provider = getPaymentProvider();

  // 1. SIGNATURE FIRST, before parsing or storing anything meaningful. An
  //    unsigned body is not evidence of anything.
  const verified = provider.verifySignature(rawBody, signatureHeader);

  let parsed;
  try {
    parsed = provider.parseWebhook(rawBody);
  } catch {
    // Unparseable. Nothing to key on, so nothing to store idempotently.
    return { outcome: 'ignored', paymentId: null };
  }

  if (!verified) {
    // Recorded, deliberately, so a forgery attempt is auditable — but flagged
    // signature_verified = FALSE, and the settle path below is never reached.
    // Storing it is not trusting it.
    await execute(
      `INSERT IGNORE INTO payment_events
         (provider, channel, provider_event_id, event_type, provider_ref,
          amount_rwf, payload, signature_verified)
       VALUES (?, ?, ?, 'transaction:processed', ?, ?, ?, FALSE)`,
      [
        provider.name,
        parsed.channel,
        parsed.eventId,
        parsed.providerRef,
        parsed.amountRwf,
        JSON.stringify(parsed.raw),
      ]
    );
    console.error(`[payments] webhook signature REJECTED event=${parsed.eventId}`);
    return { outcome: 'rejected-signature', paymentId: null };
  }

  // 2. REPLAY PROTECTION. UNIQUE (provider, provider_event_id) means a
  //    redelivered event inserts 0 rows. We detect that and stop — the payment
  //    was already handled by the first delivery.
  const ins = await execute(
    `INSERT IGNORE INTO payment_events
       (provider, channel, provider_event_id, event_type, provider_ref,
        amount_rwf, payload, signature_verified)
     VALUES (?, ?, ?, 'transaction:processed', ?, ?, ?, TRUE)`,
    [
      provider.name,
      parsed.channel,
      parsed.eventId,
      parsed.providerRef,
      parsed.amountRwf,
      JSON.stringify(parsed.raw),
    ]
  );
  if (ins.affectedRows === 0) {
    const existing = await queryOne<RowDataPacket & { payment_id: number | null }>(
      `SELECT payment_id FROM payment_events
        WHERE provider = ? AND provider_event_id = ? LIMIT 1`,
      [provider.name, parsed.eventId]
    );
    return { outcome: 'duplicate', paymentId: existing?.payment_id ?? null };
  }

  // 3. Find the payment. May legitimately not exist yet — RACE 1.
  const payment = await queryOne<PaymentRow>(
    `SELECT * FROM payments WHERE provider = ? AND provider_ref = ? LIMIT 1`,
    [provider.name, parsed.providerRef]
  );
  if (!payment) {
    // Left with processed_at = NULL so reconcileByRef() picks it up once the
    // ref lands on the payment row.
    return { outcome: 'unmatched', paymentId: null };
  }

  // Whether THIS event settled the payment is decided inside settle(), while it
  // holds the row lock — never from `payment.status` read a moment ago. With
  // several callbacks in flight for one ref, all of them can observe 'pending'
  // here before any wins the lock, and each would then report having settled it.
  // The adversarial pass caught exactly that: three concurrent webhooks, one
  // document created, but two responses claiming `settled`.
  const settled = await settle({
    paymentId: payment.id,
    reportedStatus: parsed.status,
    reportedAmountRwf: parsed.amountRwf,
    reportedChannel: parsed.channel,
    rawWebhook: parsed.raw,
  });

  await execute(
    `UPDATE payment_events SET payment_id = ?, processed_at = NOW()
      WHERE provider = ? AND provider_event_id = ?`,
    [payment.id, provider.name, parsed.eventId]
  );

  if (!settled.appliedByThisCall) {
    // Two ways to land here:
    //   • the provider confirmed success AFTER we expired the row because the
    //     user gave up — the money may genuinely have moved, so this is logged
    //     loudly rather than shrugged off; and
    //   • another callback for the same ref won the row lock first, which is
    //     normal and harmless.
    // Either way this call granted nothing, and says so.
    console.warn(
      `[payments] webhook applied nothing: payment=${payment.id} ` +
        `status=${settled.status} reported=${parsed.status} event=${parsed.eventId}`
    );
    return {
      outcome: 'no-op',
      paymentId: payment.id,
      note: `Payment was already ${settled.status}; nothing was granted.`,
    };
  }

  return { outcome: 'settled', paymentId: payment.id };
}

/**
 * Apply any stored-but-unprocessed events for a ref.
 *
 * This is the other half of RACE 1: it settles a payment from an event that
 * arrived before the payment row knew its own ref.
 */
export async function reconcileByRef(providerName: string, providerRef: string): Promise<void> {
  const events = await query<
    RowDataPacket & {
      provider_event_id: string;
      amount_rwf: number | null;
      payload: unknown;
    }
  >(
    `SELECT provider_event_id, amount_rwf, payload FROM payment_events
      WHERE provider = ? AND provider_ref = ?
        AND processed_at IS NULL AND signature_verified = TRUE`,
    [providerName, providerRef]
  );
  if (events.length === 0) return;

  const payment = await queryOne<PaymentRow>(
    `SELECT * FROM payments WHERE provider = ? AND provider_ref = ? LIMIT 1`,
    [providerName, providerRef]
  );
  if (!payment) return;

  const provider = getPaymentProvider();
  for (const evt of events) {
    // Re-parse from the stored payload so status/channel come from the same
    // normalisation path as a live callback, not a second interpretation.
    const parsed = provider.parseWebhook(
      typeof evt.payload === 'string' ? evt.payload : JSON.stringify(evt.payload)
    );
    await settle({
      paymentId: payment.id,
      reportedStatus: parsed.status,
      reportedAmountRwf: parsed.amountRwf,
      reportedChannel: parsed.channel,
      rawWebhook: parsed.raw,
    });
    await execute(
      `UPDATE payment_events SET payment_id = ?, processed_at = NOW()
        WHERE provider = ? AND provider_event_id = ?`,
      [payment.id, providerName, evt.provider_event_id]
    );
  }
}

// ─── Status polling ─────────────────────────────────────────────────────────

export interface PollResult {
  paymentId: number;
  status: PaymentStatus;
  amountRwf: number;
  documentId: number | null;
  failureReason: string | null;
  expiresInSeconds: number;
}

/**
 * The UI's waiting-state poll, and the authoritative safety net for RACE 2.
 *
 * Order matters: reconcile stored events first (cheap, local), then ask the
 * provider (network) only if still pending. That way a delivered webhook is
 * used when available and the provider is only consulted when it is actually
 * needed — including when the callback was lost to a redeploy.
 */
export async function pollPaymentStatus(paymentId: number, userId: number): Promise<PollResult> {
  let row = await getPaymentForUser(paymentId, userId);
  // 404, not 400/403: a payment id belonging to another account must be
  // indistinguishable from one that does not exist, so ids are not enumerable.
  if (!row) throw new PaymentError('Payment not found.', 404);

  if (row.status === 'pending' && row.provider_ref) {
    await reconcileByRef(row.provider, row.provider_ref);
    row = (await getPaymentForUser(paymentId, userId))!;
  }

  // Expire before asking the provider: a row past its TTL should not be
  // resurrected by a late success we have already told the user to give up on.
  // (If money genuinely moved, the mismatch is visible in payment_events and
  // is a support case — a silent late grant would be worse.)
  if (row.status === 'pending' && row.expires_at.getTime() <= Date.now()) {
    await execute(
      `UPDATE payments SET status = 'expired', settled_at = NOW(),
              failure_reason = 'The payment request timed out.'
        WHERE id = ? AND status = 'pending'`,
      [paymentId]
    );
    row = (await getPaymentForUser(paymentId, userId))!;
  }

  if (row.status === 'pending' && row.provider_ref) {
    try {
      const provider = getPaymentProvider();
      const look = await provider.lookup(row.provider_ref);
      if (look.status !== 'pending') {
        await settle({
          paymentId: row.id,
          reportedStatus: look.status,
          reportedAmountRwf: look.amountRwf,
          reportedChannel: look.channel,
        });
        row = (await getPaymentForUser(paymentId, userId))!;
      }
    } catch (err) {
      // A provider outage must not break the poll. The row stays pending and
      // the next poll tries again.
      console.error('[payments] lookup failed', err);
    }
  }

  const doc = await queryOne<RowDataPacket & { id: number }>(
    `SELECT id FROM documents WHERE payment_id = ? LIMIT 1`,
    [row.id]
  );

  return {
    paymentId: row.id,
    status: row.status,
    amountRwf: row.amount_rwf,
    documentId: doc?.id ?? null,
    failureReason: row.failure_reason,
    expiresInSeconds: Math.max(0, Math.round((row.expires_at.getTime() - Date.now()) / 1000)),
  };
}

/**
 * Expire stale pending rows.
 *
 * No cron on Hostinger, so this is called opportunistically from the poll and
 * from My Documents rather than on a schedule. It only ever moves pending →
 * expired, so running it more often than necessary is harmless.
 */
export async function expireStalePayments(): Promise<number> {
  const res = await execute(
    `UPDATE payments
        SET status = 'expired', settled_at = NOW(),
            failure_reason = 'The payment request timed out.'
      WHERE status = 'pending' AND expires_at <= NOW()`
  );
  return res.affectedRows;
}
