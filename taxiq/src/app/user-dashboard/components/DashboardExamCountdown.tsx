'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { CalendarDaysIcon } from '@heroicons/react/24/outline';

/**
 * TODO(config): the registration deadline is still a literal. It belongs in
 * platform_config alongside ICPAR_DEC_EXAM_DATE — the brief named only the exam
 * date, so this one is flagged rather than moved without asking.
 */
const REG_DEADLINE = new Date('2026-09-30T23:59:59');

/**
 * Stays a Client Component: this is a genuine live countdown that ticks every
 * second. The exam date itself now arrives from platform_config via the server,
 * so moving the sitting is a config edit rather than a deploy.
 */
export default function DashboardExamCountdown({ examDate }: { examDate: string }) {
  const [days, setDays] = useState(0);
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [regDays, setRegDays] = useState(0);

  useEffect(() => {
    const target = new Date(examDate);
    const update = () => {
      const now = new Date();
      const diff = target.getTime() - now.getTime();
      setDays(Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24))));
      setHours(Math.max(0, Math.floor((diff / (1000 * 60 * 60)) % 24)));
      setMinutes(Math.max(0, Math.floor((diff / (1000 * 60)) % 60)));
      const regDiff = REG_DEADLINE?.getTime() - now?.getTime();
      setRegDays(Math.max(0, Math.floor(regDiff / (1000 * 60 * 60 * 24))));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [examDate]);

  return (
    <div className="bg-teal-gradient rounded-2xl p-6 text-foreground">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <CalendarDaysIcon className="w-5 h-5 text-muted-foreground/80" />
          <span className="text-sm font-semibold text-muted-foreground/80">
            ICPAR December 2026 Sitting
          </span>
        </div>
        <Link
          href="/learning-exam-prep-hub"
          className="text-xs text-secondary font-semibold hover:text-muted-foreground transition-colors"
        >
          View Plan →
        </Link>
      </div>
      <div className="flex items-center gap-4 md:gap-6">
        {[
          { value: days, label: 'Days' },
          { value: hours, label: 'Hours' },
          { value: minutes, label: 'Min' },
        ]?.map((unit, i) => (
          <React.Fragment key={`dash-countdown-${unit?.label}`}>
            <div className="text-center">
              <p className="countdown-digit font-extrabold text-4xl md:text-5xl text-muted-foreground tabular-nums">
                {String(unit?.value)?.padStart(2, '0')}
              </p>
              <p className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">
                {unit?.label}
              </p>
            </div>
            {i < 2 && <span className="text-2xl text-muted-foreground font-bold mb-4">:</span>}
          </React.Fragment>
        ))}

        <div className="ml-auto hidden md:flex flex-col items-end gap-2">
          <div
            className={`px-3 py-2 rounded-xl ${regDays < 30 ? 'bg-danger/30 border border-danger/40' : 'bg-foreground/15'}`}
          >
            <p className="text-xs text-muted-foreground">Registration deadline</p>
            <p className="font-bold text-muted-foreground tabular-nums">{regDays} days remaining</p>
          </div>
          <p className="text-xs text-muted-foreground">30 September 2026</p>
        </div>
      </div>
    </div>
  );
}
