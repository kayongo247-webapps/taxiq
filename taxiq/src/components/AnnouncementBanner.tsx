'use client';
import React, { useState } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import ExamCountdownMini from './ExamCountdownMini';

const TICKER_ITEMS = [
  'CIT filing reminder: Dec year-end returns due 31 Mar',
  'Quarterly prepayment window open — Q2 2026',
  'CIT rate confirmed at 28% per Law 051/2023',
  'RW-2026.1 active — new EBM specifications effective July 2026',
  'PAYE bands for 2026 — 0%, 10%, 20%, 30%',
  'VAT standard rate remains 18% — EBM compliance mandatory',
  'WHT on services: 15% — updated guidance issued June 2026',
  'RSSB pension: 6% employee, 6% employer — confirmed',
  'ICPAR Dec 2026 exam registration opens 1 August',
  'New CBE centres: Kigali, Musanze, Huye — effective Dec 2026',
];

export default function AnnouncementBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const tickerText = TICKER_ITEMS?.join('   ·   ');
  const doubled = tickerText + '   ·   ' + tickerText;

  return (
    <div
      className="announcement-bar text-foreground text-sm relative overflow-hidden"
      style={{
        background: 'linear-gradient(90deg, #111111 0%, #1a1a1a 50%, #111111 100%)',
        borderBottom: '1px solid #222222',
      }}
    >
      <div className="max-w-screen-2xl mx-auto px-4 lg:px-8 xl:px-10 2xl:px-16 flex items-center justify-between h-10 gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0 overflow-hidden">
          {/* Live dot + label */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2 h-2 rounded-full bg-primary pulse-dot inline-block" />
            <span className="font-semibold text-xs uppercase tracking-wider text-primary">
              RRA Update
            </span>
          </div>
          {/* Ticker */}
          <div className="overflow-hidden flex-1 relative">
            <div className="ticker-scroll inline-block text-xs text-muted-foreground font-medium">
              {doubled}
            </div>
          </div>
        </div>

        {/* Exam countdown mini */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <ExamCountdownMini />
          <button
            onClick={() => setDismissed(true)}
            className="p-1 rounded hover:bg-foreground/10 transition-colors"
            aria-label="Dismiss announcement banner"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
