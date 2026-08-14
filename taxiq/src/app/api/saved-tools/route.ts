import { z } from 'zod';
import { authedGet, authedMutation } from '@/lib/api/handler';
import { getSavedTools, saveTool, unsaveTool, recordToolUse } from '@/lib/data/tools';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Bookmarked tools — replaces the `cpa_saved_tools` localStorage array.
 *
 * Not mounted at /api/tools/saved on purpose: that path would collide with the
 * existing /api/tools/[code] dynamic segment, where a tool literally codenamed
 * "saved" would become unreachable. A sibling route avoids the ambiguity.
 */

/** GET /api/saved-tools — 1 query. */
export const GET = authedGet(async (user) => ({
  tools: await getSavedTools(user.id, user.role),
}));

const ToolCodeBody = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^[a-z0-9-]{1,64}$/, 'Invalid tool code'),
  })
  .strict();

/** POST /api/saved-tools — bookmark a tool. 1 query. */
export const POST = authedMutation(ToolCodeBody, async (input, user) => {
  const added = await saveTool(user.id, input.code);
  return { saved: true, changed: added };
});

/** DELETE /api/saved-tools — remove a bookmark. 1 query. */
export const DELETE = authedMutation(ToolCodeBody, async (input, user) => {
  const removed = await unsaveTool(user.id, input.code);
  return { saved: false, changed: removed };
});

/**
 * PUT /api/saved-tools — record that a tool was opened.
 *
 * This is what replaces `cpa_recent_tools`: usage lands in tool_usage, which
 * already carries use_count and last_used_at, so "recently used" is a query
 * rather than a client-side array the user can lose.
 */
export const PUT = authedMutation(ToolCodeBody, async (input, user) => {
  await recordToolUse(user.id, input.code);
  return { recorded: true };
});
