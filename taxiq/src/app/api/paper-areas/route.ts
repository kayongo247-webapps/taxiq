import { authedGet } from '@/lib/api/handler';
import { getPaperAreasWithProgress } from '@/lib/data/paperAreas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/paper-areas — the 18-paper curriculum + this user's progress. 3 queries. */
export const GET = authedGet(async (user) => ({
  papers: await getPaperAreasWithProgress(user.id),
}));
