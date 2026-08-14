'use client';
import React, { useState } from 'react';
import DashboardKpis from './DashboardKpis';
import DashboardExamCountdown from './DashboardExamCountdown';
import DashboardCpdChart from './DashboardCpdChart';
import DashboardQuizChart from './DashboardQuizChart';
import DashboardPaperProgress from './DashboardPaperProgress';
import DashboardRecentTools from './DashboardRecentTools';
import DashboardUpcomingEvents from './DashboardUpcomingEvents';
import DashboardActivityFeed from './DashboardActivityFeed';
import dynamic from 'next/dynamic';
import { DocumentArrowDownIcon, SparklesIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import type { DashboardData } from '@/lib/data/dashboard';
import type { UserRole } from '@/lib/auth/access';

const ProgressReportExport = dynamic(() => import('@/components/ProgressReportExport'), {
  ssr: false,
});

/**
 * Client shell for the dashboard.
 *
 * Still a Client Component because of the export modal, but it no longer READS
 * any data — everything arrives as props from the Server Component, already
 * fetched from MySQL. It also no longer calls useAccessControl: the role comes
 * from the server session, which is authoritative and saves a round trip.
 *
 * The duplicate <h1>My Dashboard</h1> that used to live here was removed — the
 * page renders one heading, server-side, with the real user's name.
 */
export default function DashboardClient({ data, role }: { data: DashboardData; role: UserRole }) {
  const [showReport, setShowReport] = useState(false);
  const isFree = role === 'free';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Track your CPA progress, CPD hours, and exam readiness
        </p>
        <button
          onClick={() => setShowReport(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-accent transition-colors text-sm font-semibold shadow-sm"
        >
          <DocumentArrowDownIcon className="w-4 h-4" />
          Export Progress Report
        </button>
      </div>

      {isFree && (
        <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl border border-amber-500/30 bg-amber-500/5">
          <div className="flex items-center gap-3">
            <SparklesIcon className="w-5 h-5 text-amber-400 shrink-0" />
            <p className="text-sm text-foreground">
              <span className="font-semibold">You&apos;re on the Free plan.</span>{' '}
              <span className="text-muted-foreground">
                A paid plan adds Mock Exams, Downloads, Country Compare, and more.
              </span>
            </p>
          </div>
          <Link
            href="/upgrade"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-foreground text-xs font-semibold hover:bg-amber-400 transition-colors shrink-0"
          >
            Upgrade
          </Link>
        </div>
      )}

      <DashboardKpis kpis={data.kpis} cpd={data.cpd} />

      <div className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <DashboardExamCountdown examDate={data.settings.icparDecExamDate} />
          <DashboardQuizChart
            sessions={data.quizSessions}
            passRateBenchmark={data.settings.icparPassRateBenchmark}
          />
          <DashboardPaperProgress papers={data.paperProgress} />
        </div>
        <div className="flex flex-col gap-6">
          <DashboardCpdChart cpd={data.cpd} />
          <DashboardUpcomingEvents events={data.events} />
          <DashboardRecentTools tools={data.recentTools} />
        </div>
      </div>

      <DashboardActivityFeed items={data.activity} />

      {showReport && <ProgressReportExport onClose={() => setShowReport(false)} />}
    </div>
  );
}
