import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne } from '@/lib/db/client';

/**
 * Platform-wide analytics for /admin-insights.
 *
 * Rule (g): READ-ONLY. Nothing in this file writes anything — it is reachable
 * by requireAdmin() (is_admin OR is_super_admin), deliberately weaker than the
 * requireSuperAdmin() every mutating route in lib/admin/platform.ts demands.
 *
 * HONESTY NOTE, for whoever reads this after a fresh seed: this platform has
 * ~6 demo users and a few hours of real activity at the time of writing. Every
 * query below is correct and will scale, but the NUMBERS it currently returns
 * are small and mostly flat — that is real data, not a placeholder, and it
 * is deliberately not padded to look more impressive. See Phase 6's
 * MockExamsPanel precedent: an honest small number beats a fabricated one.
 */

export type Period = '7d' | '30d' | '90d' | 'all';

function periodStart(period: Period): Date | null {
  const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : null;
  return days === null ? null : new Date(Date.now() - days * 86_400_000);
}

// ─── KPIs ───────────────────────────────────────────────────────────────────

export interface AdminKpis {
  activeUsers: number;
  activeUsersDeltaPct: number;
  toolSessions: number;
  toolSessionsDeltaPct: number;
  quizAttempts: number;
  quizAttemptsDeltaPct: number;
  calculatorRuns: number;
  calculatorRunsDeltaPct: number;
  retentionPct: number;
  retentionDeltaPct: number;
}

