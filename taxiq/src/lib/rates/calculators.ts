/**
 * Pure tax calculators. Every function takes a RateSet — no rates are defined
 * here, and none may ever be added.
 *
 * ROUNDING POLICY
 * Arithmetic runs unrounded. Each band/component is rounded to integer RWF at
 * the end, and totals are the SUM OF THE ROUNDED PARTS. That guarantees a
 * printed breakdown always adds up to its printed total — which matters more on
 * a tax return than sub-RWF precision. Rwanda has no minor unit, so integer RWF
 * is the natural resolution.
 *
 * BAND ARITHMETIC
 * Bands carry inclusive bounds ({min: 60001, max: 100000}). The amount falling
 * in a band is `clamp(base, lower, upper) - lower` where `lower` is the previous
 * band's ceiling — not `max - min + 1`, which would over-tax by one unit per band.
 */
import type { RateSet, Money, PayeBand, WhtPaymentType } from './types';

/** Thrown when a rate set genuinely lacks the figures a calculation needs. */
export class RateUnavailableError extends Error {
  constructor(what: string, rateSet: RateSet) {
    super(
      `${what} is not available for ${rateSet.countryName} (${rateSet.code}). ` +
        (rateSet.comparisonOnly
          ? 'This rate set carries headline rates for comparison only.'
          : 'The required figures are missing from the rate set.')
    );
    this.name = 'RateUnavailableError';
  }
}

/** Round to integer RWF. The only rounding in this module. */
export const roundRwf = (n: number): Money => Math.round(n);

/**
 * Render a decimal rate as a percentage string.
 *
 * Must round BEFORE testing for a fractional part: `0.28 * 100` is
 * 28.000000000000004 in IEEE-754, so a naive `% 1 === 0` check reports the
 * standard CIT rate as fractional and prints "28.0%". Every calculator shares
 * this one implementation so the defect cannot reappear per-component.
 */
export function formatRate(rate: number | null | undefined, maxDecimals = 2): string {
  // A missing rate must never render as "0%". A rate of zero is a legal fact
  // (microfinance CIT); an absent rate is an unknown, and printing 0% for an
  // unknown is exactly the plausible-looking wrong figure this module exists
  // to prevent.
  if (rate === null || rate === undefined || !Number.isFinite(rate)) return '—';
  const factor = 10 ** maxDecimals;
  const percent = Math.round(rate * 100 * factor) / factor;
  return `${percent}%`;
}

// ─── PAYE ────────────────────────────────────────────────────────────────────

export interface PayeBandResult {
  range: string;
  rate: number;
  /** Portion of the taxable base falling in this band. */
  amountInBand: Money;
  /** Tax charged on that portion. */
  tax: Money;
}

export interface PayeResult {
  gross: Money;
  /** What the bands were applied to — differs from gross when basis deducts pension. */
  taxableBase: Money;
  basis: RateSet['paye']['basis'];
  bands: PayeBandResult[];
  total: Money;
  /** PAYE as a proportion of gross, not of the taxable base. */
  effectiveRate: number;
}

function formatBandRange(band: PayeBand): string {
  const lo = band.min.toLocaleString('en-US');
  return band.max === null ? `${lo}+` : `${lo} – ${band.max.toLocaleString('en-US')}`;
}

/**
 * Progressive PAYE.
 *
 * `rateSet.paye.basis` decides whether bands apply to gross or to gross less the
 * employee pension contribution. This is a modelling choice, not a rate — see
 * docs/DEFECTS.md D21.
 */
export function computePAYE(gross: number, rateSet: RateSet): PayeResult {
  const { bands, basis } = rateSet.paye;
  if (!bands) throw new RateUnavailableError('PAYE band thresholds', rateSet);

  const safeGross = Math.max(0, gross);

  let taxableBase = safeGross;
  if (basis === 'gross_less_pension') {
    if (!rateSet.rssb)
      throw new RateUnavailableError('RSSB pension rate for the PAYE basis', rateSet);
    taxableBase = safeGross - safeGross * rateSet.rssb.pensionEmployee;
  }

  const results: PayeBandResult[] = [];
  let total = 0;

  for (const band of bands) {
    const lower = band.min === 0 ? 0 : band.min - 1;
    const upper = band.max === null ? Number.POSITIVE_INFINITY : band.max;
    const amountInBand = Math.max(0, Math.min(taxableBase, upper) - lower);
    const tax = roundRwf(amountInBand * band.rate);
    total += tax;
    results.push({
      range: formatBandRange(band),
      rate: band.rate,
      amountInBand: roundRwf(amountInBand),
      tax,
    });
  }

  return {
    gross: roundRwf(safeGross),
    taxableBase: roundRwf(taxableBase),
    basis,
    bands: results,
    total,
    effectiveRate: safeGross > 0 ? total / safeGross : 0,
  };
}

