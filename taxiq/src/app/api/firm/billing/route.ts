import { NextResponse } from 'next/server';
import { toErrorResponse, NO_STORE } from '@/lib/api/handler';
import { FirmScope } from '@/lib/firm/scope';
import { getFirmBilling } from '@/lib/firm/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/firm/billing — this firm's real subscription + invoices (RWF). Manager+. */
export async function GET() {
  try {
    const scope = await FirmScope.fromSession('Manager');
    const billing = await getFirmBilling(scope);
    return NextResponse.json(billing, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
