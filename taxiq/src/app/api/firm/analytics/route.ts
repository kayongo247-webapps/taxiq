import { NextResponse } from 'next/server';
import { toErrorResponse, NO_STORE } from '@/lib/api/handler';
import { FirmScope } from '@/lib/firm/scope';
import { getFirmAnalytics } from '@/lib/firm/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/firm/analytics — real usage for the caller's own firm.
 * Authorization: any Active member. Numbers are computed from tool_usage,
 * attempts and cpd_records for THIS firm's members only — see
 * lib/firm/data.ts's getFirmAnalytics for the lazy-materialisation design.
 */
export async function GET() {
  try {
    const scope = await FirmScope.fromSession();
    const analytics = await getFirmAnalytics(scope);
    return NextResponse.json(analytics, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