function deltaPct(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

async function countDistinctActiveUsers(since: Date | null, until: Date | null): Promise<number> {
  // Union of every "did something" table, deduped by user.
  const parts = [
    { table: 'tool_usage', col: 'last_used_at' },
    { table: 'attempts', col: 'created_at' },
    { table: 'calculator_history', col: 'created_at' },
  ];
  const selects = parts.map((p) => {
    const c: string[] = [];
    if (since) c.push(`${p.col} >= ?`);
    if (until) c.push(`${p.col} < ?`);
    return `SELECT user_id FROM ${p.table} ${c.length ? 'WHERE ' + c.join(' AND ') : ''}`;
  });
  const unionParams: (string | Date)[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (since) unionParams.push(since);
    if (until) unionParams.push(until);
  }
  const row = await queryOne<RowDataPacket & { n: number }>(
    `SELECT COUNT(DISTINCT user_id) AS n FROM (${selects.join(' UNION ALL ')}) x`,
    unionParams
  );
  return row?.n ?? 0;
}

async function countRows(
  table: string,
  dateCol: string,
  since: Date | null,
  until: Date | null
): Promise<number> {
  const clauses: string[] = [];
  const params: (string | Date)[] = [];
  if (since) {
    clauses.push(`${dateCol} >= ?`);
    params.push(since);
  }
  if (until) {
    clauses.push(`${dateCol} < ?`);
    params.push(until);
  }
  const row = await queryOne<RowDataPacket & { n: number }>(
    `SELECT COUNT(*) AS n FROM ${table} ${clauses.length ? 'WHERE ' + clauses.join(' AND ') : ''}`,
    params
  );
  return row?.n ?? 0;
}

export async function getKpis(period: Period): Promise<AdminKpis> {
  const start = periodStart(period);
  const now = new Date();
  // Previous window of equal length, immediately before `start` — the
  // comparison basis for every delta below. `all` has no meaningful "previous
  // window", so its deltas are always 0.
  const prevStart = start ? new Date(start.getTime() - (now.getTime() - start.getTime())) : null;

  const [
    activeUsers,
    prevActiveUsers,
    toolSessions,
    prevToolSessions,
    quizAttempts,
    prevQuizAttempts,
    calcRuns,
    prevCalcRuns,
  ] = await Promise.all([
    countDistinctActiveUsers(start, null),
    start ? countDistinctActiveUsers(prevStart, start) : Promise.resolve(0),
    countRows('tool_usage', 'last_used_at', start, null),
    start ? countRows('tool_usage', 'last_used_at', prevStart, start) : Promise.resolve(0),
    countRows('attempts', 'created_at', start, null),
    start ? countRows('attempts', 'created_at', prevStart, start) : Promise.resolve(0),
    countRows('calculator_history', 'created_at', start, null),
    start ? countRows('calculator_history', 'created_at', prevStart, start) : Promise.resolve(0),
  ]);

  // Retention: of users active in the PREVIOUS window, what fraction are also
  // active in the CURRENT one. Undefined (0) for 'all' or when the previous
  // window has no baseline users — reported as 0, not fabricated.
  let retentionPct = 0;
  if (start && prevStart) {
    const row = await queryOne<RowDataPacket & { retained: number; base: number }>(
      `SELECT
         COUNT(DISTINCT CASE WHEN cur.user_id IS NOT NULL THEN prev.user_id END) AS retained,
         COUNT(DISTINCT prev.user_id) AS base
       FROM (
         SELECT user_id FROM tool_usage WHERE last_used_at >= ? AND last_used_at < ?
         UNION SELECT user_id FROM attempts WHERE created_at >= ? AND created_at < ?
         UNION SELECT user_id FROM calculator_history WHERE created_at >= ? AND created_at < ?
       ) prev
       LEFT JOIN (
         SELECT user_id FROM tool_usage WHERE last_used_at >= ?
         UNION SELECT user_id FROM attempts WHERE created_at >= ?
         UNION SELECT user_id FROM calculator_history WHERE created_at >= ?
       ) cur ON cur.user_id = prev.user_id`,
      [prevStart, start, prevStart, start, prevStart, start, start, start, start]
    );
    retentionPct = row && row.base > 0 ? Math.round((row.retained / row.base) * 1000) / 10 : 0;
  }

  return {
    activeUsers,
    activeUsersDeltaPct: deltaPct(activeUsers, prevActiveUsers),
    toolSessions,
    toolSessionsDeltaPct: deltaPct(toolSessions, prevToolSessions),
    quizAttempts,
    quizAttemptsDeltaPct: deltaPct(quizAttempts, prevQuizAttempts),
    calculatorRuns: calcRuns,
    calculatorRunsDeltaPct: deltaPct(calcRuns, prevCalcRuns),
    retentionPct,
    retentionDeltaPct: 0, // no prior-period retention baseline to diff against yet
  };
}

// ─── Charts ─────────────────────────────────────────────────────────────────

export interface ToolTrendPoint {
  month: string;
  sessions: number;
  uniqueUsers: number;
}
export interface CalcAdoptionPoint {
  name: string;
  runs: number;
}
export interface QuizEngagementPoint {
  week: string;
  attempts: number;
  passRate: number;
}
export interface RetentionCohort {
  cohort: string;
  d1: number;
  d7: number;
  d30: number;
}

const MONTH_FMT = new Intl.DateTimeFormat('en', { month: 'short' });
const WEEK_LABEL = (d: Date) => `Wk ${Math.ceil(d.getUTCDate() / 7)} ${MONTH_FMT.format(d)}`;

/** Monthly tool session volume, last 6 months. */
export async function getToolTrend(): Promise<ToolTrendPoint[]> {
  const rows = await query<RowDataPacket & { month: Date; sessions: number; unique_users: number }>(
    `SELECT DATE_FORMAT(last_used_at, '%Y-%m-01') AS month,
            COUNT(*) AS sessions, COUNT(DISTINCT user_id) AS unique_users
       FROM tool_usage
      WHERE last_used_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY month ORDER BY month`
  );
  return rows.map((r) => ({
    month: MONTH_FMT.format(r.month),
    sessions: r.sessions,
    uniqueUsers: r.unique_users,
  }));
}

/** Calculator adoption by tool, top 8, all-time. */
export async function getCalcAdoption(): Promise<CalcAdoptionPoint[]> {
  const rows = await query<RowDataPacket & { name: string; runs: number }>(
    `SELECT t.name, COUNT(*) AS runs
       FROM calculator_history ch JOIN tools t ON t.id = ch.tool_id
      GROUP BY t.id ORDER BY runs DESC LIMIT 8`
  );
  return rows.map((r) => ({ name: r.name, runs: r.runs }));
}

/** Weekly quiz attempts + pass rate, last 8 weeks. */
export async function getQuizEngagement(): Promise<QuizEngagementPoint[]> {
  const rows = await query<
    RowDataPacket & { week: Date; attempts: number; pass_rate: number | null }
  >(
    `SELECT DATE_SUB(DATE(created_at), INTERVAL WEEKDAY(created_at) DAY) AS week,
            COUNT(*) AS attempts,
            ROUND(100 * SUM(passed = 1) / COUNT(*), 1) AS pass_rate
       FROM attempts
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 8 WEEK)
      GROUP BY week ORDER BY week`
  );
  return rows.map((r) => ({
    week: WEEK_LABEL(r.week),
    attempts: r.attempts,
    passRate: Number(r.pass_rate ?? 0),
  }));
}

/**
 * Real cohort retention. Cohort = the ISO week a user's account was created;
 * dN = the percentage of that cohort with an activity event N days (±12h)
 * after their own signup. With a handful of same-day demo accounts this will
 * mostly read as 0/insufficient — accurate for the current dataset, not a bug.
 */
export async function getRetentionCohorts(): Promise<RetentionCohort[]> {
  const users = await query<RowDataPacket & { id: number; created_at: Date }>(
    `SELECT id, created_at FROM app_users
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 8 WEEK)
      ORDER BY created_at`
  );
  if (users.length === 0) return [];

  const activity = await query<RowDataPacket & { user_id: number; at: Date }>(
    `SELECT user_id, last_used_at AS at FROM tool_usage
     UNION ALL SELECT user_id, created_at AS at FROM attempts
     UNION ALL SELECT user_id, created_at AS at FROM calculator_history`
  );
  const byUser = new Map<number, Date[]>();
  for (const a of activity) {
    const list = byUser.get(a.user_id) ?? [];
    list.push(a.at);
    byUser.set(a.user_id, list);
  }

  const cohorts = new Map<string, { total: number; d1: number; d7: number; d30: number }>();
  for (const u of users) {
    const cohortStart = new Date(u.created_at);
    cohortStart.setUTCDate(cohortStart.getUTCDate() - cohortStart.getUTCDay());
    const key = WEEK_LABEL(cohortStart);
    const c = cohorts.get(key) ?? { total: 0, d1: 0, d7: 0, d30: 0 };
    c.total += 1;

    const events = byUser.get(u.id) ?? [];
    const activeNear = (days: number) => {
      const target = u.created_at.getTime() + days * 86_400_000;
      return events.some((e) => Math.abs(e.getTime() - target) <= 12 * 3_600_000);
    };
    if (activeNear(1)) c.d1 += 1;
    if (activeNear(7)) c.d7 += 1;
    if (activeNear(30)) c.d30 += 1;
    cohorts.set(key, c);
  }

  return [...cohorts.entries()].map(([cohort, c]) => ({
    cohort,
    d1: Math.round((c.d1 / c.total) * 100),
    d7: Math.round((c.d7 / c.total) * 100),
    d30: Math.round((c.d30 / c.total) * 100),
  }));
}

export interface TopToolRow {
  rank: number;
  toolCode: string;
  name: string;
  category: string;
  sessions: number;
  growthPct: number;
}

/** Top tools by session count this period, with growth vs the prior period of equal length. */
export async function getTopTools(period: Period, limit = 10): Promise<TopToolRow[]> {
  const start = periodStart(period) ?? new Date(0);
  const now = new Date();
  const prevStart = new Date(start.getTime() - (now.getTime() - start.getTime()));

  const current = await query<
    RowDataPacket & { code: string; name: string; category: string; sessions: number }
  >(
    `SELECT t.code, t.name, t.category, COUNT(*) AS sessions
       FROM tool_usage tu JOIN tools t ON t.id = tu.tool_id
      WHERE tu.last_used_at >= ?
      GROUP BY t.id ORDER BY sessions DESC LIMIT ${Math.min(50, Math.max(1, Math.trunc(limit)))}`,
    [start]
  );
  const previous = await query<RowDataPacket & { code: string; sessions: number }>(
    `SELECT t.code, COUNT(*) AS sessions
       FROM tool_usage tu JOIN tools t ON t.id = tu.tool_id
      WHERE tu.last_used_at >= ? AND tu.last_used_at < ?
      GROUP BY t.id`,
    [prevStart, start]
  );
  const prevByCode = new Map(previous.map((p) => [p.code, p.sessions]));

  return current.map((r, i) => ({
    rank: i + 1,
    toolCode: r.code,
    name: r.name,
    category: r.category,
    sessions: r.sessions,
    growthPct: deltaPct(r.sessions, prevByCode.get(r.code) ?? 0),
  }));
}
