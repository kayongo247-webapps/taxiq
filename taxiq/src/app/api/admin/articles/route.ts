import { NextResponse } from 'next/server';
import { toErrorResponse, NO_STORE } from '@/lib/api/handler';
import { requireSuperAdmin } from '@/lib/auth/superAdmin';
import { listArticlesForAdmin } from '@/lib/admin/articles';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/articles — every article (draft + published), for the Super
 * Admin list. Read-only, so no step-up re-auth (rule g scopes elevation to
 * mutations — same reasoning as /api/admin/questions).
 */
export async function GET() {
  try {
    await requireSuperAdmin();
    const articles = await listArticlesForAdmin();
    return NextResponse.json({ articles }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
