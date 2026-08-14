import { NextResponse } from 'next/server';
import { toErrorResponse, NO_STORE } from '@/lib/api/handler';
import { requireSuperAdmin } from '@/lib/auth/superAdmin';
import { listReviewQueue, type QuestionStatus } from '@/lib/admin/questions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_STATUS = new Set(['draft', 'reviewed', 'published', 'retired']);

/**
 * GET /api/admin/questions — the review queue, paginated and filterable.
 * Authorization: Super Admin. Read-only, so no step-up re-auth (rule g scopes
 * elevation to destructive actions; browsing the queue is not one).
 */
export async function GET(request: Request) {
  try {
    await requireSuperAdmin();

    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const paperAreaId = url.searchParams.get('paperAreaId');
    const search = url.searchParams.get('search');
    const page = url.searchParams.get('page');
    const pageSize = url.searchParams.get('pageSize');

    const result = await listReviewQueue({
      status: status && VALID_STATUS.has(status) ? (status as QuestionStatus) : undefined,
      paperAreaId: paperAreaId ? Number(paperAreaId) : undefined,
      search: search ?? undefined,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });

    return NextResponse.json(result, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
