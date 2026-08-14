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
  KeyboardShortcutHint,
  CALC_SHORTCUTS,
  useCalcKeyboardShortcuts,
} from './FormEnhancements';
import { RatesStamp } from './RatesStamp';
import { useRateSet } from '@/lib/rates/useRateSet';
import { computePAYE, computeRSSB, rateStamp, formatRate } from '@/lib/rates';

function validateGross(val: string): string {
  const n = parseFloat(val) || 0;
  if (!val || n === 0) return 'Please enter a gross salary amount.';
  if (n < 0) return 'Salary cannot be negative.';
  if (n > 100000000) return 'Value seems unusually high — please verify.';
  return '';
}

export default function PayeCalculator() {
  const { rateSet, source } = useRateSet('RW');
  const [gross, setGross] = useState('450000');
  const [period, setPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [touched, setTouched] = useState(false);
  const exportRef = useRef<HTMLButtonElement>(null);

  const grossError = touched ? validateGross(gross) : '';
  const grossNum = parseFloat(gross.replace(/,/g, '')) || 0;
  const multiplier = period === 'annual' ? 1 / 12 : 1;
  const monthlyGross = grossNum * multiplier;

  const result = useMemo(() => computePAYE(monthlyGross, rateSet), [monthlyGross, rateSet]);
  const rssb = useMemo(() => computeRSSB(monthlyGross, rateSet), [monthlyGross, rateSet]);

  const net = Math.round(monthlyGross) - result.total - rssb.employee.total;
  const fmt = (n: number) => Math.round(n).toLocaleString();

  const bands = rateSet.paye.bands ?? [];
  const freeCeiling = bands[0]?.max ?? 0;
  // Derived from the rate set, never a literal.
  const topRate = rateSet.paye.topRate ?? bands[bands.length - 1]?.rate ?? 0;
  const r = rateSet.rssb!;

  const PAYE_ASSUMPTIONS = useMemo(
    () => [
      `Rwanda 2026 monthly PAYE: ${rateSet.paye.bandsSummary} · ${rateStamp(rateSet)}.`,
      `PAYE is assessed on ${rateSet.paye.basis === 'gross' ? 'gross salary' : 'gross salary less the employee pension contribution'}.`,
      `RSSB employee: ${formatRate(r.pensionEmployee)} pension + ${formatRate(r.maternityEmployee)} maternity, deducted from pay.`,
      `RSSB employer: ${formatRate(r.pensionEmployer)} pension + ${formatRate(r.maternityEmployer)} maternity + ${formatRate(r.occupationalHazardEmployer)} occupational hazard — an employer cost, not deducted from the employee.`,
      'The contribution base includes transport allowance, following the 2025 RSSB reform.',
      'Annual mode divides the input by 12 and reports on a monthly basis.',
      'No other allowances, benefits-in-kind, or deductions are modelled.',
    ],
    [rateSet, r]
  );

  const periodData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    return months.map((m, i) => ({
      period: m,
      value: computePAYE(monthlyGross * (1 + (i - 2.5) * 0.02), rateSet).total,
    }));
  }, [monthlyGross, rateSet]);

  const breakdownItems = [
    { name: 'Net Take-Home', value: net, color: '#3B7DB8' },
    { name: 'PAYE', value: result.total, color: '#ef4444' },
    { name: 'RSSB (Employee)', value: rssb.employee.total, color: '#f59e0b' },
  ];

  const handleReset = useCallback(() => {
    setGross('450000');
    setPeriod('monthly');
    setTouched(false);
  }, []);

  useCalcKeyboardShortcuts({
    onReset: handleReset,
    onExport: () => exportRef.current?.click(),
  });

  return (
    <div id="paye-calc-export" className="flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input */}
        <div className="flex flex-col gap-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-lg text-foreground mb-1">
                PAYE Calculator
              </h2>
              <p className="text-sm text-muted-foreground">Rwanda · RRA progressive bands</p>
              <div className="mt-2">
                <RatesStamp rateSet={rateSet} source={source} groups={['paye', 'rssb']} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <KeyboardShortcutHint shortcuts={CALC_SHORTCUTS} />
              <PdfExportButton
                ref={exportRef}
                targetId="paye-calc-export"
                filename="paye-calculator"
                title="Export PDF"
              />
            </div>
          </div>

          <div className="flex gap-2 bg-muted p-1 rounded-xl w-fit">
            {(['monthly', 'annual'] as const).map((p) => (
              <button
                key={`period-${p}`}
                onClick={() => setPeriod(p)}
                title={
                  p === 'monthly'
                    ? 'Calculate based on monthly salary'
                    : 'Enter annual salary — divided by 12 for monthly PAYE'
                }
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${period === p ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {p === 'monthly' ? 'Monthly' : 'Annual'}
              </button>
            ))}
          </div>

          <CurrencyInput
            id="paye-gross"
            value={gross}
            onChange={(v) => {
              setGross(v);
              setTouched(true);
            }}
            label={`Gross ${period === 'monthly' ? 'Monthly' : 'Annual'} Salary`}
            tooltip={
              period === 'monthly'
                ? `Enter the total monthly salary before deductions. PAYE and RSSB (${formatRate(r.pensionEmployee + r.maternityEmployee)} employee) are computed from this figure.`
                : 'Enter the full annual salary. It will be divided by 12 to compute monthly PAYE using Rwanda progressive bands.'
            }
            hint="Enter the gross salary before any deductions"
            placeholder="450000"
            error={grossError}
          />

          <div className="bg-muted/50 rounded-xl p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Rwanda PAYE Bands · {rateSet.code}
            </p>
            <div className="flex flex-col gap-1.5">
              {(rateSet.paye.bands ?? []).map((band, i) => (
                <div key={`band-${i}`} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground font-mono">
                    {band.max === null
                      ? `${band.min.toLocaleString()}+ RWF`
                      : `${band.min.toLocaleString()} – ${band.max.toLocaleString()} RWF`}
                  </span>
                  <span className="font-bold text-foreground">{formatRate(band.rate)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-border">
              <p className="text-xs text-muted-foreground">
                RSSB employee {formatRate(r.pensionEmployee)} pension +{' '}
                {formatRate(r.maternityEmployee)} maternity · employer{' '}
                {formatRate(r.pensionEmployer)} + {formatRate(r.maternityEmployer)} +{' '}
                {formatRate(r.occupationalHazardEmployer)} hazard
              </p>
            </div>
          </div>

          <AssumptionsCallout items={PAYE_ASSUMPTIONS} />
        </div>

        {/* Results */}
        <div className="result-card flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-foreground">
              Calculation Result
            </h3>
            <span className="text-xs text-muted-foreground font-mono">Monthly basis</span>
          </div>

          {grossError && <ValidationMessage message={grossError} type="error" />}
          {!grossError && monthlyGross > 0 && monthlyGross <= freeCeiling && (
            <ValidationMessage
              message={`Salary is at or below the RWF ${freeCeiling.toLocaleString()} tax-free threshold — no PAYE applies.`}
              type="info"
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: 'Gross Salary',
                value: fmt(monthlyGross),
                color: 'text-foreground',
                highlight: false,
              },
              {
                label: 'Taxable Base',
                value: fmt(result.taxableBase),
                color: 'text-foreground',
                highlight: false,
              },
              {
                label: 'PAYE Deducted',
                value: fmt(result.total),
                color: 'text-danger',
                highlight: true,
              },
              {
                label: 'RSSB (Employee)',
                value: fmt(rssb.employee.total),
                color: 'text-warning',
                highlight: false,
              },
            ].map((item, i) => (
              <div
                key={`result-${i}`}
                className={`p-3 rounded-xl ${item.highlight ? 'bg-danger/8 border border-danger/20' : 'bg-background border border-border'}`}
              >
                <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                <p className={`font-mono font-bold text-xl tabular-nums ${item.color}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-primary/10 border border-primary/25 rounded-xl p-5 text-center">
            <p className="text-sm text-muted-foreground mb-1">Net Take-Home Pay</p>
            <p className="font-display font-extrabold text-4xl text-primary tabular-nums">
              RWF {fmt(net)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              per month · effective rate {(result.effectiveRate * 100).toFixed(1)}%
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Tax Bracket Breakdown
            </p>
            <div className="flex flex-col gap-2">
              {result.bands.map((b, i) => (
                <div key={`bracket-${i}`} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {b.range} @ {formatRate(b.rate)}
                  </span>
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    RWF {fmt(b.tax)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between text-sm pt-2 border-t border-border">
                <span className="font-semibold text-foreground">Total PAYE</span>
                <span className="font-mono font-bold text-danger tabular-nums">
                  RWF {fmt(result.total)}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-muted/50 rounded-xl p-3">
            <p className="text-xs text-muted-foreground">
              Employer total cost:{' '}
              <span className="font-mono font-semibold text-foreground">
                RWF {fmt(rssb.totalEmployerCost)}
              </span>{' '}
              (includes RSSB employer:{' '}
              <span className="font-mono">RWF {fmt(rssb.employer.total)}</span>)
            </p>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-card border border-border rounded-2xl p-6">
        <RateCompareChart
          effectiveRate={result.effectiveRate}
          statutoryRate={topRate}
          label="PAYE Rate"
        />
        <PeriodChart data={periodData} label="PAYE (RWF)" color="#ef4444" />
        <BreakdownChart items={breakdownItems} title="Salary Breakdown" unit="RWF " />
      </div>
    </div>
  );
}
