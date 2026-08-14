import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { requireSuperAdmin } from '@/lib/auth/superAdmin';
import { bulkImportQuestions } from '@/lib/admin/questions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const OptionSchema = z.object({
  label: z.enum(['A', 'B', 'C', 'D']),
  text: z.string().min(1),
  isCorrect: z.boolean(),
});
const RowSchema = z
  .object({
    paperCode: z.string().min(1),
    topic: z.string().nullable().default(null),
    difficulty: z.enum(['easy', 'standard', 'hard']).default('standard'),
    questionText: z.string().min(1),
    explanationText: z.string().nullable().default(null),
    sourceType: z.enum(['original', 'adapted', 'past_paper']).default('original'),
    sourceNote: z.string().nullable().default(null),
    options: z.array(OptionSchema).length(4),
  })
  .strict();
const Body = z.object({ items: z.array(RowSchema).min(1).max(500) }).strict();

/**
 * POST /api/admin/questions/import — bulk import as drafts.
 * Super Admin. No step-up: everything lands as `draft`, invisible to any real
 * candidate until it separately passes review AND an elevated publish.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return jsonError(400, 'Expected a JSON body');
    }
    const input = Body.parse(raw);

    const admin = await requireSuperAdmin();
    const result = await bulkImportQuestions(admin.id, input.items);

    return NextResponse.json(result, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
