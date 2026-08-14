import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { FirmScope } from '@/lib/firm/scope';
import { changeMemberRole, deactivateMember } from '@/lib/firm/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PatchBody = z
  .object({
    role: z.enum(['Admin', 'Manager', 'Member', 'Viewer']).optional(),
    status: z.literal('Inactive').optional(),
  })
  .strict();

/**
 * PATCH /api/firm/members/:id — change a teammate's role, or deactivate them.
 *
 * Authorization: Admin only (FirmScope.fromSession('Admin') throws 403 for
 * anyone else before the member id is even read).
 * Tenancy: the id is scoped inside changeMemberRole/deactivateMember by
 * `WHERE id = ? AND firm_id = scope.firmId` — an id from another firm 404s.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    const memberId = Number(id);
    if (!Number.isInteger(memberId) || memberId <= 0) {
      return jsonError(400, 'Invalid member id');
    }

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return jsonError(400, 'Expected a JSON body');
    }
    const input = PatchBody.parse(raw);
    if (!input.role && !input.status) return jsonError(400, 'Nothing to change');

    const scope = await FirmScope.fromSession('Admin');

    if (input.status === 'Inactive') {
      await deactivateMember(scope, memberId);
    } else if (input.role) {
      await changeMemberRole(scope, memberId, input.role);
    }

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