// ─── RSSB ────────────────────────────────────────────────────────────────────

export interface RssbResult {
  gross: Money;
  employee: { pension: Money; maternity: Money; total: Money };
  employer: { pension: Money; maternity: Money; occupationalHazard: Money; total: Money };
  /** Gross plus the employer's contributions. */
  totalEmployerCost: Money;
}

export function computeRSSB(gross: number, rateSet: RateSet): RssbResult {
  const r = rateSet.rssb;
  if (!r) throw new RateUnavailableError('RSSB contribution rates', rateSet);

  const g = Math.max(0, gross);

  const empPension = roundRwf(g * r.pensionEmployee);
  const empMaternity = roundRwf(g * r.maternityEmployee);
  const erPension = roundRwf(g * r.pensionEmployer);
  const erMaternity = roundRwf(g * r.maternityEmployer);
  const erHazard = roundRwf(g * r.occupationalHazardEmployer);

  const employerTotal = erPension + erMaternity + erHazard;

  return {
    gross: roundRwf(g),
    employee: { pension: empPension, maternity: empMaternity, total: empPension + empMaternity },
    employer: {
      pension: erPension,
      maternity: erMaternity,
      occupationalHazard: erHazard,
      total: employerTotal,
    },
    totalEmployerCost: roundRwf(g) + employerTotal,
  };
}

/** Net pay = gross − PAYE − employee RSSB. Convenience for payroll surfaces. */
export function computeNetPay(gross: number, rateSet: RateSet) {
  const paye = computePAYE(gross, rateSet);
  const rssb = computeRSSB(gross, rateSet);
  return {
    paye,
    rssb,
    net: roundRwf(gross) - paye.total - rssb.employee.total,
    employerCost: rssb.totalEmployerCost,
  };
}

// ─── VAT ─────────────────────────────────────────────────────────────────────

export type VatDirection = 'exclusive' | 'inclusive';

export interface VatResult {
  net: Money;
  vat: Money;
  gross: Money;
  rate: number;
  direction: VatDirection;
}

/**
 * `exclusive`: the input is net, VAT is added on top.
 * `inclusive`: the input is gross, VAT is extracted as gross × r/(1+r)
 *              — 18/118, NOT 18% of gross.
 */
export function computeVAT(amount: number, direction: VatDirection, rateSet: RateSet): VatResult {
  const rate = rateSet.vat.standard;
  const a = Math.max(0, amount);

  if (direction === 'exclusive') {
    const vat = roundRwf(a * rate);
    return { net: roundRwf(a), vat, gross: roundRwf(a) + vat, rate, direction };
  }
  const vat = roundRwf(a * (rate / (1 + rate)));
  return { net: roundRwf(a) - vat, vat, gross: roundRwf(a), rate, direction };
}

// ─── CIT ─────────────────────────────────────────────────────────────────────

export type CitRegime =
  | 'standard'
  | 'sme'
  | 'newly_listed_40'
  | 'newly_listed_30'
  | 'microfinance'
  | 'sez';

export interface CitResult {
  profit: Money;
  regime: CitRegime;
  rate: number;
  tax: Money;
  afterTaxProfit: Money;
  effectiveRate: number;
  /** True when the applied regime's rate is not traceable to a confirmed source. */
  rateUnverified: boolean;
}

const CIT_REGIME_FIELD: Record<CitRegime, keyof RateSet['cit']> = {
  standard: 'standard',
  sme: 'sme',
  newly_listed_40: 'newlyListed40Public',
  newly_listed_30: 'newlyListed30Public',
  microfinance: 'microfinance',
  sez: 'preferentialSez',
};

