import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { requireElevatedSuperAdmin } from '@/lib/auth/superAdmin';
import { updateUser } from '@/lib/admin/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z
  .object({
    role: z.enum(['free', 'student', 'practitioner', 'firm', 'admin']).optional(),
    isAdmin: z.boolean().optional(),
    isSuperAdmin: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

/**
 * PATCH /api/admin/users/:id — role/admin-flag/active-state administration.
 * Requires step-up re-auth — granting or revoking another person's access is
 * the textbook destructive admin action. Self-lockout is blocked in
 * lib/admin/platform.ts's updateUser, not here, so the rule applies no matter
 * which route eventually calls it.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    const targetId = Number(id);
    if (!Number.isInteger(targetId) || targetId <= 0) return jsonError(400, 'Invalid user id');

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return jsonError(400, 'Expected a JSON body');
    }
    const input = Body.parse(raw);
    if (Object.keys(input).length === 0) return jsonError(400, 'Nothing to change');

    const admin = await requireElevatedSuperAdmin();
    await updateUser(admin.id, targetId, input);

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
