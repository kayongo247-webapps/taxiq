import { NextResponse } from 'next/server';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { FirmScope } from '@/lib/firm/scope';
import { revokeInvite } from '@/lib/firm/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * DELETE /api/firm/invites/:id — revoke a pending invite.
 * Authorization: Manager or Admin. Tenancy: scoped inside revokeInvite by
 * firm_id — an invite id from another firm 404s.
 */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    const inviteId = Number(id);
    if (!Number.isInteger(inviteId) || inviteId <= 0) return jsonError(400, 'Invalid invite id');

    const scope = await FirmScope.fromSession('Manager');
    await revokeInvite(scope, inviteId);

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
