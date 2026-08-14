'use client';
import React, { useState, useEffect } from 'react';

const EXAM_DATE = new Date('2026-12-07T08:00:00');
const REG_DEADLINE = new Date('2026-09-30T23:59:59');

export default function ExamCountdownMini() {
  const [days, setDays] = useState(0);
  const [regDays, setRegDays] = useState(0);

  useEffect(() => {
    const calc = () => {
      const now = new Date();
      const diff = EXAM_DATE?.getTime() - now?.getTime();
      setDays(Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24))));
      const regDiff = REG_DEADLINE?.getTime() - now?.getTime();
      setRegDays(Math.max(0, Math.floor(regDiff / (1000 * 60 * 60 * 24))));
    };
    calc();
    const interval = setInterval(calc, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-2 text-xs font-mono">
      <span className="opacity-75">ICPAR Dec:</span>
      <span className="font-bold tabular-nums">{days}d</span>
      <span className="opacity-50">|</span>
      <span className="opacity-75">Reg closes:</span>
      <span className="font-bold tabular-nums text-primary">{regDays}d</span>
    </div>
  );
}
