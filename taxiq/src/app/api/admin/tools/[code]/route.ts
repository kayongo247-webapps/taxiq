import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { requireElevatedSuperAdmin } from '@/lib/auth/superAdmin';
import { updateTool } from '@/lib/admin/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z
  .object({
    gateType: z.enum(['free', 'pack', 'firm', 'premium']).optional(),
    priceRwf: z.number().int().positive().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

/**
 * PATCH /api/admin/tools/:code — edit gate/price/active state (rule e:
 * "changing a price must not need a deploy"). Requires step-up re-auth — this
 * is a live pricing/access change affecting every visitor immediately.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    assertSameOrigin(request);
    const { code } = await params;
    if (!/^[a-z0-9-]{1,64}$/.test(code)) return jsonError(400, 'Invalid tool code');

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return jsonError(400, 'Expected a JSON body');
    }
    const input = Body.parse(raw);
    if (Object.keys(input).length === 0) return jsonError(400, 'Nothing to change');

    const admin = await requireElevatedSuperAdmin();
    await updateTool(admin.id, code, input);

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
