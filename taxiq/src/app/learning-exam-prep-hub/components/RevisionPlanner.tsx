'use client';
import React, { useState } from 'react';
import {
  CalendarDaysIcon,
  ClockIcon,
  CalendarIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';

const ICPAR_SITTINGS = [
  {
    id: 'june-2026',
    label: 'June 2026',
    examDate: new Date('2026-06-08'),
    regDeadline: new Date('2026-03-31'),
    color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  },
  {
    id: 'dec-2026',
    label: 'December 2026',
    examDate: new Date('2026-12-07'),
    regDeadline: new Date('2026-09-30'),
    color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  },
];

const PAPERS_FOR_PLANNER = [
  'F1.3 Financial Accounting',
  'F2.4 Taxation',
  'I1.2 Financial Reporting',
  'I1.4 Auditing',
  'A2.2 Advanced Financial Reporting',
  'A2.3 Advanced Taxation',
];

interface WeekPlan {
  weekNum: number;
  startDate: Date;
  endDate: Date;
  focus: string;
  hours: number;
}

function generatePlan(
  sitting: (typeof ICPAR_SITTINGS)[0],
  hoursPerWeek: number,
  paper: string
): WeekPlan[] {
  const today = new Date();
  const exam = sitting.examDate;
  const totalDays = Math.max(
    0,
    Math.floor((exam.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  );
  const totalWeeks = Math.floor(totalDays / 7);

  const topics: Record<string, string[]> = {
    'F1.3 Financial Accounting': [
      'Double Entry & Ledgers',
      'Trial Balance',
      'P&L and Balance Sheet',
      'Cash Flow Statement',
      'Adjustments & Accruals',
      'IAS 1 & 7',
      'Revision & Past Papers',
    ],
    'F2.4 Taxation': [
      'Rwanda Tax System Overview',
      'PAYE & RSSB',
      'VAT & EBM',
      'CIT Law 051/2023',
      'WHT & DTA',
      'Penalties & Filing',
      'Revision & Past Papers',
    ],
    'I1.2 Financial Reporting': [
      'IFRS Framework',
      'IFRS 9 Financial Instruments',
      'IFRS 15 Revenue',
      'IFRS 16 Leases',
      'Consolidation Basics',
      'Complex Groups',
      'Revision & Past Papers',
    ],
    'I1.4 Auditing': [
      'Audit Risk Framework',
      'ISA 315 Risk Assessment',
      'ISA 330 Responses',
      'Audit Evidence',
      'Completion & Reporting',
      'Ethics & Independence',
      'Revision & Past Papers',
    ],
    'A2.2 Advanced Financial Reporting': [
      'Complex Consolidations',
      'IFRS 3 Business Combinations',
      'Financial Instruments Advanced',
      'Sustainability Reporting',
      'Deferred Tax',
      'Impairment',
      'Revision & Past Papers',
    ],
    'A2.3 Advanced Taxation': [
      'International Tax Principles',
      'Transfer Pricing',
      'DTA Treaties',
      'Tax Planning Ethics',
      'Rwanda Advanced Tax',
      'Group Tax Issues',
      'Revision & Past Papers',
    ],
  };

  const paperTopics = topics[paper] ?? [
    'Topic Review',
    'Practice Questions',
    'Past Papers',
    'Revision',
    'Mock Exam',
    'Review Weak Areas',
    'Final Revision',
  ];
  const weeks: WeekPlan[] = [];

  for (let w = 0; w < Math.min(totalWeeks, 14); w++) {
    const start = new Date(today.getTime() + w * 7 * 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 6 * 24 * 60 * 60 * 1000);
    const topicIndex = Math.floor((w / Math.min(totalWeeks, 14)) * paperTopics.length);
    weeks.push({
      weekNum: w + 1,
      startDate: start,
      endDate: end,
      focus: paperTopics[Math.min(topicIndex, paperTopics.length - 1)],
      hours: hoursPerWeek,
    });
  }

  return weeks;
}

function fmtDate(d: Date) {
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

export default function RevisionPlanner() {
  const [sitting, setSitting] = useState('dec-2026');
  const [paper, setPaper] = useState('F2.4 Taxation');
  const [hoursPerWeek, setHoursPerWeek] = useState(10);
  const [generated, setGenerated] = useState(false);
  const [plan, setPlan] = useState<WeekPlan[]>([]);

  const selectedSitting = ICPAR_SITTINGS.find((s) => s.id === sitting)!;
  const today = new Date();
  const daysToExam = Math.max(
    0,
    Math.floor((selectedSitting.examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  );
  const daysToReg = Math.max(
    0,
    Math.floor((selectedSitting.regDeadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  );

  const handleGenerate = () => {
    setPlan(generatePlan(selectedSitting, hoursPerWeek, paper));
    setGenerated(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-display font-semibold text-xl text-foreground mb-1">
          Revision Class Planner
        </h2>
        <p className="text-sm text-muted-foreground">
          Synced with ICPAR exam sittings · Week-by-week study calendar
        </p>
      </div>

      {/* Sitting selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ICPAR_SITTINGS.map((s) => {
          const daysLeft = Math.max(
            0,
            Math.floor((s.examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
          );
          return (
            <button
              key={s.id}
              onClick={() => {
                setSitting(s.id);
                setGenerated(false);
              }}
              className={`p-5 rounded-xl border-2 text-left transition-all ${sitting === s.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${s.color}`}>
                  {s.label}
                </span>
                <span className="font-mono font-bold text-primary text-sm tabular-nums">
                  {daysLeft}d
                </span>
              </div>
              <p className="text-sm font-semibold text-foreground">Exam: {fmtDate(s.examDate)}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Registration deadline: {fmtDate(s.regDeadline)}
              </p>
            </button>
          );
        })}
      </div>

      {/* Config */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-card border border-border rounded-xl p-6">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1.5">
            Paper to Study
          </label>
          <select
            value={paper}
            onChange={(e) => {
              setPaper(e.target.value);
              setGenerated(false);
            }}
            className="input-field"
          >
            {PAPERS_FOR_PLANNER.map((p) => (
              <option key={`planner-paper-${p}`} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1.5">
            Study Hours per Week
          </label>
          <p className="text-xs text-muted-foreground mb-1.5">
            How many hours can you dedicate per week?
          </p>
          <input
            type="number"
            min="2"
            max="40"
            value={hoursPerWeek}
            onChange={(e) => {
              setHoursPerWeek(parseInt(e.target.value) || 10);
              setGenerated(false);
            }}
            className="input-field font-mono"
          />
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: 'Days to Exam',
            value: `${daysToExam}`,
            Icon: CalendarDaysIcon,
            color: 'text-primary',
          },
          {
            label: 'Weeks Available',
            value: `${Math.floor(daysToExam / 7)}`,
            Icon: CalendarIcon,
            color: 'text-foreground',
          },
          {
            label: 'Total Study Hours',
            value: `${Math.floor(daysToExam / 7) * hoursPerWeek}`,
            Icon: ClockIcon,
            color: 'text-success',
          },
          {
            label: 'Reg Deadline',
            value: `${daysToReg}d`,
            Icon: ExclamationTriangleIcon,
            color: daysToReg < 30 ? 'text-danger' : 'text-warning',
          },
        ].map((stat, i) => (
          <div
            key={`planner-stat-${i}`}
            className="bg-card border border-border rounded-xl p-4 text-center"
          >
            <stat.Icon className={`w-5 h-5 mx-auto mb-1 ${stat.color}`} aria-hidden="true" />
            <p className={`font-display font-bold text-2xl tabular-nums ${stat.color}`}>
              {stat.value}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      <button onClick={handleGenerate} className="btn-primary self-start px-8 py-3 text-base">
        <CalendarDaysIcon className="w-5 h-5" />
        Generate Revision Plan
      </button>

      {/* Generated plan */}
      {generated && plan.length > 0 && (
        <div className="fade-in flex flex-col gap-4">
          <h3 className="font-display font-semibold text-lg text-foreground">
            Your Revision Plan — {paper} · {selectedSitting.label}
          </h3>
          <div className="flex flex-col gap-2">
            {plan.map((week) => (
              <div
                key={`week-${week.weekNum}`}
                className="flex items-center gap-4 bg-card border border-border rounded-xl px-5 py-4 hover:bg-muted/20 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-sm text-primary shrink-0">
                  W{week.weekNum}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-foreground">{week.focus}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {fmtDate(week.startDate)} – {fmtDate(week.endDate)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
                  <ClockIcon className="w-3.5 h-3.5" />
                  {week.hours}h
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Plan generated based on {hoursPerWeek} hours/week. Adjust topics and hours to match your
            syllabus weighting. Verify exam date with icparwanda.com.
          </p>
        </div>
      )}

      {generated && plan.length === 0 && (
        <div className="bg-danger/8 border border-danger/20 rounded-xl p-4 text-center">
          <p className="text-sm text-danger font-semibold">
            Not enough time to generate a plan for this sitting.
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Consider the next sitting or reduce the number of papers.
          </p>
        </div>
      )}
    </div>
  );
}
