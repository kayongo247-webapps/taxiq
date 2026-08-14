'use client';
import React, { useState, useMemo, useCallback, useRef } from 'react';
import {
  RateCompareChart,
  PeriodChart,
  BreakdownChart,
  AssumptionsCallout,
  PdfExportButton,
} from './CalculatorCharts';
import {
  CurrencyInput,
  ValidationMessage,
  HelpIcon,
  KeyboardShortcutHint,
  CALC_SHORTCUTS,
  useCalcKeyboardShortcuts,
} from './FormEnhancements';
import { RatesStamp } from './RatesStamp';
import { useRateSet } from '@/lib/rates/useRateSet';
import { computeCIT, isSmeTurnover, rateStamp, formatRate } from '@/lib/rates';
import type { CitRegime } from '@/lib/rates';

function validateProfit(val: string): string {
  const n = parseFloat(val) || 0;
  if (!val || n === 0) return 'Please enter the taxable profit amount.';
  if (n < 0) return 'Enter a positive profit. For a loss, CIT payable is RWF 0.';
  return '';
}

function validateTurnover(val: string): string {
  const n = parseFloat(val) || 0;
  if (n < 0) return 'Turnover cannot be negative.';
  return '';
}

const REGIME_META: { id: CitRegime; label: string; tip: string }[] = [
  {
    id: 'standard',
    label: 'Standard',
    tip: 'The default rate for a resident company (Law No. 051/2023)',
  },
  {
    id: 'newly_listed_40',
    label: 'Newly listed (≥40% public)',
    tip: 'Reduced rate for 5 years where at least 40% of shares are held by the public',
  },
  {
    id: 'newly_listed_30',
    label: 'Newly listed (≥30% public)',
    tip: 'Reduced rate for 5 years where at least 30% of shares are held by the public',
  },
  {
    id: 'sme',
    label: 'SME',
    tip: 'Small and medium enterprise rate. UNCONFIRMED — verify with RRA before relying on it',
  },
  {
    id: 'microfinance',
    label: 'Microfinance',
    tip: 'Registered microfinance institutions. UNCONFIRMED — verify with RRA',
  },
  {
    id: 'sez',
    label: 'Special Economic Zone',
    tip: 'Preferential rate for qualifying SEZ companies. UNCONFIRMED — verify with RRA',
  },
];

