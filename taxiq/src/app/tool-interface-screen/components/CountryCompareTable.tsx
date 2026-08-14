'use client';
import React, { useRef, useCallback, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { AssumptionsCallout, PdfExportButton } from './CalculatorCharts';
import {
  HelpIcon,
  KeyboardShortcutHint,
  useCalcKeyboardShortcuts,
  ValidationMessage,
} from './FormEnhancements';
import { RatesStamp } from './RatesStamp';
import { getComparisonSets, rateStamp, formatRate } from '@/lib/rates';
import type { CountryCode, RateSet } from '@/lib/rates';

/** Presentation only — flags and highlight. Every rate comes from the rate sets. */
const DISPLAY: Record<CountryCode, { flag: string; highlight: boolean }> = {
  RW: { flag: '🇷🇼', highlight: true },
  KE: { flag: '🇰🇪', highlight: false },
  UG: { flag: '🇺🇬', highlight: false },
  TZ: { flag: '🇹🇿', highlight: false },
};

const ROW_TOOLTIPS: Record<string, string> = {
  'Corporate Income Tax':
    'Standard CIT rate on company profits. Rwanda applies 28% under Law No. 051/2023.',
  'VAT Standard Rate':
    'Value Added Tax on goods and services. Zero-rating applies to exports in all four countries.',
  'PAYE Top Rate': 'The highest marginal rate in the personal income tax schedule.',
  'PAYE Bands':
    'The progressive marginal rates applied to employment income. More bands generally mean a more graduated structure.',
  'WHT — Dividends':
    'Withholding tax on dividend payments to shareholders. A DTA may reduce these rates for cross-border payments.',
  'WHT — Services':
    'Withholding tax on payments for professional or technical services. Rates vary by residency status and applicable DTA — the base rate is shown.',
  'WHT — Interest': 'Withholding tax on interest payments.',
};

export default function CountryCompareTable() {
  const exportRef = useRef<HTMLButtonElement>(null);
  const sets = useMemo(() => getComparisonSets(), []);
  const rwanda = sets.find((s) => s.country === 'RW')!;
  const unverified = sets.filter((s) => s.comparisonOnly);

  const rows: { label: string; value: (s: RateSet) => string }[] = [
    { label: 'Corporate Income Tax', value: (s) => formatRate(s.cit.standard) },
    { label: 'VAT Standard Rate', value: (s) => formatRate(s.vat.standard) },
    { label: 'PAYE Top Rate', value: (s) => formatRate(s.paye.topRate) },
    // Compact form so Rwanda's row reads in the same idiom as the others.
    { label: 'PAYE Bands', value: (s) => s.paye.bandsShort },
    { label: 'WHT — Dividends', value: (s) => formatRate(s.wht.byType.dividends) },
    { label: 'WHT — Services', value: (s) => formatRate(s.wht.byType.services) },
    { label: 'WHT — Interest', value: (s) => formatRate(s.wht.byType.interest) },
  ];

  const chartData = sets.map((s) => ({
    name: `${DISPLAY[s.country].flag} ${s.countryName}`,
    CIT: Math.round(s.cit.standard * 100),
    VAT: Math.round(s.vat.standard * 100),
    'PAYE Top': Math.round((s.paye.topRate ?? 0) * 100),
    'WHT Div': Math.round(s.wht.byType.dividends * 100),
  }));

  const COMPARE_ASSUMPTIONS = useMemo(
    () => [
      `Rwanda figures are verified: ${rateStamp(rwanda)}. Rwanda CIT is 28% standard under Law No. 051/2023.`,
      `Rwanda PAYE bands: ${rwanda.paye.bandsSummary} per month.`,
      `Kenya, Uganda and Tanzania rates are UNVERIFIED headline figures carried over from the previous build (${unverified.map((s) => s.code).join(', ')}). They are shown for orientation only.`,
      'Band thresholds for Kenya, Uganda and Tanzania are not modelled, so those jurisdictions cannot be used to compute a liability — only Rwanda can.',
      'WHT on services varies by residency status and applicable DTA. The base rate is shown; ranges are not modelled.',
      'DTA (Double Taxation Agreement) rates may reduce WHT for cross-border payments.',
      'Always verify current rates with the relevant tax authority before making tax decisions.',
    ],
    [rwanda, unverified]
  );

  const handleReset = useCallback(() => {
    // No state to reset in this calculator.
  }, []);

  useCalcKeyboardShortcuts({
    onReset: handleReset,
    onExport: () => exportRef.current?.click(),
  });

  return (
    <div id="compare-calc-export" className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display font-semibold text-lg text-foreground mb-1">
            Country Tax Rate Comparison
          </h2>
          <p className="text-sm text-muted-foreground">
            East Africa — Rwanda · Kenya · Uganda · Tanzania
          </p>
          <div className="mt-2">
            <RatesStamp rateSet={rwanda} groups={['paye', 'vat', 'cit']} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <KeyboardShortcutHint
            shortcuts={[
              { key: '⌘ P', description: 'Export comparison as PDF' },
              { key: '⌘ ?', description: 'Toggle this panel' },
            ]}
          />
          <PdfExportButton
            ref={exportRef}
            targetId="compare-calc-export"
            filename="country-compare"
            title="Export PDF"
          />
        </div>
      </div>

      <ValidationMessage
        message={`Only Rwanda's figures are verified. ${unverified.map((s) => s.countryName).join(', ')} are unconfirmed headline rates shown for orientation — confirm with each authority before relying on them.`}
        type="warning"
      />

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/50 border-b border-border">
              <th className="text-left px-5 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <span className="flex items-center gap-0.5">
                  Tax Type
                  <HelpIcon
                    tooltip="Hover over any row label for a detailed explanation of that tax type and how rates compare across countries."
                    position="right"
                  />
                </span>
              </th>
              {sets.map((s) => (
                <th
                  key={`compare-h-${s.country}`}
                  className={`text-center px-5 py-4 text-sm font-bold ${DISPLAY[s.country].highlight ? 'text-primary' : 'text-foreground'}`}
                >
                  {DISPLAY[s.country].flag} {s.countryName}
                  <span
                    className={`block text-xs font-normal ${DISPLAY[s.country].highlight ? 'text-primary/70' : 'text-muted-foreground'}`}
                  >
                    {s.country === 'RW' ? 'Law 051/2023' : 'unverified'}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr
                key={`compare-row-${row.label}`}
                className={`border-b border-border hover:bg-muted/20 transition-colors ${ri % 2 === 0 ? '' : 'bg-muted/10'}`}
              >
                <td className="px-5 py-4 font-medium text-foreground">
                  <span className="flex items-center gap-0.5">
                    {row.label}
                    {ROW_TOOLTIPS[row.label] && (
                      <HelpIcon tooltip={ROW_TOOLTIPS[row.label]} position="right" />
                    )}
                  </span>
                </td>
                {sets.map((s) => (
                  <td
                    key={`compare-cell-${s.country}-${row.label}`}
                    className={`text-center px-5 py-4 font-mono font-semibold tabular-nums ${
                      DISPLAY[s.country].highlight ? 'text-primary bg-primary/5' : 'text-foreground'
                    }`}
                  >
                    {row.value(s)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Comparison bar chart */}
      <div className="bg-card border border-border rounded-2xl p-6">
        <div className="flex items-center gap-0.5 mb-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Rate Comparison Chart (%)
          </p>
          <HelpIcon
            tooltip="Visual comparison of key tax rates across all four East African countries. Rwanda is highlighted in lime green."
            position="right"
          />
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} margin={{ left: 0, right: 16, top: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#222" />
            <XAxis
              dataKey="name"
              tick={{ fill: '#6b7280', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#6b7280', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              formatter={(v: number, name: string) => [`${v}%`, name]}
              contentStyle={{
                background: '#111',
                border: '1px solid #222',
                borderRadius: 8,
                fontSize: 12,
              }}
              cursor={{ fill: 'rgba(255,255,255,0.04)' }}
            />
            <Legend wrapperStyle={{ fontSize: 12, color: '#6b7280' }} />
            <Bar dataKey="CIT" fill="#3B7DB8" radius={[4, 4, 0, 0]} />
            <Bar dataKey="VAT" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            <Bar dataKey="PAYE Top" fill="#ef4444" radius={[4, 4, 0, 0]} />
            <Bar dataKey="WHT Div" fill="#22c55e" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <AssumptionsCallout items={COMPARE_ASSUMPTIONS} title="Data Sources & Assumptions" />

      <div className="bg-muted/50 rounded-xl p-4">
        <p className="text-xs text-muted-foreground">
          Rwanda highlighted as primary jurisdiction. Verify with official tax authorities before
          acting. DTA rates may apply for cross-border payments.
        </p>
      </div>
    </div>
  );
}
