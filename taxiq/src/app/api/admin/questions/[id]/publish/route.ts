import { NextResponse } from 'next/server';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { requireElevatedSuperAdmin } from '@/lib/auth/superAdmin';
import { publishQuestion } from '@/lib/admin/questions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/questions/:id/publish — the one step that makes content
 * live for real candidates. Requires step-up re-auth (rule g,
 * `question_publish` is one of the four DESTRUCTIVE_ACTION_KINDS): this is
 * the point where a mistake reaches every user of the exam-prep hub.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    const questionId = Number(id);
    if (!Number.isInteger(questionId) || questionId <= 0)
      return jsonError(400, 'Invalid question id');

    const admin = await requireElevatedSuperAdmin();
    await publishQuestion(admin.id, questionId);

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
