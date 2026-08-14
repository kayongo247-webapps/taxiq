import { NextResponse } from 'next/server';
import { toErrorResponse, NO_STORE } from '@/lib/api/handler';
import { requireSuperAdmin } from '@/lib/auth/superAdmin';
import { listToolsForAdmin } from '@/lib/admin/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/tools — the full registry, including inactive tools. Super Admin, read-only. */
export async function GET() {
  try {
    await requireSuperAdmin();
    const tools = await listToolsForAdmin();
    return NextResponse.json({ tools }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
