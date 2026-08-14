import React from 'react';
import { ClockIcon } from '@heroicons/react/24/outline';

/**
 * Phase 6 rule (h): constructed-response items are not in the bank yet, so
 * this renders an honest empty state instead of the six fabricated "mock
 * papers" the previous build shipped — fake pass rates (58%, 52%, 48%…),
 * fake question counts, a fake "RWF 4,500/month" price that does not match
 * CLAUDE.md's actual pricing (Candidate 5,000/mo, Professional 15,000/yr),
 * all locked behind a paywall for content that was never real.
 *
 * The brief's example copy ("Mock papers for December open 1 Aug") names a
 * specific date. I don't have a verified date for when timed mock exams
 * actually open, and inventing one would be the same class of fabrication
 * this rewrite exists to remove — so this states what is true (not open yet,
 * why, what exists instead) without a date it cannot back up.
 */
export default function MockExamsPanel({ onGoToQuiz }: { onGoToQuiz?: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-display font-semibold text-xl text-foreground">
          Mock Exams & CBE Simulator
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Full-length timed papers with model answers
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-10 text-center">
        <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
          <ClockIcon className="w-7 h-7 text-muted-foreground" />
        </div>
        <h3 className="font-display font-bold text-xl text-foreground mb-2">
          Full mock exams are not open yet
        </h3>
        <p className="text-muted-foreground text-sm mb-6 max-w-lg mx-auto">
          A timed, marked CBE simulator needs constructed-response questions with model answers and
          marking schemes — that content is not in the bank yet. In the meantime, Quiz Zone runs on
          the same real question bank, with instant feedback and results that count toward your
          paper progress.
        </p>
        {onGoToQuiz && (
          <button onClick={onGoToQuiz} className="btn-primary px-6 py-2.5 text-sm">
            Practice in Quiz Zone
          </button>
        )}
      </div>
    </div>
  );
}
