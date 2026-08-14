import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  ProviderError,
  type ChargeRequest,
  type ChargeResult,
  type LookupResult,
  type ParsedWebhook,
  type PaymentChannel,
  type PaymentProvider,
  type ProviderStatus,
} from '../provider';

/**
 * Sandbox provider — the full payment flow with no network and no money.
 *
 * Selected when TAXIQ_PAYMENTS_MODE !== 'live', which is also the default, so a
 * missing or misspelled env var can never start charging real handsets.
 *
 * It implements the SAME signature scheme as the real adapter (base64 HMAC-SHA256
 * over the raw body) rather than stubbing verification to `return true`. That
 * matters: a sandbox that accepts any signature cannot prove the
 * tampered-signature and replay cases in the Phase 7 test plan, and would let a
 * verification bug reach production untested.
 *
 * OUTCOME IS DRIVEN BY THE PHONE NUMBER, so every branch is reachable from a
 * test without patching code:
 *   …0000 → stays pending forever (drives the expiry / timeout state)
 *   …1111 → fails
 *   anything else → succeeds
 */

const SANDBOX_WEBHOOK_SECRET = 'sandbox-webhook-secret-not-a-real-credential';

/**
 * The sandbox signing key.
 *
 * A fixed literal is correct for local development — it guards nothing real and
 * lets the suite run offline with no setup. It is NOT correct for anything built
 * for production, because the value is public: it is right here in the repository.
 *
 * So in a production build an explicit PAYPACK_WEBHOOK_SECRET is mandatory even in
 * sandbox mode. Reaching this branch requires TAXIQ_ALLOW_SANDBOX_IN_PROD=true
 * (see assertPaymentsConfigSafe), i.e. a deliberate staging deploy — and such a
 * deploy must still not have a webhook that the whole internet can sign.
 */
export function sandboxWebhookSecret(): string {
  const fromEnv = process.env.PAYPACK_WEBHOOK_SECRET;
  if (fromEnv) return fromEnv;

  if (process.env.NODE_ENV === 'production') {
    throw new ProviderError(
      'PAYPACK_WEBHOOK_SECRET is required when running the sandbox provider in a ' +
        'production build. The built-in sandbox secret is a public literal and must ' +
        'never be the key protecting a deployed webhook.'
    );
  }
  return SANDBOX_WEBHOOK_SECRET;
}

interface SandboxTxn {
  providerRef: string;
  amountRwf: number;
  channel: PaymentChannel;
  status: ProviderStatus;
}

/**
 * In-process transaction store.
 *
 * Global-scoped for the same reason the mysql2 pool is: Next dev reloads modules
 * on edit, and a module-local Map would be wiped mid-test, making a charge
 * unlookupable and looking exactly like the dropped-webhook bug we are trying to
 * test for.
 */
declare global {
  // eslint-disable-next-line no-var
  var __taxiqSandboxTxns: Map<string, SandboxTxn> | undefined;
}
function store(): Map<string, SandboxTxn> {
  if (!globalThis.__taxiqSandboxTxns) globalThis.__taxiqSandboxTxns = new Map();
  return globalThis.__taxiqSandboxTxns;
}

function outcomeFor(phone: string): ProviderStatus {
  if (phone.endsWith('0000')) return 'pending';
  if (phone.endsWith('1111')) return 'failed';
  return 'success';
}

/** Build a correctly-signed sandbox callback, for tests and the dev harness. */
export function buildSandboxWebhook(args: {
  eventId?: string;
  providerRef: string;
  status: ProviderStatus;
  amountRwf: number;
  channel?: PaymentChannel;
  feeRwf?: number;
}): { body: string; signature: string } {
  const body = JSON.stringify({
    event_id: args.eventId ?? `evt_${randomBytes(8).toString('hex')}`,
    kind: 'transaction:processed',
    created_at: new Date().toISOString(),
    data: {
      ref: args.providerRef,
      kind: 'CASHIN',
      fee: args.feeRwf ?? 0,
      merchant: 'sandbox-merchant',
      client: '250788000000',
      amount: args.amountRwf,
      provider: args.channel ?? 'mtn',
      status: args.status === 'success' ? 'successful' : args.status,
      created_at: new Date().toISOString(),
      processed_at: new Date().toISOString(),
    },
  });
  const signature = createHmac('sha256', sandboxWebhookSecret())
    .update(body, 'utf8')
    .digest('base64');
  return { body, signature };
}

function toIntRwf(value: unknown): number | null {
  if (typeof value === 'number') return Number.isInteger(value) && value >= 0 ? value : null;
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number.parseInt(value, 10);
  return null;
}

function normaliseStatus(raw: unknown): ProviderStatus {
  const s = String(raw ?? '').toLowerCase();
  if (s === 'successful' || s === 'success') return 'success';
  if (s === 'failed' || s === 'failure') return 'failed';
  return 'pending';
}

function normaliseChannel(raw: unknown): PaymentChannel | null {
  const s = String(raw ?? '').toLowerCase();
  if (s.includes('mtn')) return 'mtn';
  if (s.includes('airtel')) return 'airtel';
  return null;
}

export const sandboxProvider: PaymentProvider = {
  name: 'sandbox',

  async charge(req: ChargeRequest): Promise<ChargeResult> {
    const providerRef = `sbx_${randomBytes(10).toString('hex')}`;
    store().set(providerRef, {
      providerRef,
      amountRwf: req.amountRwf,
      channel: req.channel,
      // The eventual outcome is decided now, but reported as pending — exactly
      // like a real handset prompt that has not been approved yet.
      status: outcomeFor(req.phone),
    });
    return { providerRef, status: 'pending', amountRwf: req.amountRwf };
  },

  async lookup(providerRef: string): Promise<LookupResult> {
    const txn = store().get(providerRef);
    if (!txn) throw new ProviderError(`Unknown sandbox ref ${providerRef}`);
    return {
      providerRef,
      status: txn.status,
      amountRwf: txn.amountRwf,
      channel: txn.channel,
      feeRwf: 0,
    };
  },

  verifySignature(rawBody: string, signatureHeader: string | null): boolean {
    if (!signatureHeader) return false;
    const expected = createHmac('sha256', sandboxWebhookSecret())
      .update(rawBody, 'utf8')
      .digest('base64');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signatureHeader, 'utf8');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  },

  parseWebhook(rawBody: string): ParsedWebhook {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      throw new ProviderError('Webhook body was not valid JSON');
    }
    const evt = parsed as {
      event_id?: string;
      data?: { ref?: string; status?: string; amount?: unknown; provider?: unknown; fee?: unknown };
    };
    if (!evt.event_id || !evt.data?.ref) {
      throw new ProviderError('Webhook body missing event_id or data.ref');
    }
    return {
      eventId: evt.event_id,
      providerRef: evt.data.ref,
      status: normaliseStatus(evt.data.status),
      amountRwf: toIntRwf(evt.data.amount),
      channel: normaliseChannel(evt.data.provider),
      feeRwf: toIntRwf(evt.data.fee),
      raw: parsed,
    };
  },
};
