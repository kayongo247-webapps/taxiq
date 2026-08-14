import { authedGet } from '@/lib/api/handler';
import { listMyDocuments } from '@/lib/data/documents';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/documents — everything this user has bought, newest first. */
export const GET = authedGet(async (user) => {
  return { documents: await listMyDocuments(user.id) };
});
