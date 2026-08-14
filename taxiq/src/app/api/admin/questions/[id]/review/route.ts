import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { requireSuperAdmin } from '@/lib/auth/superAdmin';
import { reviewQuestion } from '@/lib/admin/questions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z
  .object({
    decision: z.enum(['approved', 'rejected', 'needs_changes']),
    notes: z.string().max(2000).nullable().optional(),
  })
  .strict();

/**
 * POST /api/admin/questions/:id/review — record a review decision.
 * Super Admin. No step-up: approving only reaches 'reviewed', not live; a
 * mistaken approval is caught at the publish step, which IS gated.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    const questionId = Number(id);
    if (!Number.isInteger(questionId) || questionId <= 0)
      return jsonError(400, 'Invalid question id');

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return jsonError(400, 'Expected a JSON body');
    }
    const input = Body.parse(raw);

    const admin = await requireSuperAdmin();
    await reviewQuestion(admin.id, questionId, input.decision, input.notes ?? null);

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
