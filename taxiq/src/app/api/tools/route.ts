import { authedGet } from '@/lib/api/handler';
import { getCatalog, getCategories } from '@/lib/data/tools';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/tools — the full catalog for the signed-in user.
 *
 * 2 queries (catalog + category list). The catalog query aggregates personas
 * and the saved flag in-place rather than following up per tool, which on a
 * 56-card page would have been 56 extra round trips.
 *
 * `locked` in the response is a PRESENTATION hint. Actually reading a gated
 * tool's data still goes through /api/tools/[code], which enforces the gate
 * against the session server-side.
 */
export const GET = authedGet(async (user) => {
  const [tools, categories] = await Promise.all([getCatalog(user.role, user.id), getCategories()]);
  return { tools, categories };
});
