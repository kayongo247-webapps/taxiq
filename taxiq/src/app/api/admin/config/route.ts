import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { requireSuperAdmin, requireElevatedSuperAdmin } from '@/lib/auth/superAdmin';
import { listConfig, updateConfig } from '@/lib/admin/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z.object({ key: z.string().min(1).max(64), value: z.string().max(255) }).strict();

/** GET /api/admin/config — every platform_config row. Super Admin, read-only. */
export async function GET() {
  try {
    await requireSuperAdmin();
    const items = await listConfig();
    return NextResponse.json({ items }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PUT /api/admin/config — edit one config value (rule e: includes the
 * December exam date and the ICPAR pass-rate benchmark, live with no deploy).
 * Requires step-up re-auth — a wrong exam date or benchmark is wrong for
 * every candidate on the platform simultaneously.
 */
export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return jsonError(400, 'Expected a JSON body');
    }
    const input = Body.parse(raw);

    const admin = await requireElevatedSuperAdmin();
    await updateConfig(admin.id, input.key, input.value);

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
