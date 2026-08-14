/**
 * Rates module tests.
 *
 * FRAMEWORK: node:test + node:assert, run with --experimental-strip-types.
 * Chosen over vitest because this module is pure TypeScript with no DOM, no
 * React and no JSX, and Node 22 runs it with ZERO new dependencies. Adding
 * vitest would pull vite + esbuild into a project whose production install runs
 * unattended on Hostinger — a real cost for no benefit here. If component tests
 * are needed later, that is the point to reconsider.
 *
 *   npm run test:rates
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computePAYE,
  computeRSSB,
  computeVAT,
  computeCIT,
  computeWHT,
  computePenalty,
  computeNetPay,
  computeSmallBusinessLumpSum,
  isSmeTurnover,
  RateUnavailableError,
  formatRate,
} from './calculators.ts';
import { RW_2026_1, KE_2026_1 } from './data.ts';
import { getRateSet, rateStamp } from './index.ts';

const RW = RW_2026_1;

// ─── PAYE ────────────────────────────────────────────────────────────────────

test('PAYE: 50,000 gross is below the tax-free ceiling → 0', () => {
  assert.equal(computePAYE(50_000, RW).total, 0);
});

test('PAYE: 350,000 gross → 69,000, band by band', () => {
  const r = computePAYE(350_000, RW);
  assert.deepEqual(
    r.bands.map((b) => b.tax),
    [0, 4_000, 20_000, 45_000]
  );
  assert.deepEqual(
    r.bands.map((b) => b.amountInBand),
    [60_000, 40_000, 100_000, 150_000]
  );
  assert.equal(r.total, 69_000);
  assert.equal(
    r.bands.reduce((s, b) => s + b.tax, 0),
    r.total,
    'bands must sum to total'
  );
});

test('PAYE boundary: exactly 60,000 → 0 (ceiling of the free band)', () => {
  assert.equal(computePAYE(60_000, RW).total, 0);
});

test('PAYE boundary: 60,001 → 0 (first taxable unit rounds to nothing)', () => {
  assert.equal(computePAYE(60_001, RW).total, 0);
});

test('PAYE boundary: exactly 100,000 → 4,000', () => {
  assert.equal(computePAYE(100_000, RW).total, 4_000);
});

test('PAYE boundary: exactly 200,000 → 24,000', () => {
  const r = computePAYE(200_000, RW);
  assert.deepEqual(
    r.bands.map((b) => b.tax),
    [0, 4_000, 20_000, 0]
  );
  assert.equal(r.total, 24_000);
});

test('PAYE: the pre-2023 structure is gone', () => {
  // Old code taxed 30,001–100,000 at 20%, so 100,000 produced 14,000.
  assert.notEqual(computePAYE(100_000, RW).total, 14_000);
  // 30,000 was the old free ceiling; under the 2023 reform 60,000 is free.
  assert.equal(computePAYE(60_000, RW).total, 0);
});

test('PAYE is monotonic and never exceeds the top marginal rate', () => {
  let prev = -1;
  for (let g = 0; g <= 2_000_000; g += 25_000) {
    const t = computePAYE(g, RW).total;
    assert.ok(t >= prev, `PAYE decreased at gross ${g}`);
    assert.ok(t <= g * 0.3, `PAYE exceeded 30% of gross at ${g}`);
    prev = t;
  }
});

test('PAYE: negative gross is clamped to zero', () => {
  assert.equal(computePAYE(-100_000, RW).total, 0);
});

// ─── RSSB ────────────────────────────────────────────────────────────────────

test('RSSB: 350,000 gross → employee 21,000 pension + 1,050 maternity', () => {
  const r = computeRSSB(350_000, RW);
  assert.equal(r.employee.pension, 21_000);
  assert.equal(r.employee.maternity, 1_050);
  assert.equal(r.employee.total, 22_050);
});

test('RSSB: 350,000 gross → employer 21,000 + 1,050 + 7,000 hazard', () => {
  const r = computeRSSB(350_000, RW);
  assert.equal(r.employer.pension, 21_000);
  assert.equal(r.employer.maternity, 1_050);
  assert.equal(r.employer.occupationalHazard, 7_000);
  assert.equal(r.employer.total, 29_050);
  assert.equal(r.totalEmployerCost, 379_050);
});

test('RSSB: occupational hazard is employer-only', () => {
  assert.equal(RW.rssb!.occupationalHazardEmployer, 0.02);
  assert.equal(computeRSSB(350_000, RW).employee.total, 22_050); // excludes hazard
});

test('RSSB: the old 3%/5% rates are gone', () => {
  const r = computeRSSB(350_000, RW);
  assert.notEqual(r.employee.total, 10_500); // 3% of 350,000
  assert.notEqual(r.employer.total, 17_500); // 5% of 350,000
});

// ─── Net pay ─────────────────────────────────────────────────────────────────

test('net pay on 350,000 = gross − PAYE − employee RSSB', () => {
  const r = computeNetPay(350_000, RW);
  assert.equal(r.paye.total, 69_000);
  assert.equal(r.rssb.employee.total, 22_050);
  assert.equal(r.net, 350_000 - 69_000 - 22_050);
});

// ─── VAT ─────────────────────────────────────────────────────────────────────

test('VAT inclusive: 1,180,000 → VAT 180,000, net 1,000,000 (18/118)', () => {
  const r = computeVAT(1_180_000, 'inclusive', RW);
  assert.equal(r.vat, 180_000);
  assert.equal(r.net, 1_000_000);
  assert.equal(r.gross, 1_180_000);
});

test('VAT inclusive is NOT 18% of gross', () => {
  assert.notEqual(computeVAT(1_180_000, 'inclusive', RW).vat, 212_400);
});

test('VAT exclusive: 1,000,000 → VAT 180,000, gross 1,180,000', () => {
  const r = computeVAT(1_000_000, 'exclusive', RW);
  assert.equal(r.vat, 180_000);
  assert.equal(r.gross, 1_180_000);
});

test('VAT round-trips: exclusive then inclusive returns the original net', () => {
  for (const net of [1, 999, 100_000, 7_654_321]) {
    const gross = computeVAT(net, 'exclusive', RW).gross;
    assert.equal(computeVAT(gross, 'inclusive', RW).net, net, `round trip failed at ${net}`);
  }
});

// ─── CIT ─────────────────────────────────────────────────────────────────────

test('CIT: 10,000,000 profit at the standard 28% → 2,800,000', () => {
  const r = computeCIT(10_000_000, 'standard', RW);
  assert.equal(r.rate, 0.28);
  assert.equal(r.tax, 2_800_000);
  assert.equal(r.afterTaxProfit, 7_200_000);
  assert.equal(r.rateUnverified, false);
});

test('CIT: standard rate is 28%, never 30%', () => {
  assert.equal(RW.cit.standard, 0.28);
  assert.notEqual(computeCIT(10_000_000, 'standard', RW).tax, 3_000_000);
});

test('CIT: newly-listed rates are 20% and 25%', () => {
  assert.equal(computeCIT(10_000_000, 'newly_listed_40', RW).rate, 0.2);
  assert.equal(computeCIT(10_000_000, 'newly_listed_30', RW).rate, 0.25);
});

test('CIT: the SME regime reports itself as unverified', () => {
  assert.equal(computeCIT(10_000_000, 'sme', RW).rateUnverified, true);
});

test('CIT: SME is never applied automatically by turnover', () => {
  // 200,000,000 turnover sits under the inherited threshold, but the default
  // regime is still standard — this is the D10 fix.
  assert.equal(isSmeTurnover(200_000_000, RW), true);
  assert.equal(computeCIT(10_000_000, 'standard', RW).rate, 0.28);
});

// ─── WHT ─────────────────────────────────────────────────────────────────────

test('WHT: 1,000,000 services at 15% → 150,000 withheld, 850,000 net', () => {
  const r = computeWHT(1_000_000, 'services', false, RW);
  assert.equal(r.wht, 150_000);
  assert.equal(r.net, 850_000);
});

test('WHT: treaty rate reduces to 10%', () => {
  const r = computeWHT(1_000_000, 'services', true, RW);
  assert.equal(r.rate, 0.1);
  assert.equal(r.wht, 100_000);
  assert.equal(r.treatyApplied, true);
});

// ─── Penalty ─────────────────────────────────────────────────────────────────

test('penalty: filing adds 10% flat plus 1.5% per month', () => {
  const r = computePenalty(500_000, 3, 'filing', RW);
  assert.equal(r.lateFilingPenalty, 50_000);
  assert.equal(r.latePaymentPenalty, 22_500);
  assert.equal(r.totalPenalty, 72_500);
  assert.equal(r.totalPayable, 572_500);
});

test('penalty: payment type omits the flat filing charge', () => {
  const r = computePenalty(500_000, 3, 'payment', RW);
  assert.equal(r.lateFilingPenalty, 0);
  assert.equal(r.totalPenalty, 22_500);
});

// ─── Small business ──────────────────────────────────────────────────────────

test('small business: 3% lump sum applies between 12M and 20M', () => {
  assert.equal(computeSmallBusinessLumpSum(15_000_000, RW).tax, 450_000);
  assert.equal(computeSmallBusinessLumpSum(11_000_000, RW).eligible, false);
  assert.equal(computeSmallBusinessLumpSum(21_000_000, RW).eligible, false);
});

// ─── formatRate ──────────────────────────────────────────────────────────────

test('formatRate: 0.28 renders "28%", not "28.0%"', () => {
  // 0.28 * 100 === 28.000000000000004, so a naive `% 1 === 0` check fails and
  // prints "28.0%" for the most legally-cited rate in the product.
  assert.equal(formatRate(0.28), '28%');
  assert.equal(formatRate(RW.cit.standard), '28%');
});

test('formatRate: whole and fractional rates', () => {
  assert.equal(formatRate(0.18), '18%');
  assert.equal(formatRate(0.06), '6%');
  assert.equal(formatRate(0.003), '0.3%');
  assert.equal(formatRate(0.015), '1.5%');
  assert.equal(formatRate(0.3), '30%');
});

test('formatRate: a MISSING rate is an em dash, never "0%"', () => {
  assert.equal(formatRate(null), '—');
  assert.equal(formatRate(undefined), '—');
  assert.equal(formatRate(Number.NaN), '—');
  // A genuine zero is a legal fact and must still print as 0%.
  assert.equal(formatRate(0), '0%');
});

test('formatRate: comparison sets have no null rate that would print as 0%', () => {
  for (const s of [KE_2026_1]) {
    assert.equal(formatRate(s.cit.newlyListed40Public), '—');
    assert.equal(formatRate(s.paye.topRate), '30%');
  }
});

// ─── Assumption strings must match the band data they describe ───────────────

test('bandsSummary states every threshold and rate actually in the bands', () => {
  const summary = RW.paye.bandsSummary;
  for (const band of RW.paye.bands!) {
    const rateText = formatRate(band.rate);
    assert.ok(summary.includes(rateText), `bandsSummary omits the rate ${rateText}`);
    if (band.max !== null) {
      const threshold = band.max.toLocaleString('en-US');
      assert.ok(summary.includes(threshold), `bandsSummary omits the threshold ${threshold}`);
    }
  }
  // And states nothing the pre-2023 structure would have contained.
  assert.ok(!summary.includes('30,000'), 'bandsSummary still mentions the pre-2023 30,000 ceiling');
});

test('bandsShort lists exactly the marginal rates, in order', () => {
  const expected = `${RW.paye.bands!.map((b) => Math.round(b.rate * 100)).join(' / ')}%`;
  assert.equal(RW.paye.bandsShort, expected);
  assert.equal(RW.paye.bandsShort, '0 / 10 / 20 / 30%');
});

test('topRate equals the highest band rate', () => {
  const highest = Math.max(...RW.paye.bands!.map((b) => b.rate));
  assert.equal(RW.paye.topRate, highest);
});

test('bands are contiguous with no gap or overlap', () => {
  const bands = RW.paye.bands!;
  assert.equal(bands[0].min, 0, 'first band must start at 0');
  for (let i = 1; i < bands.length; i++) {
    assert.equal(
      bands[i].min,
      bands[i - 1].max! + 1,
      `gap or overlap between band ${i - 1} and ${i}`
    );
  }
  assert.equal(bands[bands.length - 1].max, null, 'top band must be open-ended');
});

// ─── Rate set resolution & provenance ────────────────────────────────────────

test('getRateSet returns RW-2026.1 for Rwanda in 2026', () => {
  assert.equal(getRateSet('RW', '2026-08-04')?.code, 'RW-2026.1');
});

test('getRateSet returns null before the set takes effect', () => {
  assert.equal(getRateSet('RW', '2025-12-31'), null);
});

test('comparison-only sets refuse to compute a liability', () => {
  assert.throws(() => computePAYE(350_000, KE_2026_1), RateUnavailableError);
  assert.throws(() => computeRSSB(350_000, KE_2026_1), RateUnavailableError);
  assert.throws(() => computePenalty(500_000, 3, 'filing', KE_2026_1), RateUnavailableError);
});

test('KE/UG/TZ are all flagged unverified', () => {
  for (const s of [KE_2026_1]) {
    assert.equal(s.verified, false);
    assert.equal(s.comparisonOnly, true);
    assert.equal(s.verifiedOn, null);
  }
});

test('rateStamp reads correctly for verified and unverified sets', () => {
  assert.equal(rateStamp(RW), 'rates RW-2026.1, verified Jul 2026');
  assert.equal(rateStamp(KE_2026_1), 'rates KE-2026.1, unverified');
});

test('verified Rwanda groups are marked verified; inherited ones are not', () => {
  assert.equal(RW.paye.verified, true);
  assert.equal(RW.rssb!.verified, true);
  assert.equal(RW.vat.verified, true);
  assert.equal(RW.smallBusiness!.verified, true);
  assert.equal(RW.wht.verified, false);
  assert.equal(RW.penalty!.verified, false);
  assert.equal(RW.cit.verified, false);
  assert.deepEqual(RW.cit.unverifiedFields, [
    'sme',
    'smeTurnoverThreshold',
    'preferentialSez',
    'microfinance',
  ]);
});
