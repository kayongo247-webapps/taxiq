/**
 * Public surface of the rates module.
 *
 * Rates live in exactly two places: the tax_rate_sets/tax_rates tables (served
 * by GET /api/tax-rates) and data.ts, which is the bundled offline fallback.
 * A rate must never appear in a component file again.
 */
// `export type *` is erased at runtime, so this costs no module resolution.
// Runtime re-exports carry explicit .ts extensions so the module loads
// identically under the Next bundler and under bare `node --experimental-strip-types`
// (which is how the tests run, with no build step and no extra dependency).
export type * from './types.ts';
export * from './calculators.ts';
export {
  RW_2026_1,
  KE_2026_1,
  UG_2026_1,
  TZ_2026_1,
  ALL_RATE_SETS,
  FALLBACK_VERSION,
} from './data.ts';

import type { CountryCode, RateSet } from './types.ts';
import { ALL_RATE_SETS } from './data.ts';

/**
 * The rate set in force for a country on a given date.
 *
 * @param country  ISO-ish country code.
 * @param asOf     ISO date (YYYY-MM-DD). Defaults to today.
 * @returns The effective set, or null when none covers that date.
 */
export function getRateSet(country: CountryCode, asOf?: string): RateSet | null {
  const date = asOf ?? new Date().toISOString().slice(0, 10);
  const candidates = ALL_RATE_SETS.filter(
    (s) =>
      s.country === country &&
      s.effectiveFrom <= date &&
      (s.effectiveTo === null || s.effectiveTo >= date)
  );
  if (candidates.length === 0) return null;
  // Latest effectiveFrom wins if sets ever overlap.
  return candidates.sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0];
}

/** Same as getRateSet but throws instead of returning null. */
export function requireRateSet(country: CountryCode, asOf?: string): RateSet {
  const set = getRateSet(country, asOf);
  if (!set) throw new Error(`No rate set in force for ${country} on ${asOf ?? 'today'}`);
  return set;
}

/** Rate sets suitable for cross-country comparison display. */
export function getComparisonSets(): RateSet[] {
  return ALL_RATE_SETS;
}

/**
 * One-line provenance stamp for the UI, e.g.
 * "rates RW-2026.1, verified Jul 2026" / "rates KE-2026.1, unverified".
 */
export function rateStamp(rateSet: RateSet): string {
  if (!rateSet.verifiedOn) return `rates ${rateSet.code}, unverified`;
  const d = new Date(`${rateSet.verifiedOn}T00:00:00Z`);
  const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  return `rates ${rateSet.code}, verified ${month} ${d.getUTCFullYear()}`;
}
