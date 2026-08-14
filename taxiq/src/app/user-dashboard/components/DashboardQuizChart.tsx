'use client';
import React from 'react';
import type { QuizPoint } from '@/lib/data/dashboard';
import { EmptyState } from '@/components/states/DataStates';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  RechartsTooltip,
  ResponsiveContainer,
  ReferenceLine,
} from '@/components/charts/lazyRecharts';

/**
 * Quiz score trend.
 *
 * Data arrives already in the { session, score, questions, paper } shape from
 * lib/data/dashboard.ts — the chart is unchanged.
 *
 * The recharts `Tooltip` is imported as RechartsTooltip: the file previously
 * had BOTH a named import of Tooltip from FormEnhancements and a local
 * `const Tooltip = dynamic(...)`, which was a real TypeScript error
 * (TS2440, "Import declaration conflicts with local declaration"). The unused
 * FormEnhancements import is gone and the collision with it.
 */
interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: QuizPoint }>;
  label?: string;
  benchmark: number;
}

function CustomTooltip({ active, payload, label, benchmark }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-card border border-border rounded-xl shadow-xl px-4 py-3 text-sm">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      <p className="text-primary font-mono font-bold">{d.score}% score</p>
      <p className="text-muted-foreground text-xs">
        {d.questions} questions · {d.paper}
      </p>
      <p
        className={`text-xs font-semibold mt-1 ${d.score >= benchmark ? 'text-success' : 'text-danger'}`}
      >
        {d.score >= benchmark ? 'Above pass rate' : 'Below pass rate'}
      </p>
    </div>
  );
}

export default function DashboardQuizChart({
  sessions,
  passRateBenchmark,
}: {
  sessions: QuizPoint[];
  passRateBenchmark: number;
}) {
  if (sessions.length === 0) {
    return (
      <div className="bg-card border border-border rounded-2xl p-6">
        <h3 className="font-display font-semibold text-base text-foreground">Quiz Score Trend</h3>
        <EmptyState
          title="No quiz sessions yet"
          body="Answer your first set of questions and your scores will appear here, plotted against the ICPAR pass rate."
          action={{ label: 'Open Quiz Zone', href: '/learning-exam-prep-hub' }}
        />
      </div>
    );
  }

  const latest = sessions[sessions.length - 1].score;
  const trend = latest - sessions[0].score;

  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <div className="flex items-start justify-between mb-1">
        <div>
          <h3 className="font-display font-semibold text-base text-foreground">Quiz Score Trend</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Last {sessions.length} session{sessions.length === 1 ? '' : 's'} · vs ICPAR pass rate
            benchmark
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="font-display font-bold text-2xl text-primary tabular-nums">{latest}%</p>
            {sessions.length > 1 && (
              <p className={`text-xs font-semibold ${trend >= 0 ? 'text-success' : 'text-danger'}`}>
                {trend >= 0 ? '+' : ''}
                {trend}% from first session
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 mb-4 mt-2">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-primary" />
          <span className="text-xs text-muted-foreground">Your score</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-0.5 bg-warning border-dashed border-t-2 border-warning" />
          <span className="text-xs text-muted-foreground">
            ICPAR pass rate ({passRateBenchmark}%)
          </span>
        </div>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={sessions} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="quizGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.2} />
                <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="session"
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[40, 100]}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              axisLine={false}
              tickLine={false}
            />
            <RechartsTooltip content={<CustomTooltip benchmark={passRateBenchmark} />} />
            <ReferenceLine
              y={passRateBenchmark}
              stroke="var(--warning)"
              strokeDasharray="4 4"
              strokeWidth={1.5}
            />
            <Area
              type="monotone"
              dataKey="score"
              stroke="var(--primary)"
              strokeWidth={2.5}
              fill="url(#quizGradient)"
              dot={{ fill: 'var(--primary)', r: 4, strokeWidth: 0 }}
              activeDot={{ r: 6, fill: 'var(--primary)' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
