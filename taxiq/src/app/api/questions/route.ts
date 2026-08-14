import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { handleAuthError, apiError, NO_STORE } from '@/lib/auth/http';
import { getQuestionsForPractice } from '@/lib/data/questions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/questions?paper_area_id=&limit=
 *
 * Returns questions and options WITHOUT correctness. This is the payload the
 * leakage test inspects — see lib/data/questions.ts's getQuestionsForPractice
 * for the guarantee that is_correct is never in this SELECT's column list.
 *
 * Authenticated because the bank is a paid asset even in its pilot-scale
 * form; a signed-out request gets 401 same as any other Phase 4 gate.
 *
 * Written against requireSession() + apiError directly rather than the
 * authedGet() wrapper because query-string validation failures need to be
 * plain 400s, and authedGet's error mapping (lib/api/handler.ts) only
 * recognises AuthorizationError/CsrfError/ZodError — a bare thrown Error
 * there falls through to a 500, which is the wrong status for "you sent a
 * bad query parameter."
 */
export async function GET(request: Request) {
  try {
    await requireSession();

    const { searchParams } = new URL(request.url);

    const paperAreaIdRaw = searchParams.get('paper_area_id');
    let paperAreaId: number | undefined;
    if (paperAreaIdRaw !== null) {
      paperAreaId = Number(paperAreaIdRaw);
      if (!Number.isInteger(paperAreaId) || paperAreaId <= 0) {
        return apiError(400, 'paper_area_id must be a positive integer', NO_STORE);
      }
    }

    const limitRaw = searchParams.get('limit');
    let limit: number | undefined;
    if (limitRaw !== null) {
      limit = Number(limitRaw);
      if (!Number.isInteger(limit) || limit <= 0) {
        return apiError(400, 'limit must be a positive integer', NO_STORE);
      }
    }

    const questions = await getQuestionsForPractice({ paperAreaId, limit });
    return NextResponse.json(
      { questions, count: questions.length },
      { status: 200, headers: NO_STORE }
    );
  } catch (err) {
    return handleAuthError(err);
  }
}
