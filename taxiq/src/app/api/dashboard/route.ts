import { authedGet } from '@/lib/api/handler';
import { getDashboard } from '@/lib/data/dashboard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/dashboard — everything the dashboard renders.
 *
 * 7 queries, issued in parallel. The page itself is a Server Component and
 * calls getDashboard() directly, so a normal page load makes NO request to this
 * route; it exists for client-side refresh and for the retry affordance in the
 * error state.
 */
export const GET = authedGet(async (user) => getDashboard(user.id));
