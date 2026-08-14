'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircleIcon, XCircleIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import { TrophyIcon } from '@heroicons/react/24/solid';
import type { PaperWithProgress } from '@/lib/data/paperAreas';
import type { PracticeQuestion } from '@/lib/data/questions';
import { Skeleton, ErrorState, EmptyState } from '@/components/states/DataStates';

/**
 * Real question bank, server-graded. Replaces the entire previous
 * implementation, which shipped a `correctIndex` field in the client bundle —
 * grep the old git history for FREE_QUESTIONS if you need to see it; every
 * answer to every one of its 10 questions was readable in devtools before a
 * user ever clicked anything. Nothing in this file, or in the API responses
 * it consumes, carries correctness before the user answers. See
 * lib/data/questions.ts for where that boundary is enforced server-side.
 *
 * REDESIGNED FLOW, not just a data swap: the old UI mixed questions from
 * several unrelated papers in one list with no session concept. The real
 * schema grades a session against exactly ONE paper_area_id (attempts.paper_area_id
 * NOT NULL, and gradeAttempt() rejects a question that does not belong to the
 * submitted paper) — so this version has the user choose a paper first, then
 * practice within it, then submit that paper's session for real grading.
 */

type CheckedAnswer = {
  selectedOptionId: number;
  isCorrect: boolean;
  correctOptionId: number;
  explanation: string | null;
};

interface AttemptSummary {
  scorePct: number;
  passed: boolean;
  passRateBenchmark: number;
  pointsAwarded: number;
  badgesAwarded: { code: string; name: string; description: string; iconEmoji: string }[];
}

