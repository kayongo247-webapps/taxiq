import { NextResponse } from 'next/server';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { requireSuperAdmin } from '@/lib/auth/superAdmin';
import { getRevisionDiff } from '@/lib/admin/questions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/questions/:id/diff?from=N&to=M — before/after snapshots.
 * `to` omitted compares revision N against the LIVE current row. Super Admin,
 * read-only.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin();
    const { id } = await params;
    const questionId = Number(id);
    if (!Number.isInteger(questionId) || questionId <= 0)
      return jsonError(400, 'Invalid question id');

    const url = new URL(request.url);
    const from = Number(url.searchParams.get('from'));
    const toParam = url.searchParams.get('to');
    if (!Number.isInteger(from) || from <= 0) return jsonError(400, 'Invalid "from" version');

    const diff = await getRevisionDiff(questionId, from, toParam ? Number(toParam) : undefined);
    return NextResponse.json(diff, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
