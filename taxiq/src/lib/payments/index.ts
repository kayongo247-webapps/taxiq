import 'server-only';
import type { PaymentProvider } from './provider';
import { paypackProvider } from './providers/paypack';
import { sandboxProvider } from './providers/sandbox';

/**
 * Provider selection.
 *
 * FAILS CLOSED: only the exact string 'live' selects the real provider.
 * A missing variable, a typo, 'LIVE ', 'production', or an empty string all
 * resolve to sandbox. The asymmetry is deliberate — the cost of accidentally
 * running sandbox in production is a customer who cannot pay and tells you,
 * while the cost of accidentally running live in staging is real money moving
 * off real phones during a test.
 */
export function paymentsMode(): 'sandbox' | 'live' {
  return process.env.TAXIQ_PAYMENTS_MODE === 'live' ? 'live' : 'sandbox';
}

/** Thrown when the payments configuration is unsafe to serve. */
export class PaymentsConfigError extends Error {}

/**
 * Refuse to serve the sandbox provider from a production build.
 *
 * WHY THIS GUARD EXISTS. Sandbox is the default mode, and the sandbox provider
 * verifies webhook signatures against a secret that is a LITERAL IN THIS
 * REPOSITORY when PAYPACK_WEBHOOK_SECRET is unset. Those two facts compose badly:
 * a production deploy that simply forgets TAXIQ_PAYMENTS_MODE=live would expose a
 * payment webhook whose signing key anyone reading the source already knows, so
 * anyone could forge a `successful` callback and be granted paid packs for free.
 *
 * The two individually-sensible defaults — "default to sandbox so we never charge
 * by accident" and "give sandbox a working secret so tests run offline" — are what
 * create the hole together. This guard is the seam between them.
 *
 * Deliberately a THROW, not a downgrade to live: silently switching a
 * misconfigured deploy to the real provider would start charging real phones on
 * the strength of a guess. Payments failing loudly is the safe direction, and it
 * is also the *visible* one — an operator finds it immediately.
 *
 * Blast radius is limited to payment initiation, polling and webhooks. Document
 * DOWNLOAD does not go through the provider, so packs a customer has already paid
 * for stay retrievable even while payments are refusing to run.
 *
 * TAXIQ_ALLOW_SANDBOX_IN_PROD=true is the escape hatch for a staging environment
 * that legitimately runs a production build against the fake provider. It must be
 * set consciously, and in that case an explicit PAYPACK_WEBHOOK_SECRET is also
 * required (see sandboxWebhookSecret) so the repository literal is never the key
 * protecting a production-built deployment.
 */
export function assertPaymentsConfigSafe(): void {
  if (paymentsMode() === 'live') return;
  if (process.env.NODE_ENV !== 'production') return;
  if (process.env.TAXIQ_ALLOW_SANDBOX_IN_PROD === 'true') return;

  throw new PaymentsConfigError(
    'Refusing to run the sandbox payment provider in a production build. ' +
      'Set TAXIQ_PAYMENTS_MODE=live with real Paypack credentials, or set ' +
      'TAXIQ_ALLOW_SANDBOX_IN_PROD=true (plus PAYPACK_WEBHOOK_SECRET) if this is ' +
      'deliberately a staging environment.'
  );
}

export function getPaymentProvider(): PaymentProvider {
  assertPaymentsConfigSafe();
  return paymentsMode() === 'live' ? paypackProvider : sandboxProvider;
}

export type {
  PaymentProvider,
  PaymentChannel,
  ProviderStatus,
  ChargeRequest,
  ChargeResult,
  LookupResult,
  ParsedWebhook,
} from './provider';
export { ProviderError } from './provider';
