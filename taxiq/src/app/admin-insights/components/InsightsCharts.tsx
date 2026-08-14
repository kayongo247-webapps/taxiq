'use client';
import React from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ResponsiveContainer,
} from 'recharts';

export interface ToolTrendPoint {
  month: string;
  sessions: number;
  uniqueUsers: number;
}
export interface CalcAdoptionPoint {
  name: string;
  runs: number;
}

/**
 * Tool session trend + calculator adoption. Real data from GET
 * /api/admin/insights (lib/admin/insights.ts::getToolTrend/getCalcAdoption).
 * With a small demo dataset these charts render honestly sparse — see the
 * honesty note at the top of lib/admin/insights.ts.
 */
export default function InsightsCharts({
  toolTrend,
  calcAdoption,
}: {
  toolTrend: ToolTrendPoint[];
  calcAdoption: CalcAdoptionPoint[];
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-card border border-border rounded-2xl p-5">
        <h3 className="font-display font-semibold text-sm text-foreground mb-1">
          Tool Session Trend
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          Sessions and unique users, last 6 months
        </p>
        {toolTrend.length === 0 ? (
          <p className="text-sm text-muted-foreground py-10 text-center">
            No tool usage recorded yet.
          </p>
        ) : (
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <LineChart data={toolTrend} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <RTooltip />
                <Line
                  type="monotone"
                  dataKey="sessions"
                  name="Sessions"
                  stroke="#a78bfa"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#a78bfa', strokeWidth: 0 }}
                />
                <Line
                  type="monotone"
                  dataKey="uniqueUsers"
                  name="Unique Users"
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: 'var(--primary)', strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-card border border-border rounded-2xl p-5">
        <h3 className="font-display font-semibold text-sm text-foreground mb-1">
          Calculator Adoption
        </h3>
        <p className="text-xs text-muted-foreground mb-4">Runs by tool, all time</p>
        {calcAdoption.length === 0 ? (
          <p className="text-sm text-muted-foreground py-10 text-center">
            No calculator runs recorded yet.
          </p>
        ) : (
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart
                data={calcAdoption}
                margin={{ top: 4, right: 4, bottom: 0, left: -20 }}
                layout="vertical"
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                  width={90}
                />
                <RTooltip />
                <Bar dataKey="runs" fill="#fb923c" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