export default function CitCalculator() {
  const { rateSet, source } = useRateSet('RW');
  const [profit, setProfit] = useState('5000000');
  const [turnover, setTurnover] = useState('200000000');
  // D10 FIX: the regime is an explicit choice and defaults to standard. The
  // previous build auto-applied the SME rate whenever turnover fell below the
  // threshold, so the form opened showing 20% for a company that owes 28%.
  const [regime, setRegime] = useState<CitRegime>('standard');
  const [touched, setTouched] = useState({ profit: false, turnover: false });
  const exportRef = useRef<HTMLButtonElement>(null);

  const profitNum = parseFloat(profit.replace(/,/g, '')) || 0;
  const turnoverNum = parseFloat(turnover.replace(/,/g, '')) || 0;

  /** Only offer regimes the rate set actually carries a rate for. */
  const availableRegimes = useMemo(
    () =>
      REGIME_META.filter((m) => {
        try {
          computeCIT(0, m.id, rateSet);
          return true;
        } catch {
          return false;
        }
      }),
    [rateSet]
  );

  const result = useMemo(
    () => computeCIT(profitNum, regime, rateSet),
    [profitNum, regime, rateSet]
  );
  const smeEligible = isSmeTurnover(turnoverNum, rateSet);
  const smeThreshold = rateSet.cit.smeTurnoverThreshold;

  const profitError = touched.profit ? validateProfit(profit) : '';
  const turnoverError = touched.turnover ? validateTurnover(turnover) : '';

  const fmt = (n: number) => Math.round(n).toLocaleString();

  const CIT_ASSUMPTIONS = useMemo(
    () => [
      `Rwanda CIT standard rate: ${formatRate(rateSet.cit.standard)} (Law No. 051/2023, from 2024 income) · ${rateStamp(rateSet)}.`,
      rateSet.cit.newlyListed40Public !== null && rateSet.cit.newlyListed30Public !== null
        ? `Newly listed companies: ${formatRate(rateSet.cit.newlyListed40Public)} where ≥40% of shares are public, ${formatRate(rateSet.cit.newlyListed30Public)} where ≥30% — for 5 years.`
        : 'Newly listed rates not modelled.',
      'The rate regime is selected explicitly. It is never inferred from turnover.',
      'Taxable profit = net accounting profit after allowable deductions per RRA guidelines.',
      'Quarterly provisional CIT payments are required (25% of the prior year liability each quarter).',
      rateSet.cit.annualReturnDueMonths !== null
        ? `The annual CIT return is due ${rateSet.cit.annualReturnDueMonths} months after the end of the fiscal year.`
        : 'Annual return deadline not modelled.',
      rateSet.cit.lossCarryForwardYears !== null
        ? `Losses may be carried forward for up to ${rateSet.cit.lossCarryForwardYears} years (subject to conditions).`
        : 'Loss carry-forward not modelled.',
      ...((rateSet.cit.unverifiedFields ?? []).length
        ? [
            `UNCONFIRMED and requiring RRA verification: ${(rateSet.cit.unverifiedFields ?? []).join(', ')}.`,
          ]
        : []),
    ],
    [rateSet]
  );

  const periodData = useMemo(() => {
    const years = ['2021', '2022', '2023', '2024', '2025', '2026'];
    return years.map((y, i) => ({
      period: y,
      value: computeCIT(profitNum * (0.7 + i * 0.08), regime, rateSet).tax,
    }));
  }, [profitNum, regime, rateSet]);

  const breakdownItems = [
    { name: 'After-Tax Profit', value: result.afterTaxProfit, color: '#3B7DB8' },
    { name: 'CIT Payable', value: result.tax, color: '#ef4444' },
  ];

  const handleReset = useCallback(() => {
    setProfit('5000000');
    setTurnover('200000000');
    setRegime('standard');
    setTouched({ profit: false, turnover: false });
  }, []);

  useCalcKeyboardShortcuts({
    onReset: handleReset,
    onExport: () => exportRef.current?.click(),
  });

  const activeLabel = REGIME_META.find((m) => m.id === regime)?.label ?? 'Standard';

  return (
    <div id="cit-calc-export" className="flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="flex flex-col gap-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-lg text-foreground mb-1">
                CIT Calculator
              </h2>
              <p className="text-sm text-muted-foreground">
                Corporate Income Tax · Law 051/2023 · Rwanda
              </p>
              <div className="mt-2">
                <RatesStamp rateSet={rateSet} source={source} groups={['cit']} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <KeyboardShortcutHint shortcuts={CALC_SHORTCUTS} />
              <PdfExportButton
                ref={exportRef}
                targetId="cit-calc-export"
                filename="cit-calculator"
                title="Export PDF"
              />
            </div>
          </div>

          <CurrencyInput
            id="cit-profit"
            value={profit}
            onChange={(v) => {
              setProfit(v);
              setTouched((t) => ({ ...t, profit: true }));
            }}
            label="Taxable Profit"
            tooltip="Net accounting profit after all allowable deductions per RRA guidelines. This is the figure on which CIT is computed — not gross revenue."
            hint="Net profit after allowable deductions per RRA rules"
            placeholder="5000000"
            error={profitError}
          />

          <CurrencyInput
            id="cit-turnover"
            value={turnover}
            onChange={(v) => {
              setTurnover(v);
              setTouched((t) => ({ ...t, turnover: true }));
            }}
            label="Annual Turnover (optional)"
            tooltip="Total annual revenue before deductions. Advisory only — it flags possible SME eligibility but never changes the rate on its own."
            hint="Advisory: flags possible SME eligibility. Does not change the rate."
            placeholder="200000000"
            error={turnoverError}
          />

          <div>
            <div className="flex items-center gap-0.5 mb-2">
              <label className="text-sm font-semibold text-foreground">Rate Regime</label>
              <HelpIcon tooltip="Choose the regime that applies to this company. The standard rate applies unless the company qualifies for a specific concession — selecting one is a deliberate act, never automatic." />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {availableRegimes.map((m) => {
                const unconfirmed = (rateSet.cit.unverifiedFields ?? []).some(
                  (f) =>
                    (m.id === 'sme' && f === 'sme') ||
                    (m.id === 'sez' && f === 'preferentialSez') ||
                    (m.id === 'microfinance' && f === 'microfinance')
                );
                const thisRate = computeCIT(0, m.id, rateSet).rate;
                return (
                  <button
                    key={`cit-regime-${m.id}`}
                    onClick={() => setRegime(m.id)}
                    title={m.tip}
                    className={`px-3 py-2.5 rounded-xl border text-sm font-medium text-left transition-all ${
                      regime === m.id
                        ? 'border-primary bg-primary/8 text-primary'
                        : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    <span className="block">{m.label}</span>
                    <span className="text-xs font-mono opacity-70">
                      {formatRate(thisRate)}
                      {unconfirmed ? ' · unconfirmed' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {smeEligible && regime === 'standard' && smeThreshold !== null && (
            <ValidationMessage
              message={`Turnover is below RWF ${smeThreshold.toLocaleString()}, so an SME rate may be available. It is not applied automatically — select the SME regime only if you have confirmed eligibility with RRA.`}
              type="info"
            />
          )}

          {result.rateUnverified && (
            <ValidationMessage
              message={`The ${activeLabel} rate is not confirmed against an official RRA source. Verify before relying on this figure.`}
              type="warning"
            />
          )}

          <div className="bg-muted/50 rounded-xl p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              CIT Rates — Rwanda · {rateSet.code}
            </p>
            <div className="flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Standard rate</span>
                <span className="font-bold">{formatRate(rateSet.cit.standard)}</span>
              </div>
              {rateSet.cit.newlyListed40Public !== null && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Newly listed (≥40% public)</span>
                  <span className="font-bold">{formatRate(rateSet.cit.newlyListed40Public)}</span>
                </div>
              )}
              {rateSet.cit.newlyListed30Public !== null && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Newly listed (≥30% public)</span>
                  <span className="font-bold">{formatRate(rateSet.cit.newlyListed30Public)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Law reference</span>
                <span className="font-bold text-primary">051/2023</span>
              </div>
            </div>
          </div>

          <AssumptionsCallout items={CIT_ASSUMPTIONS} />
        </div>

        <div className="result-card flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-foreground">CIT Liability</h3>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full ${result.rateUnverified ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'}`}
            >
              {activeLabel} {formatRate(result.rate)}
            </span>
          </div>

          {(profitError || turnoverError) && (
            <ValidationMessage message={profitError || turnoverError} type="error" />
          )}

          <div className="flex flex-col gap-3">
            {[
              { label: 'Taxable Profit', value: `RWF ${fmt(result.profit)}` },
              { label: 'CIT Rate Applied', value: formatRate(result.rate) },
              { label: 'CIT Payable', value: `RWF ${fmt(result.tax)}` },
              { label: 'After-Tax Profit', value: `RWF ${fmt(result.afterTaxProfit)}` },
            ].map((item, i) => (
              <div
                key={`cit-r-${i}`}
                className="flex items-center justify-between py-3 border-b border-border last:border-0"
              >
                <span className="text-sm text-muted-foreground">{item.label}</span>
                <span className="font-mono font-bold text-lg tabular-nums text-foreground">
                  {item.value}
                </span>
              </div>
            ))}
          </div>

          <div className="bg-primary/10 border border-primary/25 rounded-xl p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Total CIT Payable</p>
            <p className="font-display font-extrabold text-4xl text-primary tabular-nums">
              RWF {fmt(result.tax)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Effective rate: {(result.effectiveRate * 100).toFixed(1)}%
            </p>
          </div>

          <div className="bg-muted/50 rounded-xl p-3">
            <p className="text-xs text-muted-foreground">
              Quarterly provisional CIT payments required.
              {rateSet.cit.annualReturnDueMonths !== null &&
                ` Final return due ${rateSet.cit.annualReturnDueMonths} months after fiscal year-end.`}
            </p>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-card border border-border rounded-2xl p-6">
        <RateCompareChart
          effectiveRate={result.effectiveRate}
          statutoryRate={rateSet.cit.standard}
          label="CIT Rate"
        />
        <PeriodChart data={periodData} label="CIT (RWF)" color="#ef4444" />
        <BreakdownChart items={breakdownItems} title="Profit Breakdown" unit="RWF " />
      </div>
    </div>
  );
}
