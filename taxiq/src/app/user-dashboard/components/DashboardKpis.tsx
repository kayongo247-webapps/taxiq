import React from 'react';
import {
  TrophyIcon,
  QuestionMarkCircleIcon,
  ClockIcon,
  AcademicCapIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import type { CpdSummary, DashboardData } from '@/lib/data/dashboard';

/**
 * KPI row.
 *
 * The days-to-exam countdown is computed server-side from platform_config
 * (ICPAR_DEC_EXAM_DATE) rather than by a client interval over a hardcoded
 * constant, so changing the exam date is a config edit, not a deploy. The
 * previous setInterval is gone — a figure in whole days does not need to tick
 * every 60 seconds.
 *
 * Every figure has an honest zero state: a new account shows "—" and a next
 * step, not a confident "0%".
 */
export default function DashboardKpis({
  kpis,
  cpd,
}: {
  kpis: DashboardData['kpis'];
  cpd: CpdSummary | null;
}) {
  const cards = [
    {
      id: 'kpi-exam',
      label: 'Days to Dec Exam',
      value: kpis.daysToExam === null ? '—' : String(kpis.daysToExam),
      sub: kpis.daysToExam === null ? 'No sitting scheduled' : 'ICPAR Dec 2026',
      icon: <AcademicCapIcon className="w-5 h-5" />,
      color: 'text-primary',
      bg: 'bg-primary/10',
      alert: kpis.daysToExam !== null && kpis.daysToExam < 60,
    },
    {
      id: 'kpi-quiz',
      label: 'Quiz Average',
      value: kpis.quizAverage === null ? '—' : `${kpis.quizAverage}%`,
      sub:
        kpis.quizAverage === null
          ? 'Take your first quiz to see a score'
          : 'Across your recent sessions',
      icon: <QuestionMarkCircleIcon className="w-5 h-5" />,
      color: 'text-success',
      bg: 'bg-success/10',
      alert: false,
    },
    {
      id: 'kpi-cpd',
      label: 'CPD Hours',
      value: cpd ? `${cpd.hoursCompleted}/${cpd.hoursRequired}` : '—',
      sub: cpd
        ? cpd.hoursCompleted >= cpd.hoursRequired
          ? 'Annual requirement met'
          : `${cpd.hoursRequired - cpd.hoursCompleted} hours remaining`
        : 'Nothing logged for 2026 yet',
      icon: <ClockIcon className="w-5 h-5" />,
      color: cpd?.isAtRisk ? 'text-danger' : 'text-foreground',
      bg: cpd?.isAtRisk ? 'bg-danger/10' : 'bg-muted',
      alert: Boolean(cpd?.isAtRisk),
    },
    {
      id: 'kpi-papers',
      label: 'Papers Passed',
      value: kpis.papersTotal === 0 ? '—' : `${kpis.papersPassed}/${kpis.papersTotal}`,
      sub:
        kpis.papersTotal === 0 ? 'Add the papers you are sitting' : 'Across your registered papers',
      icon: <TrophyIcon className="w-5 h-5" />,
      color: 'text-warning',
      bg: 'bg-warning/10',
      alert: false,
    },
    {
      id: 'kpi-tools',
      label: 'Tools Used',
      value: String(kpis.toolsUsed),
      sub: kpis.toolsUsed === 0 ? 'Open a tool to start tracking' : 'Recently opened',
      icon: <AcademicCapIcon className="w-5 h-5" />,
      color: 'text-foreground',
      bg: 'bg-muted',
      alert: false,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 xl:grid-cols-5 2xl:grid-cols-5 gap-4">
      <div
        className={`lg:col-span-2 bg-card border rounded-2xl p-6 flex items-center gap-5 ${cards[0].alert ? 'border-danger/40 bg-danger/5' : 'border-border'}`}
      >
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center ${cards[0].bg} shrink-0`}
        >
          <span className={cards[0].color}>{cards[0].icon}</span>
        </div>
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">
            {cards[0].label}
          </p>
          <p className={`font-display font-extrabold text-4xl tabular-nums ${cards[0].color}`}>
            {cards[0].value}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">{cards[0].sub}</p>
        </div>
        {cards[0].alert && (
          <ExclamationTriangleIcon className="w-5 h-5 text-danger ml-auto shrink-0" />
        )}
      </div>
      {cards.slice(1).map((kpi) => (
        <div
          key={kpi.id}
          className={`bg-card border rounded-2xl p-5 flex flex-col gap-3 ${kpi.alert ? 'border-danger/40 bg-danger/5' : 'border-border'}`}
        >
          <div className="flex items-center justify-between">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${kpi.bg}`}>
              <span className={kpi.color}>{kpi.icon}</span>
            </div>
            {kpi.alert && <ExclamationTriangleIcon className="w-4 h-4 text-danger" />}
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">
              {kpi.label}
            </p>
            <p className={`font-display font-bold text-2xl tabular-nums ${kpi.color}`}>
              {kpi.value}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{kpi.sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
