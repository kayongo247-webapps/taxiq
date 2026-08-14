import { NextResponse } from 'next/server';
import { toErrorResponse, NO_STORE } from '@/lib/api/handler';
import { requireSuperAdmin } from '@/lib/auth/superAdmin';
import { listUsers } from '@/lib/admin/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/users — paginated, searchable. Super Admin, read-only. */
export async function GET(request: Request) {
  try {
    await requireSuperAdmin();
    const url = new URL(request.url);
    const result = await listUsers({
      search: url.searchParams.get('search') ?? undefined,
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
