import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { FirmScope } from '@/lib/firm/scope';
import { getToolAccessMatrix, setToolAccess } from '@/lib/firm/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SetBody = z
  .object({
    toolCode: z.string().regex(/^[a-z0-9-]{1,64}$/),
    role: z.enum(['Admin', 'Manager', 'Member', 'Viewer']),
    enabled: z.boolean(),
  })
  .strict();

/** GET /api/firm/tool-access — this firm's per-role tool ACL. Admin only. */
export async function GET() {
  try {
    const scope = await FirmScope.fromSession('Admin');
    const matrix = await getToolAccessMatrix(scope);
    return NextResponse.json({ tools: matrix }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/** PUT /api/firm/tool-access — enable/disable one (tool, role) cell. Admin only. */
export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return jsonError(400, 'Expected a JSON body');
    }
    const input = SetBody.parse(raw);

    const scope = await FirmScope.fromSession('Admin');
    await setToolAccess(scope, input);

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
