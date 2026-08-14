import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { FirmScope } from '@/lib/firm/scope';
import { listInvites, inviteMember } from '@/lib/firm/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const InviteBody = z
  .object({
    email: z.string().email(),
    role: z.enum(['Admin', 'Manager', 'Member', 'Viewer']),
  })
  .strict();

/** GET /api/firm/invites — this firm's invites. Any Active member may view. */
export async function GET() {
  try {
    const scope = await FirmScope.fromSession();
    const invites = await listInvites(scope);
    return NextResponse.json({ invites }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/firm/invites — invite a new member.
 * Authorization: Manager or Admin. Seat limit and last-Admin rules enforced
 * inside inviteMember, inside its own transaction.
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
    const input = InviteBody.parse(raw);

    const scope = await FirmScope.fromSession('Manager');
    const origin = process.env.APP_ORIGIN ?? new URL(request.url).origin;
    const result = await inviteMember(scope, input, origin);

    return NextResponse.json(result, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
