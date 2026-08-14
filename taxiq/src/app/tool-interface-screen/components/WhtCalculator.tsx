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
import { computeWHT, rateStamp, formatRate } from '@/lib/rates';
import type { WhtPaymentType } from '@/lib/rates';

/** Labels and help text only — every rate comes from the rate set. */
const WHT_TYPE_META: { id: WhtPaymentType; label: string; tip: string }[] = [
  {
    id: 'services',
    label: 'Services',
    tip: 'Payments for professional or technical services rendered by a non-employee',
  },
  { id: 'dividends', label: 'Dividends', tip: 'Profit distributions to shareholders' },
  {
    id: 'interest',
    label: 'Interest',
    tip: 'Interest payments on loans or deposits — withheld at source',
  },
  {
    id: 'rent',
    label: 'Rent',
    tip: 'Rental payments for property or equipment — WHT applies to the gross rent',
  },
  {
    id: 'royalties',
    label: 'Royalties',
    tip: 'Payments for use of intellectual property, patents, or copyrights',
  },
  {
    id: 'management',
    label: 'Management Fees',
    tip: 'Fees paid for management, consulting, or administrative services',
  },
  {
    id: 'contractor',
    label: 'Contractor (non-resident)',
    tip: 'Payments to non-resident contractors — a DTA may reduce this rate',
  },
];

function validateGross(val: string): string {
  const n = parseFloat(val) || 0;
  if (!val || n === 0) return 'Please enter the gross payment amount.';
  if (n < 0) return 'Amount cannot be negative.';
  return '';
}

