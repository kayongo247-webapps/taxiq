/**
 * Rate set data.
 *
 * PROVENANCE IS THE POINT OF THIS FILE. Three tiers:
 *
 *   1. VERIFIED   — traced to the confirmed block in CLAUDE.md (RRA, Jul 2026).
 *   2. INHERITED  — carried over from the pre-existing calculator components so
 *                   behaviour is preserved. Plausible but unconfirmed. Marked
 *                   verified:false and surfaced in the UI.
 *   3. COMPARISON — Kenya/Uganda/Tanzania headline rates lifted from
 *                   CountryCompareTable.tsx. Enough to populate a comparison
 *                   table, NOT enough to compute a liability. comparisonOnly.
 *
 * Nothing here is invented. Where a figure was needed and no source existed,
 * the field is null and the calculator refuses rather than guessing.
 *
 * This file is the OFFLINE FALLBACK. At runtime the app fetches
 * GET /api/tax-rates, which reads the tax_rate_sets/tax_rates tables. These
 * constants are what renders if that fetch fails — hence the version stamp.
 */
import type { RateSet } from './types';

const RRA_2026 = 'CLAUDE.md verified block — RRA, Jul 2026';
const INHERITED = 'Inherited from pre-Phase-3 component code — NOT independently confirmed';

export const RW_2026_1: RateSet = {
  code: 'RW-2026.1',
  country: 'RW',
  countryName: 'Rwanda',
  currency: 'RWF',
  effectiveFrom: '2026-01-01',
  effectiveTo: null,
  // False because WHT, penalty and the SME/SEZ CIT rates are inherited, not confirmed.
  verified: false,
  verifiedOn: '2026-07-01',
  sourceNote:
    'PAYE, RSSB, CIT standard/newly-listed, VAT and small-business rates verified against CLAUDE.md ' +
    '(RRA, Jul 2026). WHT, penalty, CIT SME/SEZ/microfinance rates are unconfirmed.',
  comparisonOnly: false,

  paye: {
    // The 2023 reform doubled the tax-free band to 60,000 and inserted a 10% band.
    // The pre-2023 structure (0/20/30 at 30,000/100,000) must never appear here.
    basis: 'gross',
    bands: [
      { min: 0, max: 60_000, rate: 0 },
      { min: 60_001, max: 100_000, rate: 0.1 },
      { min: 100_001, max: 200_000, rate: 0.2 },
      { min: 200_001, max: null, rate: 0.3 },
    ],
    bandsSummary: '0% up to 60,000 · 10% to 100,000 · 20% to 200,000 · 30% above',
    bandsShort: '0 / 10 / 20 / 30%',
    topRate: 0.3,
    verified: true,
    source: RRA_2026,
    verifiedOn: '2026-07-01',
  },

  rssb: {
    pensionEmployee: 0.06,
    pensionEmployer: 0.06,
    maternityEmployee: 0.003,
    maternityEmployer: 0.003,
    occupationalHazardEmployer: 0.02,
    includesTransportAllowance: true,
    verified: true,
    source: `${RRA_2026}; base includes transport allowance since the 2025 reform`,
    verifiedOn: '2026-07-01',
  },

  vat: {
    standard: 0.18,
    zeroRated: 0,
    registrationThreshold: 20_000_000,
    filingDueDayOfMonth: 15,
    verified: true,
    source: RRA_2026,
    verifiedOn: '2026-07-01',
  },

  cit: {
    standard: 0.28, // Law No. 051/2023, from 2024 income. Never 30%.
    newlyListed40Public: 0.2,
    newlyListed30Public: 0.25,
    microfinance: 0, // Instructed in the Phase 3 brief; not in CLAUDE.md.
    sme: 0.2, // DEFECTS.md D10 — inherited, contradicts the constitution's 28%.
    smeTurnoverThreshold: 400_000_000,
    preferentialSez: 0.15, // Inherited from CitCalculator copy.
    lossCarryForwardYears: 5,
    annualReturnDueMonths: 3,
    verified: false,
    source:
      `standard/newlyListed/lossCarryForward/annualReturn: ${RRA_2026}. ` +
      `sme/smeTurnoverThreshold/preferentialSez: ${INHERITED}. microfinance: Phase 3 brief, no citation.`,
    verifiedOn: '2026-07-01',
    unverifiedFields: ['sme', 'smeTurnoverThreshold', 'preferentialSez', 'microfinance'],
  },

  wht: {
    byType: {
      services: 0.15,
      dividends: 0.15,
      interest: 0.15,
      rent: 0.15,
      royalties: 0.15,
      management: 0.15,
      contractor: 0.15,
    },
    treatyRate: 0.1,
    filingDueDayOfMonth: 15,
    verified: false,
    source: INHERITED,
    verifiedOn: null,
  },

  penalty: {
    lateFilingFlat: 0.1,
    latePaymentPerMonth: 0.015,
    verified: false,
    source: INHERITED,
    verifiedOn: null,
  },

  smallBusiness: {
    lumpSumRate: 0.03,
    minTurnover: 12_000_000,
    maxTurnover: 20_000_000,
    verified: true,
    source: RRA_2026,
    verifiedOn: '2026-07-01',
  },
};

