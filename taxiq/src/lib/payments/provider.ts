import 'server-only';

/**
 * Payment provider interface.
 *
 * Paypack is the chosen aggregator (see docs/PAYMENTS.md for the comparison and
 * the honest case against it). It is reached ONLY through this interface, and no
 * Paypack-shaped type is exported from this module — the point is that swapping
 * to Flutterwave or K-Pay is an adapter, not a refactor. Two of the four
 * comparison axes (settlement timing, fee schedule) are commercially unresolved,
 * so a swap is a live possibility rather than a hypothetical.
 *
 * The interface is deliberately narrower than any provider's real API. It
 * exposes exactly the four operations the payment state machine needs:
 * charge, look up, verify a callback signature, and parse a callback body.
 * Disbursements/refunds are not here because Phase 7 does not do them; adding
 * them later is additive.
 */

/** Which telco the user chose. Not the aggregator — see `providerName`. */
export type PaymentChannel = 'mtn' | 'airtel';

/** Terminal-or-not status, normalised across providers. */
export type ProviderStatus = 'pending' | 'success' | 'failed';

export interface ChargeRequest {
  /** Integer RWF. Never a float, never a string. */
  amountRwf: number;
  /** E.164 without '+', e.g. 250788123456. */
  phone: string;
  channel: PaymentChannel;
  /**
   * Max 32 characters — Paypack caps its `Idempotency-Key` header there, and
   * the interface adopts the tightest provider constraint rather than letting
   * a longer key silently truncate upstream.
   */
  idempotencyKey: string;
}

export interface ChargeResult {
  /**
   * The provider's transaction reference. This is the ONLY join key between our
   * payment row and any later callback: Paypack's cashin accepts no metadata
   * field, so we cannot attach our own id to the charge. Everything downstream
   * depends on persisting this promptly.
   */
  providerRef: string;
  status: ProviderStatus;
  /** Echoed back if the provider reports it; used to cross-check our own record. */
  amountRwf: number | null;
}

export interface LookupResult {
  providerRef: string;
  status: ProviderStatus;
  amountRwf: number | null;
  channel: PaymentChannel | null;
  /** Provider fee, integer RWF, when reported. Recorded, never used in a total. */
  feeRwf: number | null;
}

/** A callback body, normalised. `raw` is kept for the audit trail. */
export interface ParsedWebhook {
  /**
   * Provider-side unique event id. This is what makes replay protection
   * possible — it is stored under a UNIQUE index, so a redelivered event
   * collides instead of being processed twice.
   */
  eventId: string;
  providerRef: string;
  status: ProviderStatus;
  /**
   * The amount the PROVIDER says was paid. Compared against our stored
   * pending amount; a mismatch fails the payment closed. Null when the payload
   * omits it, which is itself treated as a verification failure rather than a
   * pass — we do not grant on an unverifiable amount.
   */
  amountRwf: number | null;
  channel: PaymentChannel | null;
  feeRwf: number | null;
  raw: unknown;
}

export interface PaymentProvider {
  /** Stored on the payment row, so history survives a provider swap. */
  readonly name: string;

  /** Ask the provider to prompt the user's handset. */
  charge(req: ChargeRequest): Promise<ChargeResult>;

  /**
   * Authoritative status read, independent of any callback.
   *
   * This exists because Paypack does not document webhook retry behaviour, so
   * the callback cannot be the only path to settlement — if one is dropped
   * (a redeploy, a network blip), this is how the payment still resolves.
   */
  lookup(providerRef: string): Promise<LookupResult>;

  /**
   * Verify a callback's authenticity from its RAW body bytes.
   *
   * Must take the raw string, not a parsed object: re-serialising JSON changes
   * key order and whitespace, which changes the HMAC, so verifying against a
   * re-stringified body fails for legitimate requests and — worse — invites
   * someone to "fix" it by skipping verification.
   */
  verifySignature(rawBody: string, signatureHeader: string | null): boolean;

  /** Parse a verified callback body. Throws if the shape is unusable. */
  parseWebhook(rawBody: string): ParsedWebhook;
}

/** Thrown for provider-side failures that are not the user's fault. */
export class ProviderError extends Error {}
