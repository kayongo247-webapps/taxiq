import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { requireSuperAdmin } from '@/lib/auth/superAdmin';
import { getQuestionDetail, updateQuestionContent } from '@/lib/admin/questions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const OptionPatch = z.object({
  label: z.enum(['A', 'B', 'C', 'D']),
  text: z.string().min(1),
  isCorrect: z.boolean(),
});
const PatchBody = z
  .object({
    questionText: z.string().min(1).optional(),
    explanationText: z.string().nullable().optional(),
    topic: z.string().nullable().optional(),
    difficulty: z.enum(['easy', 'standard', 'hard']).optional(),
    options: z.array(OptionPatch).length(4).optional(),
  })
  .strict();

/** GET /api/admin/questions/:id — full detail + revision list. Super Admin, read-only. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin();
    const { id } = await params;
    const questionId = Number(id);
    if (!Number.isInteger(questionId) || questionId <= 0)
      return jsonError(400, 'Invalid question id');

    const detail = await getQuestionDetail(questionId);
    return NextResponse.json(detail, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PATCH /api/admin/questions/:id — edit content. Demotes to draft (see
 * lib/admin/questions.ts). No step-up re-auth: the result is still a draft,
 * fully reversible, and audited — not one of the four destructive kinds.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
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
    const input = PatchBody.parse(raw);

    const admin = await requireSuperAdmin();
    await updateQuestionContent(admin.id, questionId, input);

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
