import { NextResponse } from 'next/server';
import { toErrorResponse, NO_STORE } from '@/lib/api/handler';
import { requireAdmin } from '@/lib/auth/session';
import {
  getKpis,
  getToolTrend,
  getCalcAdoption,
  getQuizEngagement,
  getRetentionCohorts,
  getTopTools,
  type Period,
} from '@/lib/admin/insights';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_PERIODS: Period[] = ['7d', '30d', '90d', 'all'];

/**
 * GET /api/admin/insights — everything AdminInsightsClient renders, in one
 * call. Authorization: requireAdmin() — is_admin OR is_super_admin (rule g:
 * this screen is read-only, so it does NOT require the stronger
 * requireSuperAdmin, unlike every /api/admin/* mutation).
 */
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const url = new URL(request.url);
    const raw = url.searchParams.get('period');
    const period: Period = VALID_PERIODS.includes(raw as Period) ? (raw as Period) : '30d';

    const [kpis, toolTrend, calcAdoption, quizEngagement, retention, topTools] = await Promise.all([
      getKpis(period),
      getToolTrend(),
      getCalcAdoption(),
      getQuizEngagement(),
      getRetentionCohorts(),
      getTopTools(period),
    ]);

    return NextResponse.json(
      { period, kpis, toolTrend, calcAdoption, quizEngagement, retention, topTools },
      { status: 200, headers: NO_STORE }
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
