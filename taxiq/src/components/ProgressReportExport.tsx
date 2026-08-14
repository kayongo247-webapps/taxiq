'use client';
import React, { useState, useEffect, useRef } from 'react';
import { DocumentArrowDownIcon, XMarkIcon, PrinterIcon } from '@heroicons/react/24/outline';
import { ClockIcon, TrophyIcon, QuestionMarkCircleIcon } from '@heroicons/react/24/outline';
import { GlobeAltIcon, ExclamationTriangleIcon, CalculatorIcon } from '@heroicons/react/24/outline';
import {
  MOCK_QUIZ_SESSIONS,
  MOCK_PAPER_PROGRESS,
  MOCK_CALC_HISTORY,
  MOCK_CPD_RECORD,
  ICPAR_PASS_RATE_BENCHMARK,
} from '@/data/mockData';

// ── Derived display data from canonical mock datasets ────────────────────────
const QUIZ_DATA = MOCK_QUIZ_SESSIONS.map((s) => ({
  session: new Date(s.session_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
  score: s.score_pct,
  questions: s.questions_answered,
  paper: s.paper_code,
}));

const PAPERS_PROGRESS = MOCK_PAPER_PROGRESS.map((p) => ({
  code: p.paper_code,
  name: p.paper_name,
  level: p.level,
  status: p.status,
  score: p.score_pct,
}));

const CALCULATOR_HISTORY = MOCK_CALC_HISTORY.map((c) => ({
  tool: c.tool_name,
  date: new Date(c.calculated_at).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }),
  detail: c.inputs_summary,
  result: c.result_summary,
}));

const CPD_HOURS = MOCK_CPD_RECORD.hours_completed;
const CPD_REQUIRED = MOCK_CPD_RECORD.hours_required;
const CPD_STRUCTURED = MOCK_CPD_RECORD.structured_hours;
const ICPAR_PASS_RATE = ICPAR_PASS_RATE_BENCHMARK;

interface UserPrefs {
  displayName?: string;
  email?: string;
  role?: string;
  membershipId?: string;
  organisation?: string;
  cpdTarget?: number;
  cpdCompleted?: number;
}

interface ProgressReportExportProps {
  onClose: () => void;
}

