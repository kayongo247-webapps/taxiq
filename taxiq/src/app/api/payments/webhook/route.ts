import { NextResponse } from 'next/server';
import { ingestWebhook } from '@/lib/payments/payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/payments/webhook — the provider's callback.
 *
 * DELIBERATELY NOT WRAPPED IN authedMutation. Three reasons, each of which would
 * otherwise break it:
 *   • there is no session — this is a server-to-server call from the aggregator;
 *   • CSRF same-origin checking would reject it, since it is by definition
 *     cross-origin;
 *   • authedMutation calls request.json(), which CONSUMES the body. The HMAC is
 *     computed over the raw bytes, so the body must be read exactly once, as
 *     text, before anything parses it. Re-serialising parsed JSON changes key
 *     order and whitespace and therefore changes the digest.
 *
 * Authentication here is the signature, not a session. See
 * lib/payments/payments.ts → ingestWebhook for the ordering: verify, then
 * record, then settle.
 *
 * STATUS CODES
 *   200 — accepted, in every case where the signature was valid: settled,
 *         duplicate (idempotent no-op), unmatched (recorded for reconciliation),
 *         or unparseable-but-signed. A provider that receives a 4xx may back off
 *         or disable the endpoint, and since anything signed can be reconciled
 *         later there is nothing to gain by reporting failure.
 *   401 — signature verification failed. This one is NOT 200: an unsigned or
 *         forged body is not something we accept responsibility for, and saying
 *         so loudly is what makes a misconfigured secret findable instead of
 *         silently dropping every real payment.
 */
export async function POST(request: Request) {
  // Read the raw body ONCE, as text. Never request.json() here.
  const rawBody = await request.text();
  const signature =
    request.headers.get('x-paypack-signature') ?? request.headers.get('X-Paypack-Signature');

  try {
    const result = await ingestWebhook(rawBody, signature);

    if (result.outcome === 'rejected-signature') {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    // The provider does not need our internal detail, but returning the outcome
    // makes the adversarial test plan in docs/PAYMENTS.md assertable without
    // reading the database on every case.
    return NextResponse.json({ received: true, outcome: result.outcome }, { status: 200 });
  } catch (err) {
    // An unexpected failure must not look like a rejected signature, or the
    // provider may stop delivering. 500 lets it retry if it retries at all;
    // the poll path settles it regardless.
    console.error('[payments] webhook handler error', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
