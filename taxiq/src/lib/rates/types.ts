/**
 * Tax rate set types.
 *
 * Every money value is INTEGER RWF (Rwanda has no minor unit). Rates are stored
 * as decimals (0.28 = 28%), never as percentages, so callers cannot accidentally
 * divide twice.
 *
 * Provenance is carried per rate group, not per set, because within Rwanda some
 * figures are verified against CLAUDE.md (PAYE, RSSB, CIT standard, VAT) and
 * others are only inherited from the pre-existing component code (WHT, penalty,
 * the SME rate). Those must not be presented to a user as equally certain.
 */

export type CountryCode = 'RW' | 'KE' | 'UG' | 'TZ';

/** Integer RWF. Never a float, never a minor unit. */
export type Money = number;

export interface Provenance {
  /** true only when EVERY figure in this group traces to a confirmed source. */
  verified: boolean;
  /** Where the figures come from — a law, an authority, or the code they were inherited from. */
  source: string;
  /** ISO date the figures were last confirmed, or null if never confirmed. */
  verifiedOn: string | null;
  /**
   * Field names within this group that are NOT verified, when the rest are.
   * Lets the UI say "standard rate verified, SME rate unconfirmed" instead of
   * condemning or endorsing the whole group.
   */
  unverifiedFields?: string[];
}

/** A progressive band. `max: null` means "no ceiling". Bounds are inclusive. */
export interface PayeBand {
  min: Money;
  max: Money | null;
  rate: number;
}

/**
 * Whether PAYE is assessed on gross pay or on gross less the employee pension
 * contribution. This is a MODELLING CHOICE with a real effect on the figure —
 * see docs/DEFECTS.md D21. It lives in the rate set so switching it is a config
 * change, not a code change.
 */
export type PayeBasis = 'gross' | 'gross_less_pension';

export interface PayeRates extends Provenance {
  basis: PayeBasis;
  bands: PayeBand[] | null;
  /** Long display summary, e.g. "0% up to 60,000 · 10% to 100,000 · …". */
  bandsSummary: string;
  /** Compact marginal-rate list for the comparison table, e.g. "0 / 10 / 20 / 30%". */
  bandsShort: string;
  /** Top marginal rate. Derivable from `bands` when present; needed for comparison-only sets. */
  topRate: number | null;
}

export interface RssbRates extends Provenance {
  pensionEmployee: number;
  pensionEmployer: number;
  maternityEmployee: number;
  maternityEmployer: number;
  occupationalHazardEmployer: number;
  /** Whether transport allowance is inside the contribution base. */
  includesTransportAllowance: boolean;
}

export interface VatRates extends Provenance {
  standard: number;
  zeroRated: number;
  registrationThreshold: Money | null;
  /** Day of the following month the return and payment fall due. */
  filingDueDayOfMonth: number | null;
}

export interface CitRates extends Provenance {
  standard: number;
  /** Newly listed, >=40% of shares public, for 5 years. */
  newlyListed40Public: number | null;
  /** Newly listed, >=30% of shares public, for 5 years. */
  newlyListed30Public: number | null;
  /** Registered microfinance institutions. */
  microfinance: number | null;
  /** Inherited from component code, NOT from CLAUDE.md — see DEFECTS.md D10. */
  sme: number | null;
  smeTurnoverThreshold: Money | null;
  /** Special Economic Zone preferential rate, inherited from component code. */
  preferentialSez: number | null;
  lossCarryForwardYears: number | null;
  /** Months after fiscal year end that the annual return falls due. */
  annualReturnDueMonths: number | null;
}

export type WhtPaymentType =
  | 'services'
  | 'dividends'
  | 'interest'
  | 'rent'
  | 'royalties'
  | 'management'
  | 'contractor';

export interface WhtRates extends Provenance {
  byType: Record<WhtPaymentType, number>;
  /** Rate applied when a double taxation agreement is in force. */
  treatyRate: number | null;
  filingDueDayOfMonth: number | null;
}

export interface PenaltyRates extends Provenance {
  /** Flat proportion of tax due, charged once on late filing. */
  lateFilingFlat: number;
  /** Proportion of outstanding tax, charged per month late. */
  latePaymentPerMonth: number;
}

export interface SmallBusinessRates extends Provenance {
  /** Lump-sum rate on turnover. */
  lumpSumRate: number;
  minTurnover: Money;
  maxTurnover: Money;
}

export interface RateSet {
  /** e.g. 'RW-2026.1' */
  code: string;
  country: CountryCode;
  countryName: string;
  currency: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  /** True only when every rate group in the set is verified. */
  verified: boolean;
  verifiedOn: string | null;
  sourceNote: string;
  /**
   * When true this set carries headline rates for side-by-side comparison only
   * and must not be used to compute a liability — thresholds are unknown.
   */
  comparisonOnly: boolean;

  paye: PayeRates;
  rssb: RssbRates | null;
  vat: VatRates;
  cit: CitRates;
  wht: WhtRates;
  penalty: PenaltyRates | null;
  smallBusiness: SmallBusinessRates | null;
}
