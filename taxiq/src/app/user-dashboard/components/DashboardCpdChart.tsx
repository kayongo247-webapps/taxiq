'use client';
import React from 'react';
import Link from 'next/link';
import type { CpdSummary } from '@/lib/data/dashboard';
import { EmptyState } from '@/components/states/DataStates';
import { RadialBarChart, RadialBar, ResponsiveContainer } from '@/components/charts/lazyRecharts';

/**
 * CPD progress.
 *
 * The radial pair (`cpd.chartData`) is built in lib/data/dashboard.ts so the
 * shape recharts consumes is unchanged from the mock version.
 */
export default function DashboardCpdChart({ cpd }: { cpd: CpdSummary | null }) {
  if (!cpd) {
    return (
      <div className="bg-card border border-border rounded-2xl p-6">
        <h3 className="font-display font-semibold text-base text-foreground mb-1">CPD Progress</h3>
        <EmptyState
          title="No CPD hours logged yet"
          body="Add your first entry to start the 2026 return. Structured and unstructured hours both count towards your annual total."
          action={{ label: 'Log CPD hours', href: '/account' }}
        />
      </div>
    );
  }

  const {
    hoursCompleted,
    hoursRequired,
    structuredHours,
    structuredMin,
    unstructuredHours,
    isAtRisk,
  } = cpd;
  const pct = hoursRequired > 0 ? Math.round((hoursCompleted / hoursRequired) * 100) : 0;

  return (
    <div
      className={`bg-card border rounded-2xl p-6 ${isAtRisk ? 'border-danger/40' : 'border-border'}`}
    >
      <div className="flex items-center justify-between mb-1">
        <h3 className="font-display font-semibold text-base text-foreground">CPD Progress</h3>
        {isAtRisk && (
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-danger/10 text-danger">
            At Risk
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        Annual requirement: {hoursRequired} hrs (min {structuredMin} structured)
      </p>
      <div className="relative h-40">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="60%"
            outerRadius="100%"
            data={cpd.chartData}
            startAngle={90}
            endAngle={-270}
          >
            <RadialBar dataKey="value" cornerRadius={8} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p
            className={`font-display font-extrabold text-3xl tabular-nums ${isAtRisk ? 'text-danger' : 'text-primary'}`}
          >
            {pct}%
          </p>
          <p className="text-xs text-muted-foreground">
            {hoursCompleted}/{hoursRequired}h
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Structured</span>
          <span
            className={`font-semibold ${structuredHours < structuredMin ? 'text-danger' : 'text-success'}`}
          >
            {structuredHours}/{structuredMin}h
          </span>
        </div>
        <div className="w-full bg-muted rounded-full h-1.5">
          <div
            className="progress-bar-fill h-1.5 rounded-full"
            style={{
              width: `${structuredMin > 0 ? Math.min(100, (structuredHours / structuredMin) * 100) : 0}%`,
            }}
          />
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Unstructured</span>
          <span className="font-semibold text-foreground">{unstructuredHours}h</span>
        </div>
      </div>
      <Link href="/account" className="btn-primary w-full mt-4 text-sm py-2.5 block text-center">
        Log CPD Hours
      </Link>
    </div>
  );
}
