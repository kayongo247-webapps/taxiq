import React from 'react';
import { CheckCircleIcon, PlayCircleIcon, MinusCircleIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import type { PaperProgressItem } from '@/lib/data/dashboard';
import { EmptyState } from '@/components/states/DataStates';

const STATUS_CONFIG: Record<
  PaperProgressItem['status'],
  { icon: React.ReactNode; color: string; bg: string; label: string }
> = {
  passed: {
    icon: <CheckCircleIcon className="w-4 h-4" />,
    color: 'text-success',
    bg: 'bg-success/10',
    label: 'Passed',
  },
  'in-progress': {
    icon: <PlayCircleIcon className="w-4 h-4" />,
    color: 'text-warning',
    bg: 'bg-warning/10',
    label: 'In Progress',
  },
  'not-started': {
    icon: <MinusCircleIcon className="w-4 h-4" />,
    color: 'text-muted-foreground',
    bg: 'bg-muted',
    label: 'Not Started',
  },
};

export default function DashboardPaperProgress({ papers }: { papers: PaperProgressItem[] }) {
  const passedCount = papers.filter((p) => p.status === 'passed').length;
  const totalPapers = papers.length;
  const pct = totalPapers > 0 ? Math.round((passedCount / totalPapers) * 100) : 0;
  // Level label comes from the data now, not a hardcoded "Foundation".
  const levels = Array.from(new Set(papers.map((p) => p.level)));
  const levelLabel = levels.length === 1 ? `${levels[0]} level` : 'All levels';

  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-display font-semibold text-base text-foreground">
            CPA Paper Progress
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {totalPapers === 0
              ? 'No papers registered'
              : `${levelLabel} · ${passedCount}/${totalPapers} papers passed`}
          </p>
        </div>
        <Link
          href="/learning-exam-prep-hub"
          className="text-xs text-primary font-semibold hover:text-accent transition-colors"
        >
          Full Mapper →
        </Link>
      </div>

      {totalPapers === 0 ? (
        <EmptyState
          title="No papers registered yet"
          body="Add the CPA or CAT papers you are sitting and your progress towards each will be tracked here."
          action={{ label: 'Open the paper mapper', href: '/learning-exam-prep-hub' }}
        />
      ) : (
        <>
          <div className="mb-4">
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>Overall progress</span>
              <span className="font-semibold text-foreground">{pct}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div className="progress-bar-fill h-2 rounded-full" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {papers.map((paper) => {
              const cfg = STATUS_CONFIG[paper.status];
              return (
                <div
                  key={`${paper.paperCode}-${paper.paperName}`}
                  className="flex items-center gap-3 py-2 border-b border-border last:border-0"
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${cfg.bg}`}
                  >
                    <span className={cfg.color}>{cfg.icon}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">
                        {paper.paperCode}
                      </span>
                      <span className="text-sm font-medium text-foreground truncate">
                        {paper.paperName}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {paper.scorePct !== null && (
                      <span
                        className={`font-mono text-sm font-bold tabular-nums ${paper.scorePct >= 50 ? 'text-success' : 'text-danger'}`}
                      >
                        {paper.scorePct}%
                      </span>
                    )}
                    <span className={`text-xs font-medium ${cfg.color}`}>{cfg.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
