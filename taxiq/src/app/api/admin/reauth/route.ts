import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { elevateSession } from '@/lib/auth/superAdmin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z.object({ password: z.string().min(1) }).strict();

/**
 * POST /api/admin/reauth — step-up re-authentication (rule g).
 *
 * Verifies the CURRENT super admin's password and marks their session
 * elevated for a short window (see lib/auth/superAdmin.ts). Rate-limited
 * implicitly by requiring an existing valid super-admin session first —
 * this is not a login endpoint and cannot be used to guess a password for an
 * account the caller is not already signed into.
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

    await elevateSession(input.password);

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
