import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne } from '@/lib/db/client';
import { getPlatformSettings, type PlatformSettings } from './settings';

/**
 * Dashboard reads.
 *
 * QUERY BUDGET: 7, all issued in parallel from getDashboard(). There is no
 * per-row follow-up anywhere — paper codes, tool names and the rest are joined
 * in, not fetched in a loop. Adding a query here should be a deliberate act.
 *
 * Every shape below is chosen to match what the existing recharts components
 * already consume, so the charts themselves need no changes. Where the database
 * cannot produce the shape directly (the CPD radial pair, the quiz date label),
 * it is adapted HERE — never in the chart component.
 */

// ─── Shapes the UI already expects ──────────────────────────────────────────

/** DashboardQuizChart: { session, score, questions, paper }. */
export interface QuizPoint {
  session: string;
  score: number;
  questions: number;
  paper: string;
}

/** DashboardCpdChart radial pair + the numbers around it. */
export interface CpdSummary {
  hoursCompleted: number;
  hoursRequired: number;
  structuredHours: number;
  structuredMin: number;
  unstructuredHours: number;
  isAtRisk: boolean;
  /** Exactly the two-element array RadialBarChart is given today. */
  chartData: { name: string; value: number; fill: string }[];
}

export interface PaperProgressItem {
  paperCode: string;
  paperName: string;
  level: string;
  status: 'passed' | 'in-progress' | 'not-started';
  scorePct: number | null;
  sittingDate: string | null;
}

export interface ActivityItem {
  id: number;
  activityType: 'quiz' | 'tool' | 'study' | 'achievement' | 'paper';
  title: string;
  detail: string | null;
  occurredAt: string;
}

export interface RecentToolItem {
  toolCode: string;
  toolName: string;
  category: string;
  href: string | null;
  useCount: number;
  lastUsedAt: string;
}

export interface EventItem {
  id: number;
  name: string;
  eventDate: string;
  cpdHours: number;
  eventType: 'CPD' | 'Deadline' | 'Exam' | 'Workshop';
  isUrgent: boolean;
  description: string | null;
}

export interface DashboardData {
  settings: PlatformSettings;
  cpd: CpdSummary | null;
  quizSessions: QuizPoint[];
  paperProgress: PaperProgressItem[];
  activity: ActivityItem[];
  recentTools: RecentToolItem[];
  events: EventItem[];
  kpis: {
    quizAverage: number | null;
    papersPassed: number;
    papersTotal: number;
    toolsUsed: number;
    daysToExam: number | null;
  };
}

// ─── Row types ──────────────────────────────────────────────────────────────

interface CpdRow extends RowDataPacket {
  hours_completed: string;
  hours_required: string;
  structured_hours: string;
  structured_hours_min: string;
  unstructured_hours: string;
  is_at_risk: number;
}
interface AttemptRow extends RowDataPacket {
  submitted_at: Date | null;
  created_at: Date;
  score_pct: string | null;
  questions_total: number;
  paper_code: string | null;
  paper_name: string;
}
interface ProgressRow extends RowDataPacket {
  paper_code: string | null;
  paper_name: string;
  level_name: string;
  status: string;
  score_pct: string | null;
  sitting_date: Date | null;
}
interface ActivityRow extends RowDataPacket {
  id: number;
  activity_type: string;
  title: string;
  detail: string | null;
  occurred_at: Date;
}
interface ToolUsageRow extends RowDataPacket {
  code: string;
  name: string;
  category: string;
  href: string | null;
  use_count: number;
  last_used_at: Date;
}
interface EventRow extends RowDataPacket {
  id: number;
  name: string;
  event_date: Date;
  cpd_hours: string;
  event_type: string;
  is_urgent: number;
  description: string | null;
}

const num = (v: string | null): number => (v === null ? 0 : Number(v));
const dayMonth = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/**
 * Everything the dashboard renders, in 7 parallel queries.
 *
 * Callable directly from a Server Component (no HTTP hop) and from
 * /api/dashboard for client refreshes.
 */
