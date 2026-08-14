'use client';
import React, { useState, useEffect } from 'react';
import {
  LockClosedIcon,
  CheckCircleIcon,
  PlayCircleIcon,
  MinusCircleIcon,
  LightBulbIcon,
} from '@heroicons/react/24/outline';
import type { PaperWithProgress } from '@/lib/data/paperAreas';
import { Skeleton, ErrorState, EmptyState } from '@/components/states/DataStates';

const LEVEL_CONFIG: Record<string, { label: string; badge: string; bg: string }> = {
  foundation: {
    label: 'Foundation',
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    bg: 'paper-card-foundation',
  },
  intermediate: {
    label: 'Intermediate',
    badge: 'bg-success text-success dark:bg-success/40 dark:text-success',
    bg: 'paper-card-intermediate',
  },
  advanced: {
    label: 'Advanced',
    badge: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
    bg: 'paper-card-advanced',
  },
};

/**
 * Columns follow sub_level where set (splits Foundation into Level 1 / Level
 * 2, matching the original 4-column layout); falls back to the exam_levels
 * label for intermediate/advanced.
 */
function columnKey(p: PaperWithProgress): string {
  return p.subLevel ?? LEVEL_CONFIG[p.level]?.label ?? p.level;
}

/**
 * Real data, from GET /api/paper-areas — no mock CPA_PAPERS array, no local
 * status state a click can fabricate.
 *
 * BEHAVIOUR CHANGE FROM THE PREVIOUS BUILD: clicking a paper used to CYCLE its
 * status not-started → in-progress → passed, entirely client-side. Status is
 * now real, server-derived truth (attempts graded by POST /api/attempts, via
 * lib/data/questions.ts gradeAttempt). A click can no longer change it —
 * clicking now only selects a paper to view its detail panel. The only way a
 * paper becomes "Passed" is passing a real graded attempt on it.
 */
