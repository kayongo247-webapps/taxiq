import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne, execute } from '@/lib/db/client';
import { canAccess, type GateType, type UserRole } from '@/lib/auth/access';

/**
 * Tool catalog reads.
 *
 * The `tools` table (Phase 2, seeded from src/data/tools.ts) is the source of
 * truth. src/data/tools.ts remains only as the authoring surface — nothing at
 * runtime should import it once these callers are migrated.
 *
 * `locked` is computed here from the session's role against the row's gate, so
 * a catalog card can draw a padlock without the client deciding anything. It is
 * a presentation hint; the real enforcement is requireToolAccess() in Phase 4.
 */

export interface CatalogTool {
  code: string;
  name: string;
  description: string | null;
  category: string;
  gate: GateType;
  priceRwf: number | null;
  timeEstimate: string | null;
  lastVerified: string | null;
  iconEmoji: string | null;
  iconName: string | null;
  href: string | null;
  isNew: boolean;
  personas: string[];
  /** Presentation hint only. */
  locked: boolean;
  saved: boolean;
}

interface ToolRow extends RowDataPacket {
  id: number;
  code: string;
  name: string;
  description: string | null;
  category: string;
  gate_type: string;
  price_rwf: number | null;
  time_estimate: string | null;
  last_verified: string | null;
  icon_emoji: string | null;
  icon_name: string | null;
  href: string | null;
  is_new: number;
  sort_order: number;
  personas: string | null;
  saved: number;
}

function toCatalogTool(r: ToolRow, role: UserRole): CatalogTool {
  const gate = r.gate_type as GateType;
  return {
    code: r.code,
    name: r.name,
    description: r.description,
    category: r.category,
    gate,
    priceRwf: r.price_rwf,
    timeEstimate: r.time_estimate,
    lastVerified: r.last_verified,
    iconEmoji: r.icon_emoji,
    iconName: r.icon_name,
    href: r.href,
    isNew: r.is_new === 1,
    personas: r.personas ? r.personas.split(',').filter(Boolean) : [],
    locked: !canAccess(gate, role),
    saved: r.saved === 1,
  };
}

/**
 * The whole catalog.
 *
 * ONE query. Personas are aggregated with GROUP_CONCAT and the saved flag is a
 * LEFT JOIN — deliberately not a per-tool follow-up, which would be 56 extra
 * round trips on a page that renders 56 cards.
 */
export async function getCatalog(role: UserRole, userId: number | null): Promise<CatalogTool[]> {
  const rows = await query<ToolRow>(
    `SELECT t.id, t.code, t.name, t.description, t.category, t.gate_type,
            t.price_rwf, t.time_estimate, t.last_verified, t.icon_emoji,
            t.icon_name, t.href, t.is_new, t.sort_order,
            GROUP_CONCAT(DISTINCT tp.persona ORDER BY tp.persona) AS personas,
            IF(st.tool_id IS NULL, 0, 1) AS saved
       FROM tools t
       LEFT JOIN tool_personas tp ON tp.tool_id = t.id
       LEFT JOIN saved_tools st ON st.tool_id = t.id AND st.user_id = ?
      WHERE t.is_active = TRUE
      GROUP BY t.id
      ORDER BY t.sort_order`,
    [userId ?? 0]
  );
  return rows.map((r) => toCatalogTool(r, role));
}

/** Distinct categories in catalog order, for the filter row. */
export async function getCategories(): Promise<string[]> {
  const rows = await query<RowDataPacket & { category: string }>(
    `SELECT category, MIN(sort_order) AS o
       FROM tools WHERE is_active = TRUE
      GROUP BY category ORDER BY o`
  );
  return rows.map((r) => r.category);
}

/** A single tool. ONE query. */
export async function getTool(
  code: string,
  role: UserRole,
  userId: number | null
): Promise<CatalogTool | null> {
  const row = await queryOne<ToolRow>(
    `SELECT t.id, t.code, t.name, t.description, t.category, t.gate_type,
            t.price_rwf, t.time_estimate, t.last_verified, t.icon_emoji,
            t.icon_name, t.href, t.is_new, t.sort_order,
            GROUP_CONCAT(DISTINCT tp.persona ORDER BY tp.persona) AS personas,
            IF(st.tool_id IS NULL, 0, 1) AS saved
       FROM tools t
       LEFT JOIN tool_personas tp ON tp.tool_id = t.id
       LEFT JOIN saved_tools st ON st.tool_id = t.id AND st.user_id = ?
      WHERE t.code = ? AND t.is_active = TRUE
      GROUP BY t.id
      LIMIT 1`,
    [userId ?? 0, code]
  );
  return row ? toCatalogTool(row, role) : null;
}

