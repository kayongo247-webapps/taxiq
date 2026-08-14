import React from 'react';
import {
  UsersIcon,
  WrenchScrewdriverIcon,
  QuestionMarkCircleIcon,
  CalculatorIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
} from '@heroicons/react/24/outline';

export interface AdminKpis {
  activeUsers: number;
  activeUsersDeltaPct: number;
  toolSessions: number;
  toolSessionsDeltaPct: number;
  quizAttempts: number;
  quizAttemptsDeltaPct: number;
  calculatorRuns: number;
  calculatorRunsDeltaPct: number;
  retentionPct: number;
  retentionDeltaPct: number;
}

/** Real KPI cards. All five numbers come from GET /api/admin/insights — see lib/admin/insights.ts. */
export default function InsightsKpis({ kpis }: { kpis: AdminKpis }) {
  const cards = [
    {
      label: 'Active Users',
      value: kpis.activeUsers.toLocaleString(),
      delta: kpis.activeUsersDeltaPct,
      icon: <UsersIcon className="w-5 h-5" />,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      label: 'Tool Sessions',
      value: kpis.toolSessions.toLocaleString(),
      delta: kpis.toolSessionsDeltaPct,
      icon: <WrenchScrewdriverIcon className="w-5 h-5" />,
      color: 'text-muted-foreground',
      bg: 'bg-[#a78bfa]/10',
    },
    {
      label: 'Quiz Attempts',
      value: kpis.quizAttempts.toLocaleString(),
      delta: kpis.quizAttemptsDeltaPct,
      icon: <QuestionMarkCircleIcon className="w-5 h-5" />,
      color: 'text-success',
      bg: 'bg-[#34d399]/10',
    },
    {
      label: 'Calculator Runs',
      value: kpis.calculatorRuns.toLocaleString(),
      delta: kpis.calculatorRunsDeltaPct,
      icon: <CalculatorIcon className="w-5 h-5" />,
      color: 'text-foreground',
      bg: 'bg-[#fb923c]/10',
    },
    {
      label: 'Retention',
      value: `${kpis.retentionPct}%`,
      delta: kpis.retentionDeltaPct,
      icon: <ArrowTrendingUpIcon className="w-5 h-5" />,
      color: 'text-foreground',
      bg: 'bg-[#f472b6]/10',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards.map((k) => {
        const up = k.delta >= 0;
        return (
          <div key={k.label} className="bg-card border border-border rounded-2xl p-4">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${k.bg} ${k.color}`}
            >
              {k.icon}
            </div>
            <p className="font-mono tabular-nums font-bold text-2xl text-foreground">{k.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{k.label}</p>
            <div
              className={`flex items-center gap-1 mt-2 text-xs font-semibold ${up ? 'text-success' : 'text-danger'}`}
            >
              {up ? (
                <ArrowTrendingUpIcon className="w-3.5 h-3.5" />
              ) : (
                <ArrowTrendingDownIcon className="w-3.5 h-3.5" />
              )}
              {up ? '+' : ''}
              {k.delta}% vs prior period
            </div>
          </div>
        );
      })}
    </div>
  );
}
