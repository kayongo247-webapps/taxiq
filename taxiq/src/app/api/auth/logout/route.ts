import { NextResponse } from 'next/server';
import { destroySession } from '@/lib/auth/session';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { handleAuthError, NO_STORE } from '@/lib/auth/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST, never GET. A GET logout can be triggered by any <img> tag on any site,
 * which is a nuisance-CSRF; SameSite=Lax would also permit it via a top-level
 * link. Mutating verbs only.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await destroySession();
    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return handleAuthError(err);
  }
}
