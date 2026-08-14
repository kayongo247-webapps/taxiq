import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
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
 * Paypack adapter.
 *
 * Contract as documented 2026-08-05 — see docs/PAYMENTS.md §3 for the table and
 * the source links. Nothing here is inferred from a Paypack SDK; it is written
 * against the published REST surface.
 *
 * Access tokens last ~15 minutes, so one is cached in module scope and refreshed
 * on demand. That is safe on Hostinger because the app is a long-running
 * `next start` process, not serverless — the same reasoning ARCHITECTURE.md used
 * to keep the mysql2 pool module-scoped.
 */

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new ProviderError(`Missing required environment variable: ${name}`);
  return v;
}

interface CachedToken {
  access: string;
  /** Epoch ms. Deliberately pessimistic — see the refresh margin below. */
  expiresAt: number;
}
let tokenCache: CachedToken | null = null;

/**
 * Refresh 60s before the token actually expires.
 *
 * A token that expires mid-request would surface as a 401 on a charge — i.e. a
 * user's payment failing for a reason that has nothing to do with their money.
 * Paying 60 seconds of extra refreshes to never hit that is the right trade.
 */
const TOKEN_REFRESH_MARGIN_MS = 60_000;

async function getAccessToken(): Promise<string> {
  const now = Date.now();
  if (tokenCache && tokenCache.expiresAt - TOKEN_REFRESH_MARGIN_MS > now) {
    return tokenCache.access;
  }

  const res = await fetch(`${env('PAYPACK_BASE_URL')}/auth/agents/authorize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      client_id: env('PAYPACK_CLIENT_ID'),
      client_secret: env('PAYPACK_CLIENT_SECRET'),
    }),
    cache: 'no-store',
  });
  if (!res.ok) throw new ProviderError(`Paypack auth failed with ${res.status}`);

  const body = (await res.json()) as { access?: string; expires?: number | string };
  if (!body.access) throw new ProviderError('Paypack auth response had no access token');

  // `expires` is documented loosely; treat anything unparseable as the
  // documented 15 minutes rather than trusting a value we cannot read.
  const expiresSeconds = Number(body.expires);
  const ttlMs =
    Number.isFinite(expiresSeconds) && expiresSeconds > 0 ? expiresSeconds * 1000 : 15 * 60 * 1000;

  tokenCache = { access: body.access, expiresAt: now + ttlMs };
  return body.access;
}

/**
 * Money arrives from the provider as JSON, which means it could be a float, a
 * string, or absent. Integer RWF is a hard rule (CLAUDE.md), so anything that is
 * not exactly a non-negative integer becomes null — which callers treat as
 * "unverifiable", never as zero. Returning 0 here would be the dangerous choice:
 * it would compare unequal to the real amount and look like a tampering attempt,
 * or worse, equal to a 0-amount row.
 */
function toIntRwf(value: unknown): number | null {
  if (typeof value === 'number') return Number.isInteger(value) && value >= 0 ? value : null;
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number.parseInt(value, 10);
  return null;
}

function normaliseStatus(raw: unknown): ProviderStatus {
  const s = String(raw ?? '').toLowerCase();
  if (s === 'successful' || s === 'success') return 'success';
  if (s === 'failed' || s === 'failure') return 'failed';
  if (s === 'pending') return 'pending';
  // Fail closed: an unrecognised status is NOT success. It stays pending so the
  // poll path can resolve it, rather than being guessed either way.
  return 'pending';
}

function normaliseChannel(raw: unknown): PaymentChannel | null {
  const s = String(raw ?? '').toLowerCase();
  if (s.includes('mtn')) return 'mtn';
  if (s.includes('airtel')) return 'airtel';
  return null;
}

async function authedFetch(path: string, init: RequestInit = {}): Promise<unknown> {
  const token = await getAccessToken();
  const res = await fetch(`${env('PAYPACK_BASE_URL')}${path}`, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      // Must match the dashboard's webhook mode or no callback fires at all.
      'X-Webhook-Mode': process.env.PAYPACK_WEBHOOK_MODE ?? 'Development',
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new ProviderError(`Paypack ${path} failed with ${res.status}`);
  }
  return res.json();
}

export const paypackProvider: PaymentProvider = {
  name: 'paypack',

  async charge(req: ChargeRequest): Promise<ChargeResult> {
    const body = (await authedFetch('/transactions/cashin', {
      method: 'POST',
      // Paypack's cashin takes only amount + number. There is no metadata field
      // to carry our payment id, which is exactly why provider_ref is the sole
      // join key and why the webhook must tolerate arriving first.
      body: JSON.stringify({ amount: req.amountRwf, number: req.phone }),
      headers: { 'Idempotency-Key': req.idempotencyKey },
    })) as { ref?: string; status?: string; amount?: unknown };

    if (!body.ref) throw new ProviderError('Paypack cashin returned no ref');

    return {
      providerRef: body.ref,
      status: normaliseStatus(body.status),
      amountRwf: toIntRwf(body.amount),
    };
  },

  async lookup(providerRef: string): Promise<LookupResult> {
    const body = (await authedFetch(`/transactions/find/${encodeURIComponent(providerRef)}`)) as {
      ref?: string;
      status?: string;
      amount?: unknown;
      fee?: unknown;
      provider?: unknown;
    };

    return {
      providerRef: body.ref ?? providerRef,
      status: normaliseStatus(body.status),
      amountRwf: toIntRwf(body.amount),
      channel: normaliseChannel(body.provider),
      feeRwf: toIntRwf(body.fee),
    };
  },

  /**
   * `x-paypack-signature` is base64(HMAC-SHA256(rawBody, webhookSecret)).
   *
   * Compared with timingSafeEqual rather than `===`. A byte-by-byte early-exit
   * comparison leaks, through response timing, how many leading bytes of a
   * forged signature were correct — which turns forgery into a byte-at-a-time
   * search instead of a 2^256 one.
   */
  verifySignature(rawBody: string, signatureHeader: string | null): boolean {
    if (!signatureHeader) return false;

    const expected = createHmac('sha256', env('PAYPACK_WEBHOOK_SECRET'))
      .update(rawBody, 'utf8')
      .digest('base64');

    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signatureHeader, 'utf8');
    // timingSafeEqual throws on length mismatch, so length is checked first.
    // Length is not secret — it is fixed by the algorithm — so this leaks nothing.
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
      kind?: string;
      data?: {
        ref?: string;
        status?: string;
        amount?: unknown;
        provider?: unknown;
        fee?: unknown;
      };
    };

    const data = evt.data;
    if (!evt.event_id || !data?.ref) {
      throw new ProviderError('Webhook body missing event_id or data.ref');
    }

    return {
      eventId: evt.event_id,
      providerRef: data.ref,
      status: normaliseStatus(data.status),
      amountRwf: toIntRwf(data.amount),
      channel: normaliseChannel(data.provider),
      feeRwf: toIntRwf(data.fee),
      raw: parsed,
    };
  },
};
