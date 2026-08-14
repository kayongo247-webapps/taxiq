import { NextResponse } from 'next/server';
import { toErrorResponse, NO_STORE } from '@/lib/api/handler';
import { requireSuperAdmin } from '@/lib/auth/superAdmin';
import { listAuditLog } from '@/lib/admin/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/audit — the audit trail (rule f). Super Admin, read-only. */
export async function GET(request: Request) {
  try {
    await requireSuperAdmin();
    const url = new URL(request.url);
    const result = await listAuditLog({
      action: url.searchParams.get('action') ?? undefined,
      page: url.searchParams.get('page') ? Number(url.searchParams.get('page')) : undefined,
      pageSize: url.searchParams.get('pageSize')
        ? Number(url.searchParams.get('pageSize'))
        : undefined,
    });
    return NextResponse.json(result, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
