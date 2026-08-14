import { NextResponse } from 'next/server';
import { toErrorResponse, NO_STORE } from '@/lib/api/handler';
import { FirmScope } from '@/lib/firm/scope';
import { listMembers } from '@/lib/firm/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/firm/members — every member of the CALLER'S OWN firm.
 *
 * Authorization: any Active member (Viewer and up) may list teammates.
 * Tenancy: FirmScope.fromSession() resolves firmId from the session's own
 * `firm_members` row — there is no firm id anywhere in this request for a
 * caller to substitute.
 */
export async function GET() {
  try {
    const scope = await FirmScope.fromSession();
    const members = await listMembers(scope);
    return NextResponse.json({ members }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