export default function ProgressReportExport({ onClose }: ProgressReportExportProps) {
  const [userPrefs, setUserPrefs] = useState<UserPrefs>({});
  const [generatedDate, setGeneratedDate] = useState('');
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load user preferences from localStorage
    try {
      const stored = localStorage.getItem('taxiq-user-preferences');
      if (stored) {
        const parsed = JSON.parse(stored);
        setUserPrefs({
          displayName: parsed?.profile?.displayName || 'TaxIQ User',
          email: parsed?.profile?.email || '',
          role: parsed?.profile?.role || 'Student',
          membershipId: parsed?.profile?.membershipId || '',
          organisation: parsed?.profile?.organisation || '',
          cpdTarget: parsed?.cpdTargets?.annualTarget || CPD_REQUIRED,
          cpdCompleted: parsed?.cpdTargets?.hoursCompleted || CPD_HOURS,
        });
      }
    } catch {
      // fallback to defaults
    }
    setGeneratedDate(
      new Date().toLocaleDateString('en-RW', { year: 'numeric', month: 'long', day: 'numeric' })
    );
  }, []);

  const avgScore = Math.round(QUIZ_DATA.reduce((s, d) => s + d.score, 0) / QUIZ_DATA.length);
  const latestScore = QUIZ_DATA[QUIZ_DATA.length - 1].score;
  const scoreTrend = latestScore - QUIZ_DATA[0].score;
  const passedPapers = PAPERS_PROGRESS.filter((p) => p.status === 'passed').length;
  const inProgressPapers = PAPERS_PROGRESS.filter((p) => p.status === 'in-progress').length;
  const cpdPct = Math.round(
    ((userPrefs.cpdCompleted ?? CPD_HOURS) / (userPrefs.cpdTarget ?? CPD_REQUIRED)) * 100
  );

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* Print styles injected inline */}
      <style>{`
        @media print {
          body > * { display: none !important; }
          #progress-report-print { display: block !important; position: static !important; }
          .no-print { display: none !important; }
          @page { margin: 1.5cm; size: A4; }
        }
        #progress-report-print { font-family: 'Inter', sans-serif; }
      `}</style>

      {/* Modal overlay */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm no-print">
        <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
          {/* Modal header */}
          <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-card z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <DocumentArrowDownIcon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg text-foreground">Progress Report</h2>
                <p className="text-xs text-muted-foreground">
                  Personal CPD & Exam Progress Summary
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-muted hover:bg-muted/80 text-sm font-semibold text-foreground transition-colors"
              >
                <PrinterIcon className="w-4 h-4" />
                Print / Save PDF
              </button>
              <button
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-muted hover:bg-muted/80 flex items-center justify-center transition-colors"
              >
                <XMarkIcon className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          </div>

          {/* Report preview */}
          <div className="p-6">
            <ReportContent
              userPrefs={userPrefs}
              generatedDate={generatedDate}
              avgScore={avgScore}
              latestScore={latestScore}
              scoreTrend={scoreTrend}
              passedPapers={passedPapers}
              inProgressPapers={inProgressPapers}
              cpdPct={cpdPct}
            />
          </div>
        </div>
      </div>

      {/* Hidden print target */}
      <div id="progress-report-print" className="hidden print:block p-8">
        <ReportContent
          userPrefs={userPrefs}
          generatedDate={generatedDate}
          avgScore={avgScore}
          latestScore={latestScore}
          scoreTrend={scoreTrend}
          passedPapers={passedPapers}
          inProgressPapers={inProgressPapers}
          cpdPct={cpdPct}
        />
      </div>
    </>
  );
}

// ── Shared report content (rendered in modal + print) ────────────────────────
interface ReportContentProps {
  userPrefs: UserPrefs;
  generatedDate: string;
  avgScore: number;
  latestScore: number;
  scoreTrend: number;
  passedPapers: number;
  inProgressPapers: number;
  cpdPct: number;
}