export default function PaperMapper() {
  const [papers, setPapers] = useState<PaperWithProgress[] | null>(null);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  const load = () => {
    setError(false);
    setPapers(null);
    fetch('/api/paper-areas', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { papers: PaperWithProgress[] }) => setPapers(data.papers))
      .catch(() => setError(true));
  };

  useEffect(load, []);

  if (error) {
    return (
      <div className="bg-card border border-border rounded-2xl">
        <ErrorState title="The paper map did not load" onRetry={load} />
      </div>
    );
  }

  if (!papers) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex gap-4">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-3">
              {Array.from({ length: 4 }).map((_, j) => (
                <Skeleton key={j} className="h-24 rounded-xl" />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (papers.length === 0) {
    return (
      <EmptyState
        title="No papers configured yet"
        body="The paper catalog has not been set up for your professional body. Check back soon."
      />
    );
  }

  const passedCount = papers.filter((p) => p.status === 'passed').length;
  const inProgressCount = papers.filter((p) => p.status === 'in-progress').length;
  const selectedPaper = papers.find((p) => p.id === selected) ?? null;

  const columns = Array.from(new Set(papers.map(columnKey)));
  const byPaper = new Map(papers.map((p) => [p.id, p]));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2 px-4 py-2 bg-success/10 border border-success/20 rounded-xl">
          <CheckCircleIcon className="w-4 h-4 text-success" />
          <span className="text-sm font-semibold text-success">{passedCount} Passed</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-warning/10 border border-warning/20 rounded-xl">
          <PlayCircleIcon className="w-4 h-4 text-warning" />
          <span className="text-sm font-semibold text-warning">{inProgressCount} In Progress</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-muted border border-border rounded-xl">
          <MinusCircleIcon className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-semibold text-muted-foreground">
            {papers.length - passedCount - inProgressCount} Not Started
          </span>
        </div>
        <div className="ml-auto text-xs text-muted-foreground">
          Pass a real practice attempt to mark a paper Passed — click a card for details
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {Object.entries(LEVEL_CONFIG).map(([key, cfg]) => (
          <div
            key={`legend-${key}`}
            className="flex items-center gap-2 text-xs text-muted-foreground"
          >
            <div
              className={`w-3 h-3 rounded-full ${key === 'foundation' ? 'bg-blue-500' : key === 'intermediate' ? 'bg-success' : 'bg-purple-500'}`}
            />
            {cfg.label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {columns.map((col) => {
          const colPapers = papers.filter((p) => columnKey(p) === col);
          const level = colPapers[0]?.level ?? 'foundation';
          const cfg = LEVEL_CONFIG[level];
          return (
            <div key={`col-${col}`} className="flex flex-col gap-3">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${cfg.badge}`}>
                  {col}
                </span>
              </div>
              {colPapers.map((paper) => {
                const locked = !paper.unlocked && paper.status === 'not-started';
                return (
                  <div
                    key={paper.id}
                    onClick={() => setSelected(paper.id)}
                    className={`${cfg.bg} rounded-xl p-4 cursor-pointer transition-all duration-150 hover:shadow-md border border-transparent hover:border-primary/20 ${
                      selected === paper.id ? 'ring-2 ring-primary' : ''
                    } ${locked ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-bold text-muted-foreground">
                        {paper.paperCode}
                      </span>
                      <div className="shrink-0">
                        {locked ? (
                          <LockClosedIcon className="w-4 h-4 text-muted-foreground" />
                        ) : paper.status === 'passed' ? (
                          <CheckCircleIcon className="w-4 h-4 text-success" />
                        ) : paper.status === 'in-progress' ? (
                          <PlayCircleIcon className="w-4 h-4 text-warning" />
                        ) : (
                          <MinusCircleIcon className="w-4 h-4 text-muted-foreground/50" />
                        )}
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-foreground leading-snug">
                      {paper.name}
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-muted-foreground font-mono">
                        {paper.feeRwf !== null ? `RWF ${paper.feeRwf.toLocaleString()}` : '—'}
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          paper.status === 'passed'
                            ? 'text-success'
                            : paper.status === 'in-progress'
                              ? 'text-warning'
                              : 'text-muted-foreground'
                        }`}
                      >
                        {paper.status === 'passed'
                          ? 'Passed'
                          : paper.status === 'in-progress'
                            ? 'In Progress'
                            : locked
                              ? 'Locked'
                              : 'Not Started'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {selectedPaper && (
        <div className="bg-card border border-border rounded-xl p-6 fade-in">
          <h2 className="font-display font-semibold text-lg text-foreground mb-3">
            {selectedPaper.paperCode} — {selectedPaper.name}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Level</p>
              <p className="font-semibold">
                {selectedPaper.subLevel ?? LEVEL_CONFIG[selectedPaper.level]?.label}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Exam Fee</p>
              <p className="font-mono font-semibold text-primary">
                {selectedPaper.feeRwf !== null
                  ? `RWF ${selectedPaper.feeRwf.toLocaleString()}`
                  : 'Not set'}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Prerequisites</p>
              <p className="font-semibold">
                {selectedPaper.prerequisiteIds.length === 0
                  ? 'None'
                  : selectedPaper.prerequisiteIds
                      .map((id) => byPaper.get(id)?.paperCode ?? '?')
                      .join(', ')}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Your Status</p>
              <p
                className={`font-semibold ${
                  selectedPaper.status === 'passed'
                    ? 'text-success'
                    : selectedPaper.status === 'in-progress'
                      ? 'text-warning'
                      : 'text-muted-foreground'
                }`}
              >
                {selectedPaper.status === 'passed' && selectedPaper.scorePct !== null
                  ? `Passed · ${selectedPaper.scorePct}%`
                  : selectedPaper.status.replace('-', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
              </p>
            </div>
          </div>
          {selectedPaper.topics.length > 0 && (
            <div className="mb-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Key Topics
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedPaper.topics.map((t) => (
                  <span
                    key={t}
                    className="text-xs px-2.5 py-1 rounded-full bg-muted text-muted-foreground"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}
          {selectedPaper.examTip && (
            <div className="bg-primary/5 border border-primary/15 rounded-xl p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-primary mb-1">
                <LightBulbIcon className="w-3.5 h-3.5" aria-hidden="true" /> Study Tip
              </p>
              <p className="text-sm text-muted-foreground">{selectedPaper.examTip}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
