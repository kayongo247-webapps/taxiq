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
import { computePenalty, rateStamp, formatRate } from '@/lib/rates';

function validateTaxDue(val: string): string {
  const n = parseFloat(val) || 0;
  if (!val || n === 0) return 'Please enter the original tax due amount.';
  if (n < 0) return 'Tax due cannot be negative.';
  return '';
}

function validateMonths(val: string): string {
  const n = parseInt(val) || 0;
  if (n < 0) return 'Months late cannot be negative.';
  if (n > 120) return 'Value exceeds 10 years — please verify.';
  return '';
}

export default function PenaltyCalculator() {
  const { rateSet, source } = useRateSet('RW');
  const [taxDue, setTaxDue] = useState('500000');
  const [monthsLate, setMonthsLate] = useState('3');
  const [penaltyType, setPenaltyType] = useState<'filing' | 'payment'>('filing');
  const [touched, setTouched] = useState({ tax: false, months: false });
  const exportRef = useRef<HTMLButtonElement>(null);

  const p = rateSet.penalty!;
  const taxNum = parseFloat(taxDue.replace(/,/g, '')) || 0;
  const months = parseInt(monthsLate) || 0;

  const taxError = touched.tax ? validateTaxDue(taxDue) : '';
  const monthsError = touched.months ? validateMonths(monthsLate) : '';

  const result = useMemo(
    () => computePenalty(taxNum, months, penaltyType, rateSet),
    [taxNum, months, penaltyType, rateSet]
  );

  const fmt = (n: number) => Math.round(n).toLocaleString();

  const PENALTY_ASSUMPTIONS = useMemo(
    () => [
      `Late filing penalty: flat ${formatRate(p.lateFilingFlat)} of tax due, applied once at the time of late submission · ${rateStamp(rateSet)}.`,
      `Late payment penalty: ${formatRate(p.latePaymentPerMonth)} per month on the outstanding tax balance.`,
      'Both penalties can apply simultaneously if the return is filed late AND payment is delayed.',
      'Voluntary disclosure to RRA before audit may result in reduced penalties.',
      'Interest on overdue tax accrues separately and is not included in this calculation.',
      'RRA may grant payment arrangements for large liabilities — contact RRA for details.',
      ...(p.verified
        ? []
        : [
            'These penalty rates carry over from the previous build and have NOT been confirmed against an RRA source. Verify before relying on them.',
          ]),
    ],
    [rateSet, p]
  );

  const periodData = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        period: `M${i + 1}`,
        value: computePenalty(taxNum, i + 1, penaltyType, rateSet).totalPenalty,
      })),
    [taxNum, penaltyType, rateSet]
  );

  const breakdownItems = [
    { name: 'Original Tax', value: result.taxDue, color: '#3B7DB8' },
    ...(penaltyType === 'filing'
      ? [
          {
            name: `Filing Penalty (${formatRate(p.lateFilingFlat)})`,
            value: result.lateFilingPenalty,
            color: '#f59e0b',
          },
        ]
      : []),
    {
      name: `Monthly Penalty (${months}×${formatRate(p.latePaymentPerMonth)})`,
      value: result.latePaymentPenalty,
      color: '#ef4444',
    },
  ];

  const handleReset = useCallback(() => {
    setTaxDue('500000');
    setMonthsLate('3');
    setPenaltyType('filing');
    setTouched({ tax: false, months: false });
  }, []);

  useCalcKeyboardShortcuts({
    onReset: handleReset,
    onExport: () => exportRef.current?.click(),
  });

  return (
    <div id="penalty-calc-export" className="flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="flex flex-col gap-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-lg text-foreground mb-1">
                Penalty Calculator
              </h2>
              <p className="text-sm text-muted-foreground">
                Late filing &amp; payment penalties · RRA Rwanda
              </p>
              <div className="mt-2">
                <RatesStamp rateSet={rateSet} source={source} groups={['penalty']} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <KeyboardShortcutHint shortcuts={CALC_SHORTCUTS} />
              <PdfExportButton
                ref={exportRef}
                targetId="penalty-calc-export"
                filename="penalty-calculator"
                title="Export PDF"
              />
            </div>
          </div>

          {!p.verified && (
            <ValidationMessage
              message="These penalty rates have not been confirmed against an official RRA source. Treat the result as indicative."
              type="warning"
            />
          )}

          <div>
            <div className="flex items-center gap-0.5 mb-2">
              <p className="text-sm font-semibold text-foreground">Penalty Type</p>
              <HelpIcon
                tooltip={`Late Filing: a flat ${formatRate(p.lateFilingFlat)} penalty applied once when a return is submitted after the deadline. Late Payment: ${formatRate(p.latePaymentPerMonth)} per month on the unpaid tax balance. Both can apply simultaneously.`}
              />
            </div>
            <div className="flex gap-2 bg-muted p-1 rounded-xl w-fit">
              {(['filing', 'payment'] as const).map((t) => (
                <button
                  key={`penalty-type-${t}`}
                  onClick={() => setPenaltyType(t)}
                  title={
                    t === 'filing'
                      ? `Flat ${formatRate(p.lateFilingFlat)} penalty for submitting a tax return after the due date`
                      : `${formatRate(p.latePaymentPerMonth)} per month penalty for paying tax after the due date`
                  }
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${penaltyType === t ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  Late {t === 'filing' ? 'Filing' : 'Payment'}
                </button>
              ))}
            </div>
          </div>

          <CurrencyInput
            id="penalty-tax"
            value={taxDue}
            onChange={(v) => {
              setTaxDue(v);
              setTouched((t) => ({ ...t, tax: true }));
            }}
            label="Original Tax Due"
            tooltip="The original tax liability before any penalties. This is the amount assessed by RRA or self-assessed on your tax return. Penalties are calculated as a percentage of this figure."
            hint="The tax amount before penalties are applied"
            placeholder="500000"
            error={taxError}
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-0.5 mb-1.5">
              <label htmlFor="penalty-months" className="text-sm font-semibold text-foreground">
                Months Late
              </label>
              <HelpIcon
                tooltip={`Number of months the filing or payment is overdue. The monthly penalty of ${formatRate(p.latePaymentPerMonth)} accrues for each full month of delay. Even partial months may be counted as full months by RRA.`}
              />
            </div>
            <input
              id="penalty-months"
              type="number"
              min="0"
              max="120"
              value={monthsLate}
              onChange={(e) => {
                setMonthsLate(e.target.value);
                setTouched((t) => ({ ...t, months: true }));
              }}
              className={`input-field font-mono ${monthsError ? 'border-danger focus:ring-danger/30' : ''}`}
              placeholder="3"
            />
            {monthsError && <ValidationMessage message={monthsError} type="error" />}
            {!monthsError && months > 12 && (
              <ValidationMessage
                message={`${months} months late — cumulative monthly penalty is ${formatRate(p.latePaymentPerMonth * months)} of tax due.`}
                type="warning"
              />
            )}
          </div>

          <div className="bg-danger/8 border border-danger/20 rounded-xl p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Rwanda Penalty Rules · {rateSet.code}
            </p>
            <div className="flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Late filing (flat)</span>
                <span className="font-bold text-danger">
                  {formatRate(p.lateFilingFlat)} of tax due
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Late payment (monthly)</span>
                <span className="font-bold text-danger">
                  {formatRate(p.latePaymentPerMonth)} per month
                </span>
              </div>
            </div>
          </div>

          <AssumptionsCallout items={PENALTY_ASSUMPTIONS} />
        </div>

        <div className="result-card flex flex-col gap-5">
          <h3 className="font-display font-semibold text-base text-foreground">
            Penalty Breakdown
          </h3>

          {(taxError || monthsError) && (
            <ValidationMessage message={taxError || monthsError} type="error" />
          )}

          <div className="flex flex-col gap-3">
            <div className="flex justify-between py-3 border-b border-border">
              <span className="text-sm text-muted-foreground">Original Tax Due</span>
              <span className="font-mono font-bold text-lg tabular-nums">
                RWF {fmt(result.taxDue)}
              </span>
            </div>
            {penaltyType === 'filing' && (
              <div className="flex justify-between py-3 border-b border-border">
                <span className="text-sm text-muted-foreground">
                  Late Filing Penalty ({formatRate(p.lateFilingFlat)})
                </span>
                <span className="font-mono font-bold text-lg tabular-nums text-danger">
                  RWF {fmt(result.lateFilingPenalty)}
                </span>
              </div>
            )}
            <div className="flex justify-between py-3 border-b border-border">
              <span className="text-sm text-muted-foreground">
                Monthly Penalty ({months} × {formatRate(p.latePaymentPerMonth)})
              </span>
              <span className="font-mono font-bold text-lg tabular-nums text-danger">
                RWF {fmt(result.latePaymentPenalty)}
              </span>
            </div>
            <div className="flex justify-between py-3 border-b border-border">
              <span className="text-sm font-semibold text-foreground">Total Penalties</span>
              <span className="font-mono font-bold text-lg tabular-nums text-danger">
                RWF {fmt(result.totalPenalty)}
              </span>
            </div>
          </div>

          <div className="bg-danger/10 border border-danger/25 rounded-xl p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Total Amount Payable to RRA</p>
            <p className="font-display font-extrabold text-4xl text-danger tabular-nums">
              RWF {fmt(result.totalPayable)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Penalty: {(result.effectivePenaltyRate * 100).toFixed(1)}% of original tax
            </p>
          </div>

          <div className="bg-muted/50 rounded-xl p-3">
            <p className="text-xs text-muted-foreground">
              Voluntary disclosure may reduce penalties. Contact RRA for payment arrangements on
              large liabilities.
            </p>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-card border border-border rounded-2xl p-6">
        <RateCompareChart
          effectiveRate={result.effectivePenaltyRate}
          statutoryRate={
            penaltyType === 'filing' ? p.lateFilingFlat : p.latePaymentPerMonth * months
          }
          label="Penalty Rate"
        />
        <PeriodChart data={periodData} label="Cumulative Penalty (RWF)" color="#ef4444" />
        <BreakdownChart items={breakdownItems} title="Total Payable Breakdown" unit="RWF " />
      </div>
    </div>
  );
}