function ReportContent({
  userPrefs,
  generatedDate,
  avgScore,
  latestScore,
  scoreTrend,
  passedPapers,
  inProgressPapers,
  cpdPct,
}: ReportContentProps) {
  const cpdCompleted = userPrefs.cpdCompleted ?? CPD_HOURS;
  const cpdTarget = userPrefs.cpdTarget ?? CPD_REQUIRED;

  return (
    <div className="space-y-6 text-foreground">
      {/* ── Header ── */}
      <div className="flex items-start justify-between border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <GlobeAltIcon className="w-6 h-6 text-primary" aria-hidden="true" />
            <span className="font-display font-extrabold text-xl text-primary">TaxIQ Africa</span>
          </div>
          <h1 className="font-display font-bold text-2xl text-foreground mt-1">
            Personal Progress Report
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            CPA Exam Preparation & CPD Compliance Summary
          </p>
        </div>
        <div className="text-right text-xs text-muted-foreground space-y-0.5">
          <p className="font-semibold text-foreground text-sm">
            {userPrefs.displayName || 'TaxIQ User'}
          </p>
          {userPrefs.email && <p>{userPrefs.email}</p>}
          {userPrefs.role && <p className="capitalize">{userPrefs.role}</p>}
          {userPrefs.membershipId && <p>Member ID: {userPrefs.membershipId}</p>}
          {userPrefs.organisation && <p>{userPrefs.organisation}</p>}
          <p className="mt-1 pt-1 border-t border-border">Generated: {generatedDate}</p>
        </div>
      </div>

      {/* ── KPI Summary Row ── */}
      <div>
        <h2 className="font-display font-bold text-base text-foreground mb-3 flex items-center gap-2">
          <TrophyIcon className="w-4 h-4 text-primary" /> Summary Overview
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            {
              label: 'Latest Quiz Score',
              value: `${latestScore}%`,
              sub: `Avg: ${avgScore}%`,
              color: latestScore >= ICPAR_PASS_RATE ? 'text-success' : 'text-danger',
            },
            {
              label: 'CPD Hours Earned',
              value: `${cpdCompleted}/${cpdTarget}h`,
              sub: `${cpdPct}% of target`,
              color: cpdPct >= 50 ? 'text-success' : 'text-danger',
            },
            {
              label: 'Papers Passed',
              value: `${passedPapers}/18`,
              sub: `${inProgressPapers} in progress`,
              color: 'text-primary dark:text-primary',
            },
            {
              label: 'Tools Used',
              value: `${CALCULATOR_HISTORY.length}`,
              sub: 'Calculator sessions',
              color: 'text-primary',
            },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-muted/40 rounded-xl p-4 border border-border">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide mb-1">
                {kpi.label}
              </p>
              <p className={`font-display font-extrabold text-2xl tabular-nums ${kpi.color}`}>
                {kpi.value}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{kpi.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Quiz Scores ── */}
      <div>
        <h2 className="font-display font-bold text-base text-foreground mb-3 flex items-center gap-2">
          <QuestionMarkCircleIcon className="w-4 h-4 text-primary" /> Quiz Score History
        </h2>
        <div className="border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b border-border">
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Session
                </th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Paper
                </th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Questions
                </th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Score
                </th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  vs Pass Rate
                </th>
              </tr>
            </thead>
            <tbody>
              {QUIZ_DATA.map((d, i) => (
                <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-2.5 text-foreground font-medium">{d.session}</td>
                  <td className="px-4 py-2.5 text-muted-foreground font-mono text-xs">{d.paper}</td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground">{d.questions}</td>
                  <td
                    className={`px-4 py-2.5 text-right font-bold tabular-nums ${d.score >= ICPAR_PASS_RATE ? 'text-success' : 'text-danger'}`}
                  >
                    {d.score}%
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right text-xs font-semibold ${d.score >= ICPAR_PASS_RATE ? 'text-success' : 'text-danger'}`}
                  >
                    {d.score >= ICPAR_PASS_RATE
                      ? `+${d.score - ICPAR_PASS_RATE}%`
                      : `${d.score - ICPAR_PASS_RATE}%`}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-muted/30 border-t border-border">
                <td colSpan={3} className="px-4 py-2.5 text-xs font-semibold text-muted-foreground">
                  Trend: {scoreTrend >= 0 ? '↑' : '↓'} {Math.abs(scoreTrend)}% from first session ·
                  ICPAR pass rate: {ICPAR_PASS_RATE}%
                </td>
                <td className="px-4 py-2.5 text-right font-bold text-foreground tabular-nums">
                  {avgScore}%
                </td>
                <td className="px-4 py-2.5 text-right text-xs text-muted-foreground">avg</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ── CPD Hours ── */}
      <div>
        <h2 className="font-display font-bold text-base text-foreground mb-3 flex items-center gap-2">
          <ClockIcon className="w-4 h-4 text-primary" /> CPD Hours Earned
        </h2>
        <div className="border border-border rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-3 gap-4 text-center">
            {[
              {
                label: 'Total Completed',
                value: `${cpdCompleted}h`,
                color: cpdPct >= 50 ? 'text-success' : 'text-danger',
              },
              { label: 'Annual Target', value: `${cpdTarget}h`, color: 'text-foreground' },
              {
                label: 'Remaining',
                value: `${Math.max(0, cpdTarget - cpdCompleted)}h`,
                color: 'text-primary dark:text-primary',
              },
            ].map((item) => (
              <div key={item.label} className="bg-muted/30 rounded-lg p-3">
                <p className={`font-display font-bold text-xl tabular-nums ${item.color}`}>
                  {item.value}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{item.label}</p>
              </div>
            ))}
          </div>
          {/* Progress bar */}
          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>Progress toward annual target</span>
              <span className="font-semibold text-foreground">{cpdPct}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-3">
              <div
                className={`h-3 rounded-full transition-all ${cpdPct >= 50 ? 'bg-green-500' : 'bg-red-500'}`}
                style={{ width: `${Math.min(100, cpdPct)}%` }}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="flex justify-between text-sm border border-border rounded-lg px-3 py-2">
              <span className="text-muted-foreground">Structured hours</span>
              <span
                className={`font-semibold ${CPD_STRUCTURED < 20 ? 'text-danger' : 'text-success'}`}
              >
                {CPD_STRUCTURED}h / 20h min
              </span>
            </div>
            <div className="flex justify-between text-sm border border-border rounded-lg px-3 py-2">
              <span className="text-muted-foreground">Unstructured hours</span>
              <span className="font-semibold text-foreground">
                {cpdCompleted - CPD_STRUCTURED}h
              </span>
            </div>
          </div>
          {cpdPct < 50 && (
            <div className="flex items-start gap-2 bg-danger/8 border border-danger/25 rounded-lg px-3 py-2 text-xs text-danger">
              <ExclamationTriangleIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="font-bold shrink-0">At Risk:</span>
              <span>
                You have completed less than 50% of your annual CPD target. Action required to
                maintain ICPAR membership compliance.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Paper Progress ── */}
      <div>
        <h2 className="font-display font-bold text-base text-foreground mb-3 flex items-center gap-2">
          <TrophyIcon className="w-4 h-4 text-primary" /> CPA Paper Progress
        </h2>
        <div className="border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b border-border">
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Code
                </th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Paper Name
                </th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Level
                </th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Score
                </th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {PAPERS_PROGRESS.map((paper, i) => {
                const statusColor =
                  paper.status === 'passed'
                    ? 'text-success'
                    : paper.status === 'in-progress'
                      ? 'text-primary'
                      : 'text-muted-foreground';
                const statusLabel =
                  paper.status === 'passed'
                    ? 'Passed'
                    : paper.status === 'in-progress'
                      ? 'In Progress'
                      : 'Not Started';
                return (
                  <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                      {paper.code}
                    </td>
                    <td className="px-4 py-2.5 text-foreground">{paper.name}</td>
                    <td className="px-4 py-2.5 text-muted-foreground text-xs">{paper.level}</td>
                    <td className="px-4 py-2.5 text-right font-bold tabular-nums">
                      {paper.score !== null ? (
                        <span className={paper.score >= 50 ? 'text-success' : 'text-danger'}>
                          {paper.score}%
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className={`px-4 py-2.5 text-right text-xs font-semibold ${statusColor}`}>
                      {statusLabel}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-muted/30 border-t border-border">
                <td colSpan={5} className="px-4 py-2.5 text-xs text-muted-foreground">
                  {passedPapers} passed · {inProgressPapers} in progress ·{' '}
                  {PAPERS_PROGRESS.length - passedPapers - inProgressPapers} not started · Total: 18
                  CPA papers
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ── Calculator Usage History ── */}
      <div>
        <h2 className="font-display font-bold text-base text-foreground mb-3 flex items-center gap-2">
          <CalculatorIcon className="w-4 h-4 inline-block -mt-1 mr-1" aria-hidden="true" />{' '}
          Calculator Usage History
        </h2>
        <div className="border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b border-border">
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Tool
                </th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Date
                </th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Input Summary
                </th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Result
                </th>
              </tr>
            </thead>
            <tbody>
              {CALCULATOR_HISTORY.map((entry, i) => (
                <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-2.5 font-semibold text-foreground">{entry.tool}</td>
                  <td className="px-4 py-2.5 text-muted-foreground text-xs">{entry.date}</td>
                  <td className="px-4 py-2.5 text-muted-foreground text-xs">{entry.detail}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold text-primary">
                    {entry.result}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Footer ── */}
      <div className="border-t border-border pt-4 flex items-center justify-between text-xs text-muted-foreground">
        <span>TaxIQ Africa · Personal Progress Report · {generatedDate}</span>
        <span>Confidential — For personal use only</span>
      </div>
    </div>
  );
}
