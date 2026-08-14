'use client';
import React, { useState, useEffect } from 'react';
import { BookOpenIcon } from '@heroicons/react/24/outline';
import type { PaperWithProgress } from '@/lib/data/paperAreas';
import { Skeleton, ErrorState, EmptyState } from '@/components/states/DataStates';

const DIFFICULTY_COLORS: Record<string, string> = {
  Easy: 'bg-success/10 text-success',
  Medium: 'bg-warning/10 text-warning',
  Hard: 'bg-danger/10 text-danger',
  'Very Hard': 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
};

/**
 * Real data from GET /api/paper-areas — same endpoint PaperMapper and
 * QuizZone's picker use, since paper_areas already carries topics/exam_tip/
 * study_hours/difficulty (migration 020/021). No second hardcoded 18-paper
 * array to drift out of sync with the first one, which is what the previous
 * build had (PaperMapper and StudyMaterialsHub each maintained their own copy).
 *
 * The "Syllabus Guide" / "Past Papers" / "ICPAR Official" buttons the old
 * version rendered here all pointed at href="#" — dead links with no
 * destination. Removed rather than carried forward.
 */
export default function StudyMaterialsHub() {
  const [level, setLevel] = useState<'foundation' | 'intermediate' | 'advanced'>('foundation');
  const [expanded, setExpanded] = useState<number | null>(null);
  const [papers, setPapers] = useState<PaperWithProgress[] | null>(null);
  const [error, setError] = useState(false);

  const load = () => {
    setError(false);
    setPapers(null);
    fetch('/api/paper-areas', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { papers: PaperWithProgress[] }) => setPapers(data.papers))
      .catch(() => setError(true));
  };
  useEffect(load, []);

  if (error)
    return (
      <div className="bg-card border border-border rounded-2xl">
        <ErrorState title="Study materials did not load" onRetry={load} />
      </div>
    );
  if (!papers) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex gap-2">
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-28" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const levelPapers = papers.filter((p) => p.level === level);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-2 bg-muted p-1 rounded-xl w-fit">
        {(['foundation', 'intermediate', 'advanced'] as const).map((l) => (
          <button
            key={l}
            onClick={() => setLevel(l)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${level === l ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {levelPapers.length === 0 ? (
        <EmptyState
          title="No papers at this level yet"
          body="Check back once the curriculum for this level is published."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-5">
          {levelPapers.map((paper) => (
            <div key={paper.id} className="bg-card border border-border rounded-xl overflow-hidden">
              <button
                type="button"
                aria-expanded={expanded === paper.id}
                className="w-full text-left p-5 cursor-pointer hover:bg-muted/20 transition-colors"
                onClick={() => setExpanded(expanded === paper.id ? null : paper.id)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                        {paper.paperCode}
                      </span>
                      {paper.difficulty && (
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${DIFFICULTY_COLORS[paper.difficulty] ?? 'bg-muted text-muted-foreground'}`}
                        >
                          {paper.difficulty}
                        </span>
                      )}
                    </div>
                    <h2 className="font-semibold text-base text-foreground leading-snug">
                      {paper.name}
                    </h2>
                    {paper.studyHours !== null && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {paper.studyHours} recommended study hours
                      </p>
                    )}
                  </div>
                  <BookOpenIcon className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                </div>
              </button>

              {expanded === paper.id && (
                <div className="border-t border-border px-5 py-4 flex flex-col gap-4 fade-in">
                  {paper.topics.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                        Key Topics
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {paper.topics.map((topic) => (
                          <span
                            key={topic}
                            className="text-xs px-2.5 py-1 rounded-full bg-muted text-muted-foreground"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {paper.examTip && (
                    <div className="bg-primary/5 border border-primary/15 rounded-xl p-3">
                      <p className="text-xs font-semibold text-primary mb-1">Study tip</p>
                      <p className="text-sm text-muted-foreground">{paper.examTip}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