/**
 * Kenya / Uganda / Tanzania.
 *
 * Every value below comes from the COUNTRIES array in CountryCompareTable.tsx
 * and nothing else. PAYE band THRESHOLDS were never in that code — only the
 * marginal rates — so `bands` is null and computePAYE refuses for these
 * jurisdictions instead of inventing brackets. Same for RSSB-equivalents,
 * penalties and small-business regimes: absent, therefore null.
 */
const COMPARISON_SOURCE =
  'CountryCompareTable.tsx headline rates — UNVERIFIED, comparison display only';

function comparisonSet(args: {
  code: string;
  country: 'KE' | 'UG' | 'TZ';
  countryName: string;
  currency: string;
  cit: number;
  vat: number;
  payeTop: number;
  bandsSummary: string;
  whtDividends: number;
  whtInterest: number;
  whtServices: number;
  citNote: string;
}): RateSet {
  return {
    code: args.code,
    country: args.country,
    countryName: args.countryName,
    currency: args.currency,
    effectiveFrom: '2026-01-01',
    effectiveTo: null,
    verified: false,
    verifiedOn: null,
    sourceNote: COMPARISON_SOURCE,
    comparisonOnly: true,
    paye: {
      basis: 'gross',
      bands: null, // Thresholds unknown — see note above.
      bandsSummary: args.bandsSummary,
      bandsShort: args.bandsSummary,
      topRate: args.payeTop,
      verified: false,
      source: COMPARISON_SOURCE,
      verifiedOn: null,
    },
    rssb: null,
    vat: {
      standard: args.vat,
      zeroRated: 0,
      registrationThreshold: null,
      filingDueDayOfMonth: null,
      verified: false,
      source: COMPARISON_SOURCE,
      verifiedOn: null,
    },
    cit: {
      standard: args.cit,
      newlyListed40Public: null,
      newlyListed30Public: null,
      microfinance: null,
      sme: null,
      smeTurnoverThreshold: null,
      preferentialSez: null,
      lossCarryForwardYears: null,
      annualReturnDueMonths: null,
      verified: false,
      source: `${COMPARISON_SOURCE} — ${args.citNote}`,
      verifiedOn: null,
    },
    wht: {
      byType: {
        services: args.whtServices,
        dividends: args.whtDividends,
        interest: args.whtInterest,
        rent: args.whtServices,
        royalties: args.whtServices,
        management: args.whtServices,
        contractor: args.whtServices,
      },
      treatyRate: null,
      filingDueDayOfMonth: null,
      verified: false,
      source: COMPARISON_SOURCE,
      verifiedOn: null,
    },
    penalty: null,
    smallBusiness: null,
  };
}

export const KE_2026_1 = comparisonSet({
  code: 'KE-2026.1',
  country: 'KE',
  countryName: 'Kenya',
  currency: 'KES',
  cit: 0.3,
  vat: 0.16,
  payeTop: 0.3,
  bandsSummary: '10 / 25 / 30%',
  whtDividends: 0.05,
  whtInterest: 0.15,
  whtServices: 0.05,
  citNote: 'standard rate; reduced rates apply for newly listed companies',
});

export const UG_2026_1 = comparisonSet({
  code: 'UG-2026.1',
  country: 'UG',
  countryName: 'Uganda',
  currency: 'UGX',
  cit: 0.3,
  vat: 0.18,
  payeTop: 0.4,
  bandsSummary: '10 / 20 / 30 / 40%',
  whtDividends: 0.15,
  whtInterest: 0.15,
  whtServices: 0.06,
  citNote: '25% for companies listed on the Uganda Securities Exchange',
});

export const TZ_2026_1 = comparisonSet({
  code: 'TZ-2026.1',
  country: 'TZ',
  countryName: 'Tanzania',
  currency: 'TZS',
  cit: 0.3,
  vat: 0.18,
  payeTop: 0.3,
  bandsSummary: '9 / 20 / 25 / 30%',
  whtDividends: 0.1,
  whtInterest: 0.1,
  whtServices: 0.05,
  citNote: '25% for newly listed companies for 3 years',
});

export const ALL_RATE_SETS: RateSet[] = [RW_2026_1, KE_2026_1, UG_2026_1, TZ_2026_1];

/** Version stamp for the offline fallback, shown in the UI when the API is unreachable. */
export const FALLBACK_VERSION = 'RW-2026.1 (bundled fallback)';