/**
 * CIT.
 *
 * The regime is ALWAYS explicit. The previous component auto-applied the SME
 * rate whenever turnover fell below a threshold, so the form opened showing 20%
 * for a company that owes 28% (docs/DEFECTS.md D10). Selecting a concessionary
 * rate is now a deliberate act.
 */
export function computeCIT(profit: number, regime: CitRegime, rateSet: RateSet): CitResult {
  const field = CIT_REGIME_FIELD[regime];
  const rate = rateSet.cit[field] as number | null;
  if (rate === null || rate === undefined) {
    throw new RateUnavailableError(`CIT ${regime} rate`, rateSet);
  }

  const p = Math.max(0, profit);
  const tax = roundRwf(p * rate);

  return {
    profit: roundRwf(p),
    regime,
    rate,
    tax,
    afterTaxProfit: roundRwf(p) - tax,
    effectiveRate: p > 0 ? tax / p : rate,
    rateUnverified: (rateSet.cit.unverifiedFields ?? []).includes(field as string),
  };
}

/** Whether turnover falls in the SME band. Advisory only — never auto-applied. */
export function isSmeTurnover(turnover: number, rateSet: RateSet): boolean {
  const threshold = rateSet.cit.smeTurnoverThreshold;
  return threshold !== null && turnover > 0 && turnover < threshold;
}

// ─── WHT ─────────────────────────────────────────────────────────────────────

export interface WhtResult {
  gross: Money;
  paymentType: WhtPaymentType;
  rate: number;
  treatyApplied: boolean;
  wht: Money;
  net: Money;
}

export function computeWHT(
  gross: number,
  paymentType: WhtPaymentType,
  hasTreaty: boolean,
  rateSet: RateSet
): WhtResult {
  const base = rateSet.wht.byType[paymentType];
  if (base === undefined) throw new RateUnavailableError(`WHT rate for ${paymentType}`, rateSet);

  const treaty = rateSet.wht.treatyRate;
  const applyTreaty = hasTreaty && treaty !== null;
  const rate = applyTreaty ? (treaty as number) : base;

  const g = Math.max(0, gross);
  const wht = roundRwf(g * rate);

  return {
    gross: roundRwf(g),
    paymentType,
    rate,
    treatyApplied: applyTreaty,
    wht,
    net: roundRwf(g) - wht,
  };
}

// ─── Penalty ─────────────────────────────────────────────────────────────────

export type PenaltyType = 'filing' | 'payment';

export interface PenaltyResult {
  taxDue: Money;
  monthsLate: number;
  lateFilingPenalty: Money;
  latePaymentPenalty: Money;
  totalPenalty: Money;
  totalPayable: Money;
  effectivePenaltyRate: number;
}

/**
 * `filing` adds the one-off late-filing charge on top of the monthly late-payment
 * charge; `payment` applies the monthly charge alone. This mirrors the behaviour
 * the component already had.
 */
export function computePenalty(
  taxDue: number,
  monthsLate: number,
  type: PenaltyType,
  rateSet: RateSet
): PenaltyResult {
  const p = rateSet.penalty;
  if (!p) throw new RateUnavailableError('penalty rates', rateSet);

  const tax = Math.max(0, taxDue);
  const months = Math.max(0, Math.floor(monthsLate));

  const filing = type === 'filing' ? roundRwf(tax * p.lateFilingFlat) : 0;
  const payment = roundRwf(tax * p.latePaymentPerMonth * months);
  const totalPenalty = filing + payment;

  return {
    taxDue: roundRwf(tax),
    monthsLate: months,
    lateFilingPenalty: filing,
    latePaymentPenalty: payment,
    totalPenalty,
    totalPayable: roundRwf(tax) + totalPenalty,
    effectivePenaltyRate: tax > 0 ? totalPenalty / tax : 0,
  };
}

// ─── Small business ──────────────────────────────────────────────────────────

export function computeSmallBusinessLumpSum(turnover: number, rateSet: RateSet) {
  const sb = rateSet.smallBusiness;
  if (!sb) throw new RateUnavailableError('small business lump-sum rate', rateSet);
  const t = Math.max(0, turnover);
  const eligible = t >= sb.minTurnover && t <= sb.maxTurnover;
  return {
    turnover: roundRwf(t),
    eligible,
    rate: sb.lumpSumRate,
    tax: eligible ? roundRwf(t * sb.lumpSumRate) : 0,
  };
}