function PaperPicker({ onPick }: { onPick: (p: PaperWithProgress) => void }) {
  const [papers, setPapers] = useState<PaperWithProgress[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setError(false);
    setPapers(null);
    fetch('/api/paper-areas', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { papers: PaperWithProgress[] }) => setPapers(data.papers))
      .catch(() => setError(true));
  }, []);

  useEffect(load, [load]);

  if (error) {
    return (
      <div className="bg-card border border-border rounded-2xl">
        <ErrorState title="Could not load papers" onRetry={load} />
      </div>
    );
  }
  if (!papers) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    );
  }

  const withQuestions = papers.filter((p) => p.questionCount > 0);

  if (withQuestions.length === 0) {
    return (
      <EmptyState
        title="The question bank is still small"
        body="Practice questions are being added paper by paper. Check back soon, or start with the CPA Paper Mapper while you wait."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {withQuestions.map((p) => (
        <button
          key={p.id}
          onClick={() => onPick(p)}
          className="text-left bg-card border border-border rounded-xl p-4 hover:border-primary/40 hover:bg-muted/20 transition-all"
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
              {p.paperCode}
            </span>
            {p.status === 'passed' && (
              <span className="text-xs font-semibold text-success bg-success/10 px-2 py-0.5 rounded-full">
                Passed
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-foreground">{p.name}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {p.questionCount} question{p.questionCount === 1 ? '' : 's'} available
          </p>
        </button>
      ))}
    </div>
  );
}

function QuestionCard({
  question,
  index,
  checked,
  onCheck,
}: {
  question: PracticeQuestion;
  index: number;
  checked: CheckedAnswer | undefined;
  onCheck: (optionId: number) => void;
}) {
  return (
    <div className="bg-card border border-border rounded-xl p-6">
      <div className="flex items-center gap-3 mb-4">
        <span className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
          {index + 1}
        </span>
        {question.topic && (
          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
            {question.topic}
          </span>
        )}
      </div>

      <p className="font-semibold text-foreground mb-4 leading-relaxed">{question.questionText}</p>

      <div className="grid grid-cols-1 gap-2">
        {question.options.map((opt) => {
          let className =
            'w-full text-left px-4 py-3 rounded-xl border text-sm transition-all duration-150 ';
          if (!checked) {
            className += 'border-border hover:border-primary/40 hover:bg-muted/40 text-foreground';
          } else if (opt.id === checked.correctOptionId) {
            className += 'border-success bg-success/10 text-success font-medium';
          } else if (opt.id === checked.selectedOptionId) {
            className += 'border-danger bg-danger/10 text-danger';
          } else {
            className += 'border-border text-muted-foreground opacity-60';
          }
          return (
            <button
              key={opt.id}
              onClick={() => {
                if (!checked) onCheck(opt.id);
              }}
              disabled={Boolean(checked)}
              className={className}
            >
              <span className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 text-xs font-bold border-current">
                  {opt.label}
                </span>
                {opt.text}
                {checked && opt.id === checked.correctOptionId && (
                  <CheckCircleIcon className="w-4 h-4 ml-auto" />
                )}
                {checked &&
                  opt.id === checked.selectedOptionId &&
                  opt.id !== checked.correctOptionId && <XCircleIcon className="w-4 h-4 ml-auto" />}
              </span>
            </button>
          );
        })}
      </div>

      {checked && (
        <>
          <div
            className={`flex items-center gap-2 text-sm font-semibold mt-4 ${checked.isCorrect ? 'text-success' : 'text-danger'}`}
          >
            {checked.isCorrect ? (
              <CheckCircleIcon className="w-4 h-4" />
            ) : (
              <XCircleIcon className="w-4 h-4" />
            )}
            {checked.isCorrect ? 'Correct!' : 'Incorrect'}
          </div>
          {checked.explanation && (
            <div className="mt-4 bg-muted/50 rounded-xl p-4 fade-in">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Explanation
              </p>
              <p className="text-sm text-foreground leading-relaxed">{checked.explanation}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function PracticeSession({ paper, onExit }: { paper: PaperWithProgress; onExit: () => void }) {
  const [questions, setQuestions] = useState<PracticeQuestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<Record<number, CheckedAnswer>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<AttemptSummary | null>(null);

  useEffect(() => {
    fetch(`/api/questions?paper_area_id=${paper.id}&limit=20`, { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { questions: PracticeQuestion[] }) => {
        // FAIL LOUDLY (Phase 6 rule e): a question with no options, or missing
        // the fields needed to render it, must surface as a visible error —
        // never silently skipped or defaulted. The old build's equivalent
        // failure mode was defaulting the correct answer to option A; the
        // correct response to malformed data is to say so, not to guess.
        for (const q of data.questions) {
          if (!q.questionText || !Array.isArray(q.options) || q.options.length === 0) {
            throw new Error(`Question ${q.id} is missing data needed to render it safely.`);
          }
        }
        setQuestions(data.questions);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load questions.'));
  }, [paper.id]);

  const checkedCount = Object.keys(checked).length;
  const correctCount = Object.values(checked).filter((c) => c.isCorrect).length;
  const scorePct = checkedCount > 0 ? Math.round((correctCount / checkedCount) * 100) : 0;

  const handleCheck = async (question: PracticeQuestion, optionId: number) => {
    try {
      const res = await fetch('/api/answers/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ questionId: question.id, selectedOptionId: optionId }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      // Fail loudly: a 200 with a malformed body is still not safe to render.
      if (typeof data.isCorrect !== 'boolean' || typeof data.correctOptionId !== 'number') {
        throw new Error('The server response for this answer was malformed.');
      }
      setChecked((prev) => ({
        ...prev,
        [question.id]: {
          selectedOptionId: optionId,
          isCorrect: data.isCorrect,
          correctOptionId: data.correctOptionId,
          explanation: data.explanation,
        },
      }));
    } catch {
      setError('Could not grade that answer. Your other answers are unaffected — try again.');
    }
  };

  const handleSubmit = async () => {
    if (!questions) return;
    setSubmitting(true);
    setError(null);
    const answers = questions
      .filter((q) => checked[q.id])
      .map((q) => ({ questionId: q.id, selectedOptionId: checked[q.id].selectedOptionId }));
    const payload = { paperAreaId: paper.id, answers };
    try {
      const res = await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? `HTTP ${res.status}`);
      setResult(data);
    } catch (err) {
      // OFFLINE QUEUE (Phase 9e): if the submit failed because we're offline,
      // hand the payload to the service worker to queue and Background-Sync
      // later, rather than losing the session. Grading still happens
      // server-side on replay — nothing is graded on the client.
      if (
        typeof navigator !== 'undefined' &&
        !navigator.onLine &&
        'serviceWorker' in navigator &&
        navigator.serviceWorker.controller
      ) {
        navigator.serviceWorker.controller.postMessage({ type: 'QUEUE_ATTEMPT', body: payload });
        setError(
          "You're offline — this session is saved and will be graded automatically when you reconnect."
        );
      } else {
        setError(err instanceof Error ? err.message : 'Could not submit this session.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="bg-card border border-border rounded-2xl p-8 text-center fade-in">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${result.passed ? 'bg-success/15' : 'bg-warning/15'}`}
        >
          <TrophyIcon className={`w-8 h-8 ${result.passed ? 'text-success' : 'text-warning'}`} />
        </div>
        <h2 className="font-display font-bold text-2xl text-foreground mb-1">
          {result.passed ? 'Session passed' : 'Session recorded'}
        </h2>
        <p className="text-muted-foreground text-sm mb-4">
          {result.scorePct}% · pass mark is {result.passRateBenchmark}% · +{result.pointsAwarded}{' '}
          points
        </p>
        {result.badgesAwarded.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 mb-4">
            {result.badgesAwarded.map((b) => (
              <span
                key={b.code}
                className="text-sm bg-primary/10 text-primary px-3 py-1.5 rounded-full font-medium"
              >
                {b.iconEmoji} {b.name}
              </span>
            ))}
          </div>
        )}
        <button onClick={onExit} className="btn-primary px-6 py-2.5 text-sm mt-2">
          Back to papers
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={onExit}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4" /> All papers
        </button>
        {checkedCount > 0 && (
          <div className="flex items-center gap-4">
            <div className="text-center">
              <p className="font-display font-bold text-2xl text-primary tabular-nums">
                {scorePct}%
              </p>
              <p className="text-xs text-muted-foreground">
                {correctCount}/{checkedCount} correct so far
              </p>
            </div>
          </div>
        )}
      </div>

      <div>
        <h2 className="font-display font-semibold text-xl text-foreground">
          {paper.paperCode} — {paper.name}
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          {questions
            ? `${questions.length} question${questions.length === 1 ? '' : 's'} · answer each to see instant feedback`
            : 'Loading…'}
        </p>
      </div>

      {error && (
        <div className="bg-danger/10 border border-danger/25 rounded-lg px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {!questions ? (
        <div className="flex flex-col gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {questions.map((q, i) => (
            <QuestionCard
              key={q.id}
              question={q}
              index={i}
              checked={checked[q.id]}
              onCheck={(optId) => handleCheck(q, optId)}
            />
          ))}
        </div>
      )}

      {checkedCount > 0 && (
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="btn-primary self-start px-6 py-3 text-sm"
        >
          {submitting ? 'Submitting…' : `Submit Session (${checkedCount} answered)`}
        </button>
      )}
    </div>
  );
}

export default function QuizZone() {
  const [activePaper, setActivePaper] = useState<PaperWithProgress | null>(null);

  return (
    <div className="flex flex-col gap-6">
      {!activePaper && (
        <div>
          <h2 className="font-display font-semibold text-xl text-foreground">Quiz Zone</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Choose a paper to start a practice session
          </p>
        </div>
      )}
      {activePaper ? (
        <PracticeSession paper={activePaper} onExit={() => setActivePaper(null)} />
      ) : (
        <PaperPicker onPick={setActivePaper} />
      )}
    </div>
  );
}
