'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { CalendarDaysIcon, ClockIcon } from '@heroicons/react/24/outline';

const EXAM_DATE = new Date('2026-12-07T08:00:00');
const REG_DEADLINE = new Date('2026-09-30T23:59:59');

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function calcTimeLeft(target: Date): TimeLeft {
  const diff = target.getTime() - new Date().getTime();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="bg-primary/10 border border-primary/20 rounded-xl px-5 py-3 min-w-[80px]">
        <span className="countdown-digit font-bold text-4xl md:text-5xl text-primary tabular-nums block text-center">
          {String(value).padStart(2, '0')}
        </span>
      </div>
      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        {label}
      </span>
    </div>
  );
}

export default function ExamCountdownWidget() {
  const [examTime, setExamTime] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [regDays, setRegDays] = useState(0);

  useEffect(() => {
    const update = () => {
      setExamTime(calcTimeLeft(EXAM_DATE));
      const regDiff = REG_DEADLINE.getTime() - new Date().getTime();
      setRegDays(Math.max(0, Math.floor(regDiff / (1000 * 60 * 60 * 24))));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-card border border-border rounded-2xl p-8 md:p-10 shadow-sm">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <CalendarDaysIcon className="w-5 h-5 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Next ICPAR Sitting
            </span>
          </div>
          <h2 className="font-display font-bold text-2xl md:text-3xl text-foreground">
            ICPAR December 2026 Sitting
          </h2>
          <p className="text-muted-foreground mt-2 text-sm">
            Week of 7–11 December 2026 · Computer-Based Exams
          </p>

          <div className="mt-5 flex flex-wrap gap-4">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-yellow-400/10 border border-yellow-400/25 rounded-xl">
              <ClockIcon className="w-4 h-4 text-yellow-400" />
              <div>
                <p className="text-xs text-muted-foreground">Registration Deadline</p>
                <p className="font-bold text-sm text-yellow-400 tabular-nums">
                  {regDays} days remaining
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 bg-primary/8 border border-primary/20 rounded-xl">
              <CalendarDaysIcon className="w-4 h-4 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Registration closes</p>
                <p className="font-bold text-sm text-primary">30 September 2026</p>
              </div>
            </div>
          </div>

          <Link
            href="/learning-exam-prep-hub"
            className="inline-flex items-center gap-1 mt-5 text-sm font-semibold text-primary hover:text-primary transition-colors"
          >
            View Exam Calendar →
          </Link>
        </div>

        {/* Countdown digits */}
        <div className="flex items-center gap-3 md:gap-4">
          <CountdownUnit value={examTime.days} label="Days" />
          <span className="text-3xl font-bold text-primary/40 mb-5">:</span>
          <CountdownUnit value={examTime.hours} label="Hours" />
          <span className="text-3xl font-bold text-primary/40 mb-5">:</span>
          <CountdownUnit value={examTime.minutes} label="Min" />
          <span className="text-3xl font-bold text-primary/40 mb-5">:</span>
          <CountdownUnit value={examTime.seconds} label="Sec" />
        </div>
      </div>
    </div>
  );
}
