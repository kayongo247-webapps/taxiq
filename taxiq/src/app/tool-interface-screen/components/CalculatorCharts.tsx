'use client';
import React, { useRef, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

// ─── Color palette ────────────────────────────────────────────────────────────
const LIME = '#3B7DB8';
const LIME_DIM = '#4d7c0f';
const MUTED = '#6b7280';
const DANGER = '#ef4444';
const WARNING = '#f59e0b';
const SUCCESS = '#22c55e';
const CHART_BG = 'transparent';

// ─── Tooltip ──────────────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label, unit = '' }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-xl px-4 py-3 shadow-xl text-sm">
      {label && <p className="font-semibold text-foreground mb-1">{label}</p>}
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }} className="font-mono">
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(2) : p.value}
          {unit}
        </p>
      ))}
    </div>
  );
};

// ─── Effective vs Statutory Rate Chart ────────────────────────────────────────
interface RateCompareChartProps {
  effectiveRate: number;
  statutoryRate: number;
  label?: string;
}
export function RateCompareChart({
  effectiveRate,
  statutoryRate,
  label = 'Rate',
}: RateCompareChartProps) {
  const data = [
    { name: 'Statutory Rate', value: parseFloat((statutoryRate * 100).toFixed(2)), fill: MUTED },
    { name: 'Effective Rate', value: parseFloat((effectiveRate * 100).toFixed(2)), fill: LIME },
  ];
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
        Effective vs Statutory {label}
      </p>
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 24, top: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#222" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, Math.max(statutoryRate * 100 * 1.2, 5)]}
            tickFormatter={(v) => `${v}%`}
            tick={{ fill: MUTED, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tick={{ fill: MUTED, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={<CustomTooltip unit="%" />}
            cursor={{ fill: 'rgba(255,255,255,0.04)' }}
          />
          <Bar
            dataKey="value"
            radius={[0, 6, 6, 0]}
            label={{
              position: 'right',
              formatter: (v: number) => `${v.toFixed(1)}%`,
              fill: LIME,
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── Period-over-Period Chart ──────────────────────────────────────────────────
interface PeriodDataPoint {
  period: string;
  value: number;
  label?: string;
}
interface PeriodChartProps {
  data: PeriodDataPoint[];
  label?: string;
  color?: string;
  unit?: string;
}
export function PeriodChart({ data, label = 'Amount', color = LIME, unit = '' }: PeriodChartProps) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
        Period-over-Period: {label}
      </p>
      <ResponsiveContainer width="100%" height={160}>
        <LineChart data={data} margin={{ left: 0, right: 16, top: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#222" />
          <XAxis
            dataKey="period"
            tick={{ fill: MUTED, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: MUTED, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => (unit ? `${v}${unit}` : v.toLocaleString())}
          />
          <Tooltip
            content={<CustomTooltip unit={unit} />}
            cursor={{ stroke: LIME, strokeWidth: 1, strokeDasharray: '4 4' }}
          />
          <Line
            type="monotone"
            dataKey="value"
            name={label}
            stroke={color}
            strokeWidth={2.5}
            dot={{ fill: color, r: 4 }}
            activeDot={{ r: 6, fill: color }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── Breakdown Bar Chart ───────────────────────────────────────────────────────
interface BreakdownItem {
  name: string;
  value: number;
  color?: string;
}
interface BreakdownChartProps {
  items: BreakdownItem[];
  title?: string;
  unit?: string;
}
export function BreakdownChart({ items, title = 'Breakdown', unit = '' }: BreakdownChartProps) {
  const total = items.reduce((s, i) => s + i.value, 0);
  const data = items.map((item) => ({
    ...item,
    pct: total > 0 ? ((item.value / total) * 100).toFixed(1) : '0',
  }));
  const COLORS = [LIME, WARNING, DANGER, SUCCESS, MUTED, LIME_DIM];
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
        {title}
      </p>
      <div className="flex gap-4 items-center">
        <ResponsiveContainer width={120} height={120}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={32}
              outerRadius={52}
              dataKey="value"
              paddingAngle={2}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={items[i]?.color ?? COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(v: number) => [`${unit}${v.toLocaleString()}`, '']}
              contentStyle={{
                background: '#111',
                border: '1px solid #222',
                borderRadius: 8,
                fontSize: 12,
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          {data.map((item, i) => (
            <div key={i} className="flex items-center gap-2 text-xs">
              <span
                className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                style={{ background: items[i]?.color ?? COLORS[i % COLORS.length] }}
              />
              <span className="text-muted-foreground truncate flex-1">{item.name}</span>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {item.pct}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Assumptions Callout ──────────────────────────────────────────────────────
interface AssumptionsCalloutProps {
  items: string[];
  title?: string;
}
export function AssumptionsCallout({
  items,
  title = 'Assumptions & Notes',
}: AssumptionsCalloutProps) {
  return (
    <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <svg
          className="w-4 h-4 text-primary flex-shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <p className="text-xs font-semibold text-primary uppercase tracking-wider">{title}</p>
      </div>
      <ul className="flex flex-col gap-1">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <span className="text-primary mt-0.5 flex-shrink-0">•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── PDF Export Button ────────────────────────────────────────────────────────
interface PdfExportButtonProps {
  targetId: string;
  filename?: string;
  title?: string;
}
export const PdfExportButton = React.forwardRef<HTMLButtonElement, PdfExportButtonProps>(
  function PdfExportButton(
    { targetId, filename = 'calculator-output', title = 'Export PDF' },
    ref
  ) {
    const [loading, setLoading] = React.useState(false);

    const handleExport = async () => {
      setLoading(true);
      try {
        const [jsPDFModule, html2canvasModule] = await Promise.all([
          import('jspdf'),
          import('html2canvas'),
        ]);
        const jsPDF = jsPDFModule.default;
        const html2canvas = html2canvasModule.default;
        const element = document.getElementById(targetId);
        if (!element) {
          setLoading(false);
          return;
        }

        const canvas = await html2canvas(element, {
          backgroundColor: '#0a0a0a',
          scale: 2,
          useCORS: true,
          logging: false,
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();
        const imgW = pageW - 20;
        const imgH = (canvas.height * imgW) / canvas.width;

        const y = 10;
        if (imgH <= pageH - 20) {
          pdf.addImage(imgData, 'PNG', 10, y, imgW, imgH);
        } else {
          // Multi-page
          let remaining = imgH;
          let srcY = 0;
          while (remaining > 0) {
            const sliceH = Math.min(pageH - 20, remaining);
            const sliceCanvas = document.createElement('canvas');
            sliceCanvas.width = canvas.width;
            sliceCanvas.height = (sliceH / imgH) * canvas.height;
            const ctx = sliceCanvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(
                canvas,
                0,
                srcY * (canvas.height / imgH),
                canvas.width,
                sliceCanvas.height,
                0,
                0,
                canvas.width,
                sliceCanvas.height
              );
            }
            if (srcY > 0) pdf.addPage();
            pdf.addImage(sliceCanvas.toDataURL('image/png'), 'PNG', 10, 10, imgW, sliceH);
            srcY += sliceH;
            remaining -= sliceH;
          }
        }

        pdf.save(`${filename}-${new Date().toISOString().slice(0, 10)}.pdf`);
      } catch (e) {
        console.error('PDF export failed', e);
      }
      setLoading(false);
    };

    return (
      <button
        ref={ref}
        onClick={handleExport}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/10 border border-primary/30 text-primary text-sm font-semibold hover:bg-accent/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? (
          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
        ) : (
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        )}
        {loading ? 'Generating…' : title}
      </button>
    );
  }
);
