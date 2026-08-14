'use client';
import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { ShieldCheckIcon, CalendarDaysIcon } from '@heroicons/react/24/outline';
import { Skeleton, ErrorState } from '@/components/states/DataStates';
import InsightsKpis, { type AdminKpis } from './InsightsKpis';
import type { ToolTrendPoint, CalcAdoptionPoint } from './InsightsCharts';
import type { QuizEngagementPoint, RetentionCohort } from './InsightsEngagement';
import InsightsTopTools, { type TopToolRow } from './InsightsTopTools';

/*
 * PERFORMANCE (Phase 9f): the two chart components pull in recharts (~130 KB).
 * Lazy-loading them with next/dynamic(ssr:false) keeps recharts OUT of this
 * route's initial JS — the KPI row and top-tools table paint immediately, and
 * recharts is fetched in its own chunk only once the charts mount. A skeleton
 * holds the space so nothing jumps.
 */
const chartFallback = <Skeleton className="h-64 rounded-2xl" />;
const InsightsCharts = dynamic(() => import('./InsightsCharts'), {
  ssr: false,
  loading: () => chartFallback,
});
const InsightsEngagement = dynamic(() => import('./InsightsEngagement'), {
  ssr: false,
  loading: () => chartFallback,
});

const PERIODS = [
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: 'all', label: 'All time' },
] as const;
type PeriodId = (typeof PERIODS)[number]['id'];

interface InsightsPayload {
  kpis: AdminKpis;
  toolTrend: ToolTrendPoint[];
  calcAdoption: CalcAdoptionPoint[];
  quizEngagement: QuizEngagementPoint[];
  retention: RetentionCohort[];
  topTools: TopToolRow[];
}

/**
 * Admin Insights — READ-ONLY (rule g). Every number on this page comes from
 * GET /api/admin/insights, gated by requireAdmin() (is_admin OR
 * is_super_admin — the weaker of the two tiers, since nothing here mutates).
 */
export default function AdminInsightsClient() {
  const [period, setPeriod] = useState<PeriodId>('30d');
  const [data, setData] = useState<InsightsPayload | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback((p: PeriodId) => {
    setError(false);
    setData(null);
    fetch(`/api/admin/insights?period=${p}`, { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: InsightsPayload) => setData(d))
      .catch(() => setError(true));
  }, []);
  useEffect(() => load(period), [period, load]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#f472b6]/10 flex items-center justify-center shrink-0">
            <ShieldCheckIcon className="w-5 h-5 text-foreground" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-foreground">Admin Insights</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Platform analytics — tool usage, quiz engagement, calculator adoption & retention
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-card border border-border rounded-xl p-1 shrink-0">
          <CalendarDaysIcon className="w-4 h-4 text-muted-foreground ml-2" />
          {PERIODS.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                period === p.id
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-card border border-border rounded-2xl">
          <ErrorState onRetry={() => load(period)} />
        </div>
      )}

      {!error && !data && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      )}

      {!error && data && (
        <>
          <InsightsKpis kpis={data.kpis} />
          <InsightsCharts toolTrend={data.toolTrend} calcAdoption={data.calcAdoption} />
          <InsightsEngagement quizEngagement={data.quizEngagement} retention={data.retention} />
          <InsightsTopTools
            topTools={data.topTools}
            periodLabel={PERIODS.find((p) => p.id === period)!.label}
          />
        </>
      )}
    </div>
  );
}
