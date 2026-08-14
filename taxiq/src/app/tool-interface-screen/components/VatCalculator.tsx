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
import { computeVAT, rateStamp, formatRate } from '@/lib/rates';

function validateAmount(val: string): string {
  const n = parseFloat(val) || 0;
  if (!val || n === 0) return 'Please enter an amount to calculate VAT.';
  if (n < 0) return 'Amount cannot be negative.';
  if (n > 1000000000) return 'Value seems unusually high — please verify.';
  return '';
}

export default function VatCalculator() {
  const { rateSet, source } = useRateSet('RW');
  const [amount, setAmount] = useState('100000');
  const [direction, setDirection] = useState<'exclusive' | 'inclusive'>('exclusive');
  const [touched, setTouched] = useState(false);
  const exportRef = useRef<HTMLButtonElement>(null);

  const VAT_RATE = rateSet.vat.standard;
  const threshold = rateSet.vat.registrationThreshold;
  const dueDay = rateSet.vat.filingDueDayOfMonth;
  // Inclusive extraction is r/(1+r) — 18/118, not 18% of gross.
  const inclusiveFraction = `${Math.round(VAT_RATE * 100)}/${Math.round((1 + VAT_RATE) * 100)}`;

  const amountError = touched ? validateAmount(amount) : '';
  const amountNum = parseFloat(amount.replace(/,/g, '')) || 0;

  const result = useMemo(
    () => computeVAT(amountNum, direction, rateSet),
    [amountNum, direction, rateSet]
  );
  const { net: netAmount, vat: vatAmount, gross: grossAmount } = result;

  const fmt = (n: number) => Math.round(n).toLocaleString();
  const effectiveRate = netAmount > 0 ? vatAmount / netAmount : 0;

  const VAT_ASSUMPTIONS = useMemo(
    () => [
      `Rwanda standard VAT rate: ${formatRate(VAT_RATE)} · ${rateStamp(rateSet)}.`,
      'VAT Exclusive: VAT is added on top of the entered net amount.',
      `VAT Inclusive: VAT is extracted from the entered gross amount as Gross × ${inclusiveFraction} — not ${formatRate(VAT_RATE)} of gross.`,
      'Zero-rated supplies (exports, certain food items) are not modelled here.',
      'EBM (Electronic Billing Machine) invoicing is mandatory for all registered taxpayers.',
      threshold !== null
        ? `VAT registration threshold: RWF ${threshold.toLocaleString()} annual turnover.`
        : 'VAT registration threshold not modelled for this jurisdiction.',
      dueDay !== null
        ? `Return and payment are due on the ${dueDay}th of the following month.`
        : 'Filing deadline not modelled for this jurisdiction.',
    ],
    [rateSet, VAT_RATE, threshold, dueDay, inclusiveFraction]
  );

  const periodData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    return months.map((m, i) => ({
      period: m,
      value: computeVAT(amountNum * (1 + (i - 2.5) * 0.05), direction, rateSet).vat,
    }));
  }, [amountNum, direction, rateSet]);

  const breakdownItems = [
    { name: 'Net Amount', value: netAmount, color: '#3B7DB8' },
    { name: `VAT (${formatRate(VAT_RATE)})`, value: vatAmount, color: '#f59e0b' },
  ];

  const handleReset = useCallback(() => {
    setAmount('100000');
    setDirection('exclusive');
    setTouched(false);
  }, []);

  useCalcKeyboardShortcuts({
    onReset: handleReset,
    onExport: () => exportRef.current?.click(),
  });

  return (
    <div id="vat-calc-export" className="flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="flex flex-col gap-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-lg text-foreground mb-1">
                VAT Calculator
              </h2>
              <p className="text-sm text-muted-foreground">
                Rwanda standard rate {formatRate(VAT_RATE)} · EBM compliance
              </p>
              <div className="mt-2">
                <RatesStamp rateSet={rateSet} source={source} groups={['vat']} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <KeyboardShortcutHint shortcuts={CALC_SHORTCUTS} />
              <PdfExportButton
                ref={exportRef}
                targetId="vat-calc-export"
                filename="vat-calculator"
                title="Export PDF"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2">
              Calculation Direction
            </p>
            <div className="flex gap-2 bg-muted p-1 rounded-xl w-fit">
              {(['exclusive', 'inclusive'] as const).map((d) => (
                <button
                  key={`vat-dir-${d}`}
                  onClick={() => setDirection(d)}
                  title={
                    d === 'exclusive'
                      ? 'You know the price before VAT — compute VAT to add on top'
                      : 'You know the total price including VAT — extract the VAT component'
                  }
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${direction === d ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  VAT {d === 'exclusive' ? 'Exclusive' : 'Inclusive'}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              {direction === 'exclusive'
                ? 'Exclusive: VAT is added on top of your entered amount (net → gross)'
                : 'Inclusive: VAT is extracted from your entered amount (gross → net)'}
            </p>
          </div>

          <CurrencyInput
            id="vat-amount"
            value={amount}
            onChange={(v) => {
              setAmount(v);
              setTouched(true);
            }}
            label={
              direction === 'exclusive' ? 'Net Amount (excl. VAT)' : 'Gross Amount (incl. VAT)'
            }
            tooltip={
              direction === 'exclusive'
                ? `Enter the price before VAT. Rwanda VAT of ${formatRate(VAT_RATE)} will be calculated and added to give the gross amount.`
                : `Enter the total price already including VAT. The calculator extracts the VAT component as Gross × ${inclusiveFraction}.`
            }
            hint={
              direction === 'exclusive'
                ? 'Enter the amount before VAT is added'
                : 'Enter the total amount including VAT'
            }
            placeholder="100000"
            error={amountError}
          />

          {threshold !== null && amountNum > 0 && amountNum < threshold && (
            <ValidationMessage
              message={`Note: VAT registration is required only when annual turnover exceeds RWF ${threshold.toLocaleString()}.`}
              type="info"
            />
          )}

          <div className="bg-muted/50 rounded-xl p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Rwanda VAT Info · {rateSet.code}
            </p>
            <div className="flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Standard rate</span>
                <span className="font-bold">{formatRate(VAT_RATE)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Zero-rated (exports)</span>
                <span className="font-bold">{formatRate(rateSet.vat.zeroRated)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">EBM required</span>
                <span className="font-bold text-success">Yes</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Filing frequency</span>
                <span className="font-bold">Monthly</span>
              </div>
              {threshold !== null && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Registration threshold</span>
                  <span className="font-bold">RWF {threshold.toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          <AssumptionsCallout items={VAT_ASSUMPTIONS} />
        </div>

        <div className="result-card flex flex-col gap-5">
          <h3 className="font-display font-semibold text-base text-foreground">VAT Breakdown</h3>

          {amountError && <ValidationMessage message={amountError} type="error" />}

          <div className="flex flex-col gap-3">
            {[
              {
                label: 'Net Amount (excl. VAT)',
                value: `RWF ${fmt(netAmount)}`,
                color: 'text-foreground',
              },
              {
                label: `VAT Amount (${formatRate(VAT_RATE)})`,
                value: `RWF ${fmt(vatAmount)}`,
                color: 'text-warning',
              },
              {
                label: 'Gross Amount (incl. VAT)',
                value: `RWF ${fmt(grossAmount)}`,
                color: 'text-primary',
              },
            ].map((item, i) => (
              <div
                key={`vat-result-${i}`}
                className="flex items-center justify-between py-3 border-b border-border last:border-0"
              >
                <span className="text-sm text-muted-foreground">{item.label}</span>
                <span className={`font-mono font-bold text-lg tabular-nums ${item.color}`}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>

          <div className="bg-primary/10 border border-primary/25 rounded-xl p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">VAT Amount to Remit to RRA</p>
            <p className="font-display font-extrabold text-3xl text-primary tabular-nums">
              RWF {fmt(vatAmount)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Effective rate: {(effectiveRate * 100).toFixed(1)}%
            </p>
          </div>

          <div className="bg-muted/50 rounded-xl p-3">
            <p className="text-xs text-muted-foreground">
              EBM invoice required for all B2B and B2C transactions. Input VAT credit available on
              qualifying purchases.
              {dueDay !== null && ` Remit by the ${dueDay}th of the following month.`}
            </p>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-card border border-border rounded-2xl p-6">
        <RateCompareChart effectiveRate={effectiveRate} statutoryRate={VAT_RATE} label="VAT Rate" />
        <PeriodChart data={periodData} label="VAT (RWF)" color="#f59e0b" />
        <BreakdownChart items={breakdownItems} title="Amount Breakdown" unit="RWF " />
      </div>
    </div>
  );
}
