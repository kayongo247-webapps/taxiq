'use client';
import React from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ResponsiveContainer,
} from 'recharts';

export interface QuizEngagementPoint {
  week: string;
  attempts: number;
  passRate: number;
}
export interface RetentionCohort {
  cohort: string;
  d1: number;
  d7: number;
  d30: number;
}

/**
 * Quiz engagement + real cohort retention. Real data from GET
 * /api/admin/insights (lib/admin/insights.ts::getQuizEngagement/getRetentionCohorts).
 * Retention is a genuine dN-after-signup calculation, not a fabricated curve —
 * with a handful of same-day demo accounts it will mostly read low/flat,
 * which is the honest answer for this dataset.
 */
export default function InsightsEngagement({
  quizEngagement,
  retention,
}: {
  quizEngagement: QuizEngagementPoint[];
  retention: RetentionCohort[];
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-card border border-border rounded-2xl p-5">
        <h3 className="font-display font-semibold text-sm text-foreground mb-1">Quiz Engagement</h3>
        <p className="text-xs text-muted-foreground mb-4">Attempts and pass rate, last 8 weeks</p>
        {quizEngagement.length === 0 ? (
          <p className="text-sm text-muted-foreground py-10 text-center">
            No quiz attempts recorded yet.
          </p>
        ) : (
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <AreaChart data={quizEngagement} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="quizAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 100]}
                />
                <RTooltip />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="attempts"
                  name="Attempts"
                  stroke="#34d399"
                  strokeWidth={2}
                  fill="url(#quizAreaGrad)"
                  dot={false}
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="passRate"
                  name="Pass Rate"
                  stroke="#f472b6"
                  strokeWidth={2}
                  fill="none"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-card border border-border rounded-2xl p-5">
        <h3 className="font-display font-semibold text-sm text-foreground mb-1">User Retention</h3>
        <p className="text-xs text-muted-foreground mb-4">
          % of each signup cohort still active at day 1 / 7 / 30
        </p>
        {retention.length === 0 ? (
          <p className="text-sm text-muted-foreground py-10 text-center">
            Not enough signup history yet to compute cohorts.
          </p>
        ) : (
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart
                data={retention}
                margin={{ top: 4, right: 4, bottom: 0, left: -20 }}
                barCategoryGap="30%"
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="cohort"
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 100]}
                />
                <RTooltip />
                <Bar dataKey="d1" name="Day 1" fill="#818cf8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="d7" name="Day 7" fill="#a78bfa" radius={[4, 4, 0, 0]} />
                <Bar dataKey="d30" name="Day 30" fill="#f472b6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
