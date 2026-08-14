import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { apiError, NO_STORE } from '@/lib/auth/http';
import { toErrorResponse } from '@/lib/api/handler';
import { pollPaymentStatus } from '@/lib/payments/payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/payments/:id — the waiting-state poll.
 *
 * Scoped to the session's own user id inside pollPaymentStatus(), so payment
 * ids are not enumerable across accounts: asking for someone else's id returns
 * the same 404 as an id that does not exist.
 *
 * This endpoint is also the safety net for a webhook lost to a redeploy — it
 * independently consults the provider. See the RACE 2 note in
 * lib/payments/payments.ts.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const paymentId = Number(id);
    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      return apiError(400, 'Invalid payment id', NO_STORE);
    }

    const user = await requireSession();
    const result = await pollPaymentStatus(paymentId, user.id);
    return NextResponse.json(result, { status: 200, headers: NO_STORE });
  } catch (err) {
    // toErrorResponse, not handleAuthError: handleAuthError only maps
    // AuthorizationError and CsrfError, so a PaymentError (a ClientError) fell
    // through it as a 500. An unhandled 500 on a money endpoint is both wrong
    // and noisy — the adversarial pass caught this when polling another user's
    // payment id returned 500 instead of 404.
    return toErrorResponse(err);
  }
}