export async function getDashboard(userId: number): Promise<DashboardData> {
  const year = new Date().getUTCFullYear();

  const [settings, cpdRow, attemptRows, progressRows, activityRows, toolRows, eventRows] =
    await Promise.all([
      // 1
      getPlatformSettings(),
      // 2 — CPD for the current year
      queryOne<CpdRow>(
        `SELECT hours_completed, hours_required, structured_hours,
                structured_hours_min, unstructured_hours, is_at_risk
           FROM cpd_records WHERE user_id = ? AND year = ? LIMIT 1`,
        [userId, year]
      ),
      // 3 — last 8 submitted attempts, paper joined in
      query<AttemptRow>(
        `SELECT a.submitted_at, a.created_at, a.score_pct, a.questions_total,
                pa.paper_code, pa.name AS paper_name
           FROM attempts a
           JOIN paper_areas pa ON pa.id = a.paper_area_id
          WHERE a.user_id = ? AND a.submitted_at IS NOT NULL
          ORDER BY a.submitted_at ASC
          LIMIT 8`,
        [userId]
      ),
      // 4 — paper progress, paper + level joined in
      query<ProgressRow>(
        `SELECT pa.paper_code, pa.name AS paper_name, el.name AS level_name,
                up.status, up.score_pct, up.sitting_date
           FROM user_progress up
           JOIN paper_areas pa ON pa.id = up.paper_area_id
           JOIN exam_levels el ON el.id = pa.level_id
          WHERE up.user_id = ?
          ORDER BY el.sort_order, pa.sort_order`,
        [userId]
      ),
      // 5 — recent activity
      query<ActivityRow>(
        `SELECT id, activity_type, title, detail, occurred_at
           FROM activity_feed
          WHERE user_id = ?
          ORDER BY occurred_at DESC
          LIMIT 7`,
        [userId]
      ),
      // 6 — recently used tools, tool metadata joined in
      query<ToolUsageRow>(
        `SELECT t.code, t.name, t.category, t.href, tu.use_count, tu.last_used_at
           FROM tool_usage tu
           JOIN tools t ON t.id = tu.tool_id
          WHERE tu.user_id = ? AND t.is_active = TRUE
          ORDER BY tu.last_used_at DESC
          LIMIT 5`,
        [userId]
      ),
      // 7 — upcoming events (global, not per-user)
      query<EventRow>(
        `SELECT id, name, event_date, cpd_hours, event_type, is_urgent, description
           FROM events
          WHERE event_date >= CURDATE()
          ORDER BY event_date ASC
          LIMIT 5`,
        []
      ),
    ]);

  // CPD — adapt to the exact radial pair the chart already consumes.
  let cpd: CpdSummary | null = null;
  if (cpdRow) {
    const completed = num(cpdRow.hours_completed);
    const required = num(cpdRow.hours_required) || settings.cpdAnnualRequired;
    const pct = required > 0 ? (completed / required) * 100 : 0;
    cpd = {
      hoursCompleted: completed,
      hoursRequired: required,
      structuredHours: num(cpdRow.structured_hours),
      structuredMin: num(cpdRow.structured_hours_min) || settings.cpdStructuredMin,
      unstructuredHours: num(cpdRow.unstructured_hours),
      isAtRisk: cpdRow.is_at_risk === 1,
      chartData: [
        { name: 'Required', value: 100, fill: 'var(--muted)' },
        { name: 'Completed', value: pct, fill: 'var(--primary)' },
      ],
    };
  }

  const quizSessions: QuizPoint[] = attemptRows.map((r) => ({
    session: dayMonth(r.submitted_at ?? r.created_at),
    score: Math.round(num(r.score_pct)),
    questions: r.questions_total,
    paper: r.paper_code ?? r.paper_name,
  }));

  const paperProgress: PaperProgressItem[] = progressRows.map((r) => ({
    paperCode: r.paper_code ?? '—',
    paperName: r.paper_name,
    level: r.level_name,
    status: r.status as PaperProgressItem['status'],
    scorePct: r.score_pct === null ? null : Math.round(num(r.score_pct)),
    sittingDate: r.sitting_date ? r.sitting_date.toISOString().slice(0, 10) : null,
  }));

  const examDate = new Date(settings.icparDecExamDate);
  const daysToExam = Number.isNaN(examDate.getTime())
    ? null
    : Math.ceil((examDate.getTime() - Date.now()) / 86_400_000);

  return {
    settings,
    cpd,
    quizSessions,
    paperProgress,
    activity: activityRows.map((r) => ({
      id: r.id,
      activityType: r.activity_type as ActivityItem['activityType'],
      title: r.title,
      detail: r.detail,
      occurredAt: r.occurred_at.toISOString(),
    })),
    recentTools: toolRows.map((r) => ({
      toolCode: r.code,
      toolName: r.name,
      category: r.category,
      href: r.href,
      useCount: r.use_count,
      lastUsedAt: r.last_used_at.toISOString(),
    })),
    events: eventRows.map((r) => ({
      id: r.id,
      name: r.name,
      eventDate: r.event_date.toISOString().slice(0, 10),
      cpdHours: num(r.cpd_hours),
      eventType: r.event_type as EventItem['eventType'],
      isUrgent: r.is_urgent === 1,
      description: r.description,
    })),
    kpis: {
      quizAverage: quizSessions.length
        ? Math.round(quizSessions.reduce((s, q) => s + q.score, 0) / quizSessions.length)
        : null,
      papersPassed: paperProgress.filter((p) => p.status === 'passed').length,
      papersTotal: paperProgress.length,
      toolsUsed: toolRows.length,
      daysToExam: daysToExam !== null && daysToExam >= 0 ? daysToExam : null,
    },
  };
}