/** Same-category siblings for the "related tools" strip. ONE query. */
export async function getRelatedTools(
  code: string,
  category: string,
  role: UserRole,
  limit = 3
): Promise<CatalogTool[]> {
  // LIMIT interpolated, not bound: mysql2's execute() (prepared statements)
  // rejects `LIMIT ?` as a bound parameter on this server — "Incorrect
  // arguments to mysqld_stmt_execute". Safe here only because `safeLimit` is
  // clamped to a finite integer immediately before use; never interpolate an
  // unclamped value. See lib/data/questions.ts for the same fix with the full
  // explanation — this file had the identical latent bug, undiscovered in the
  // Phase 5 review because its empty-dataset test user never exercised a
  // non-empty LIMITed result set.
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 50);
  const rows = await query<ToolRow>(
    `SELECT t.id, t.code, t.name, t.description, t.category, t.gate_type,
            t.price_rwf, t.time_estimate, t.last_verified, t.icon_emoji,
            t.icon_name, t.href, t.is_new, t.sort_order,
            NULL AS personas, 0 AS saved
       FROM tools t
      WHERE t.category = ? AND t.code <> ? AND t.is_active = TRUE
      ORDER BY t.sort_order
      LIMIT ${safeLimit}`,
    [category, code]
  );
  return rows.map((r) => toCatalogTool(r, role));
}

/** Every active tool code — for generateStaticParams. */
export async function getAllToolCodes(): Promise<string[]> {
  const rows = await query<RowDataPacket & { code: string }>(
    `SELECT code FROM tools WHERE is_active = TRUE ORDER BY sort_order`
  );
  return rows.map((r) => r.code);
}

// ─── Saved tools ────────────────────────────────────────────────────────────

export async function saveTool(userId: number, code: string): Promise<boolean> {
  const r = await execute(
    `INSERT IGNORE INTO saved_tools (user_id, tool_id)
     SELECT ?, id FROM tools WHERE code = ? AND is_active = TRUE`,
    [userId, code]
  );
  return r.affectedRows > 0;
}

export async function unsaveTool(userId: number, code: string): Promise<boolean> {
  const r = await execute(
    `DELETE st FROM saved_tools st
       JOIN tools t ON t.id = st.tool_id
      WHERE st.user_id = ? AND t.code = ?`,
    [userId, code]
  );
  return r.affectedRows > 0;
}

/** Saved tools for the home widget. ONE query. */
export async function getSavedTools(userId: number, role: UserRole, limit = 8) {
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 50); // see getRelatedTools for why
  const rows = await query<ToolRow>(
    `SELECT t.id, t.code, t.name, t.description, t.category, t.gate_type,
            t.price_rwf, t.time_estimate, t.last_verified, t.icon_emoji,
            t.icon_name, t.href, t.is_new, t.sort_order,
            NULL AS personas, 1 AS saved
       FROM saved_tools st
       JOIN tools t ON t.id = st.tool_id
      WHERE st.user_id = ? AND t.is_active = TRUE
      ORDER BY st.created_at DESC
      LIMIT ${safeLimit}`,
    [userId]
  );
  return rows.map((r) => toCatalogTool(r, role));
}

/**
 * Record that a user opened a tool. Upsert, so repeat opens increment rather
 * than accumulating rows — this is what replaces the `cpa_recent_tools` array.
 */
export async function recordToolUse(userId: number, code: string): Promise<void> {
  await execute(
    `INSERT INTO tool_usage (user_id, tool_id, use_count, last_used_at)
     SELECT ?, id, 1, NOW() FROM tools WHERE code = ? AND is_active = TRUE
     ON DUPLICATE KEY UPDATE use_count = use_count + 1, last_used_at = NOW()`,
    [userId, code]
  );
}
