import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { requireSession } from '@/lib/auth/session';
import { acceptInvite } from '@/lib/firm/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const AcceptBody = z.object({ token: z.string().min(1) }).strict();

/**
 * POST /api/firm/invites/accept — deliberately NOT behind FirmScope (the
 * caller has no firm yet). Requires an existing TaxIQ session so the invite
 * cannot be attached to an anonymous or arbitrary identity: acceptInvite()
 * cross-checks the invite's own email against the SIGNED-IN caller's email.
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
    const input = AcceptBody.parse(raw);

    const user = await requireSession();
    const result = await acceptInvite(user.id, user.email, input.token);

    return NextResponse.json(result, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