export default function WhtCalculator() {
  const { rateSet, source } = useRateSet('RW');
  const [gross, setGross] = useState('1000000');
  const [paymentType, setPaymentType] = useState<WhtPaymentType>('services');
  const [hasTreaty, setHasTreaty] = useState(false);
  const [touched, setTouched] = useState(false);
  const exportRef = useRef<HTMLButtonElement>(null);

  const grossError = touched ? validateGross(gross) : '';
  const grossNum = parseFloat(gross.replace(/,/g, '')) || 0;

  const treatyRate = rateSet.wht.treatyRate;
  const dueDay = rateSet.wht.filingDueDayOfMonth;
  const standardRate = rateSet.wht.byType.services;

  const result = useMemo(
    () => computeWHT(grossNum, paymentType, hasTreaty, rateSet),
    [grossNum, paymentType, hasTreaty, rateSet]
  );

  const fmt = (n: number) => Math.round(n).toLocaleString();

  const WHT_ASSUMPTIONS = useMemo(
    () => [
      `Rwanda WHT: ${formatRate(standardRate)} on the payment types listed · ${rateStamp(rateSet)}.`,
      treatyRate !== null
        ? `DTA treaty rate: ${formatRate(treatyRate)} — applies only where a valid treaty is in force between Rwanda and the recipient's country.`
        : 'No treaty rate is modelled for this jurisdiction.',
      dueDay !== null
        ? `WHT must be withheld by the payer and remitted to RRA by the ${dueDay}th of the following month.`
        : 'Remittance deadline not modelled for this jurisdiction.',
      'Non-resident WHT rates may differ under specific treaties; verify the applicable DTA before applying a reduced rate.',
      'Resident individuals receiving dividends may be treated differently under personal income tax rules.',
      ...(rateSet.wht.verified
        ? []
        : [
            'These WHT rates carry over from the previous build and have not been confirmed against an RRA source.',
          ]),
    ],
    [rateSet, standardRate, treatyRate, dueDay]
  );

  const periodData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    return months.map((m, i) => ({
      period: m,
      value: computeWHT(grossNum * (0.8 + i * 0.06), paymentType, hasTreaty, rateSet).wht,
    }));
  }, [grossNum, paymentType, hasTreaty, rateSet]);

  const breakdownItems = [
    { name: 'Net to Recipient', value: result.net, color: '#3B7DB8' },
    { name: 'WHT Withheld', value: result.wht, color: '#ef4444' },
  ];

  const handleReset = useCallback(() => {
    setGross('1000000');
    setPaymentType('services');
    setHasTreaty(false);
    setTouched(false);
  }, []);

  useCalcKeyboardShortcuts({
    onReset: handleReset,
    onExport: () => exportRef.current?.click(),
  });

  return (
    <div id="wht-calc-export" className="flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="flex flex-col gap-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-lg text-foreground mb-1">
                WHT Calculator
              </h2>
              <p className="text-sm text-muted-foreground">Withholding Tax · Rwanda</p>
              <div className="mt-2">
                <RatesStamp rateSet={rateSet} source={source} groups={['wht']} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <KeyboardShortcutHint shortcuts={CALC_SHORTCUTS} />
              <PdfExportButton
                ref={exportRef}
                targetId="wht-calc-export"
                filename="wht-calculator"
                title="Export PDF"
              />
            </div>
          </div>

          <CurrencyInput
            id="wht-gross"
            value={gross}
            onChange={(v) => {
              setGross(v);
              setTouched(true);
            }}
            label="Gross Payment Amount"
            tooltip="Enter the full payment amount before WHT is deducted. WHT is withheld by the payer and remitted directly to RRA."
            hint="The total amount before withholding tax is deducted"
            placeholder="1000000"
            error={grossError}
          />

          <div>
            <div className="flex items-center gap-0.5 mb-2">
              <label className="text-sm font-semibold text-foreground">Payment Type</label>
              <HelpIcon
                tooltip={`Select the nature of the payment. Rwanda applies ${formatRate(standardRate)} to these payment types. The rate may be reduced under a DTA treaty.`}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {WHT_TYPE_META.map((type) => (
                <button
                  key={`wht-type-${type.id}`}
                  onClick={() => setPaymentType(type.id)}
                  title={type.tip}
                  className={`px-3 py-2.5 rounded-xl border text-sm font-medium text-left transition-all ${
                    paymentType === type.id
                      ? 'border-primary bg-primary/8 text-primary'
                      : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  <span className="block">{type.label}</span>
                  <span className="text-xs font-mono opacity-70">
                    {formatRate(rateSet.wht.byType[type.id])}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {treatyRate !== null && (
            <label className="flex items-center gap-3 cursor-pointer">
              <div
                onClick={() => setHasTreaty(!hasTreaty)}
                className={`w-11 h-6 rounded-full transition-colors duration-200 relative ${hasTreaty ? 'bg-primary' : 'bg-muted-foreground/30'}`}
              >
                <div
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${hasTreaty ? 'translate-x-5' : 'translate-x-0.5'}`}
                />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-0.5">
                  <span className="text-sm font-medium text-foreground">DTA Treaty applies</span>
                  <HelpIcon
                    tooltip={`A Double Taxation Agreement between Rwanda and the recipient's country may reduce the WHT rate to ${formatRate(treatyRate)}. Verify the applicable treaty before applying this reduction.`}
                    position="right"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Reduces rate to {formatRate(treatyRate)} (treaty-dependent)
                </p>
              </div>
            </label>
          )}

          {hasTreaty && treatyRate !== null && (
            <ValidationMessage
              message={`DTA rate applied (${formatRate(treatyRate)}). Verify the specific treaty between Rwanda and the recipient's country before filing.`}
              type="warning"
            />
          )}

          <AssumptionsCallout items={WHT_ASSUMPTIONS} />
        </div>

        <div className="result-card flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-foreground">WHT Result</h3>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-primary/10 text-primary">
              {formatRate(result.rate)} rate
            </span>
          </div>

          {grossError && <ValidationMessage message={grossError} type="error" />}

          <div className="flex flex-col gap-3">
            {[
              { label: 'Gross Payment', value: `RWF ${fmt(result.gross)}` },
              { label: `WHT (${formatRate(result.rate)})`, value: `RWF ${fmt(result.wht)}` },
              { label: 'Net Payment to Recipient', value: `RWF ${fmt(result.net)}` },
            ].map((item, i) => (
              <div
                key={`wht-r-${i}`}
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
            <p className="text-xs text-muted-foreground mb-1">WHT to Remit to RRA</p>
            <p className="font-display font-extrabold text-4xl text-primary tabular-nums">
              RWF {fmt(result.wht)}
            </p>
            {result.treatyApplied && (
              <p className="text-xs text-success mt-1">
                DTA treaty rate applied ({formatRate(result.rate)})
              </p>
            )}
          </div>

          <div className="bg-muted/50 rounded-xl p-3">
            <p className="text-xs text-muted-foreground">
              {dueDay !== null &&
                `WHT must be remitted to RRA by the ${dueDay}th of the following month. `}
              Non-resident WHT may be reduced under an applicable DTA.
            </p>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-card border border-border rounded-2xl p-6">
        <RateCompareChart
          effectiveRate={result.rate}
          statutoryRate={standardRate}
          label="WHT Rate"
        />
        <PeriodChart data={periodData} label="WHT (RWF)" color="#3B7DB8" />
        <BreakdownChart items={breakdownItems} title="Payment Breakdown" unit="RWF " />
      </div>
    </div>
  );
}
