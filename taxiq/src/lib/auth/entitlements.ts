import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne } from '@/lib/db/client';
import type { GateType, UserRole } from './access';
import { canAccess } from './access';

/**
 * Server-side entitlement derivation.
 *
 * WHY THIS FILE EXISTS
 * Phase 4's gate was purely role-based: `canAccess('pack', role)` returned
 * `role !== 'free'`, so ANY signed-in paid user reached ALL 8 pack tools. That
 * is incompatible with the product — the 8 packs carry four different prices
 * (1,000 / 2,000 / 2,500 / 3,000), which only makes sense if you buy the one
 * you want. Meanwhile `tool_entitlements` existed in the schema since Phase 2
 * with nothing reading it.
 *
 * Per-tool entitlement was confirmed with the user 2026-08-05.
 *
 * NOTHING HERE READS A CLIENT-SUPPLIED FLAG. Entitlement is derived only from
 * `tool_entitlements` (written by the payment settle path) and `subscriptions`.
 * There is no "paid" boolean in any request body, header, or cookie that
 * participates in this decision.
 *
 * `canAccess()` in access.ts is deliberately left as the ROLE-ONLY matrix, and
 * is still what the client imports to draw padlocks. This module is the
 * superset the server uses. Keeping them separate means a future edit to the
 * client-facing matrix cannot accidentally widen the server's answer.
 */

export interface EntitlementDecision {
  allowed: boolean;
  /** Why it was allowed, for logging and for the UI's "you own this" state. */
  reason: 'free-gate' | 'role' | 'pack-purchase' | 'subscription' | 'firm-grant' | 'denied';
}

/**
 * Does this user hold a live per-tool entitlement for `toolCode`?
 *
 * `expires_at IS NULL` means perpetual, which is what a one-off pack purchase
 * writes. A subscription-sourced grant may carry an expiry.
 */
async function hasToolEntitlement(
  userId: number,
  toolCode: string
): Promise<'pack_purchase' | 'subscription' | 'firm_grant' | 'manual' | null> {
  const row = await queryOne<RowDataPacket & { source: string }>(
    `SELECT te.source
       FROM tool_entitlements te
       JOIN tools t ON t.id = te.tool_id
      WHERE te.user_id = ? AND t.code = ?
        AND (te.expires_at IS NULL OR te.expires_at > NOW())
      ORDER BY FIELD(te.source, 'manual','firm_grant','subscription','pack_purchase')
      LIMIT 1`,
    [userId, toolCode]
  );
  return (row?.source as 'pack_purchase' | null) ?? null;
}

/** An active, in-period subscription for this user, if any. */
async function activeSubscriptionPlan(userId: number): Promise<string | null> {
  const row = await queryOne<RowDataPacket & { plan_code: string }>(
    `SELECT plan_code FROM subscriptions
      WHERE user_id = ? AND status = 'active'
        AND current_period_start <= CURDATE()
        AND current_period_end   >= CURDATE()
      LIMIT 1`,
    [userId]
  );
  return row?.plan_code ?? null;
}

/**
 * PHASE 8 FIX. Does this user's OWN firm have this specific tool enabled for
 * their OWN role?
 *
 * Before this, `canAccess('firm', role)` was `role === 'firm'` — meaning any
 * user on the firm tier reached all 8 firm-gated tools, regardless of which
 * firm they belonged to or whether that firm had actually enabled the tool.
 * Two firms sharing a gate value is not a tenancy leak in the sense of one
 * firm reading another's DATA, but it is a tenancy leak in the sense that
 * every firm was silently entitled to every other firm's tool configuration —
 * a firm that paid for a smaller seat plan without a given tool would still
 * have its members able to open it. `firm_tool_access` (Phase 2 schema,
 * unused until now) is a per-(firm, tool, role) ACL for exactly this; this is
 * the first thing that reads it.
 *
 * Exact-role match, not "this role or higher": firm_tool_access is an
 * enumerated ACL (its primary key literally lists role), not a hierarchy — a
 * firm might deliberately give Admins a tool without giving it to Managers.
 * Reading it as hierarchical would be a policy the firm never asked for.
 */
async function hasFirmToolAccess(userId: number, toolCode: string): Promise<boolean> {
  const row = await queryOne<RowDataPacket & { n: number }>(
    `SELECT COUNT(*) AS n
       FROM firm_members fm
       JOIN firm_tool_access fta ON fta.firm_id = fm.firm_id AND fta.role = fm.role
       JOIN tools t ON t.id = fta.tool_id
      WHERE fm.user_id = ? AND fm.status = 'Active' AND t.code = ?`,
    [userId, toolCode]
  );
  return (row?.n ?? 0) > 0;
}

/**
 * The authoritative access decision for one tool.
 *
 * Evaluation order is cheapest-and-broadest first, and every branch that can
 * say "no" falls through rather than short-circuiting to allow:
 *
 *   1. free gate            → always yes (also for signed-out visitors)
 *   2. coming-soon          → always no
 *   3. premium               → role matrix, unchanged from Phase 4 — no
 *      per-tenant concept exists for premium, so role alone is correct
 *   4. firm                  → PHASE 8: the firm's OWN firm_tool_access ACL
 *      for the caller's OWN role, never role alone (see hasFirmToolAccess)
 *   5. per-tool entitlement  → a pack the user actually bought (Phase 7)
 *   6. subscription          → a plan that covers pack-gated tools wholesale
 */
export async function decideToolAccess(args: {
  userId: number | null;
  role: UserRole;
  gate: GateType;
  toolCode: string;
}): Promise<EntitlementDecision> {
  const { userId, role, gate, toolCode } = args;

  if (gate === 'free') return { allowed: true, reason: 'free-gate' };
  if (gate === 'coming-soon') return { allowed: false, reason: 'denied' };

  // Signed-out visitors can only ever reach the free gate, handled above.
  if (userId === null) return { allowed: false, reason: 'denied' };

  if (gate === 'premium') {
    return canAccess(gate, role)
      ? { allowed: true, reason: 'role' }
      : { allowed: false, reason: 'denied' };
  }

  if (gate === 'firm') {
    return (await hasFirmToolAccess(userId, toolCode))
      ? { allowed: true, reason: 'firm-grant' }
      : { allowed: false, reason: 'denied' };
  }

  // gate === 'pack' from here down.
  const source = await hasToolEntitlement(userId, toolCode);
  if (source === 'pack_purchase') return { allowed: true, reason: 'pack-purchase' };
  if (source === 'firm_grant') return { allowed: true, reason: 'firm-grant' };
  if (source === 'subscription' || source === 'manual') {
    return { allowed: true, reason: 'subscription' };
  }

  // A subscription covers pack-gated tools wholesale — that is what the
  // monthly/annual plans are for. Packs remain individually purchasable for
  // users who do not want a subscription.
  const plan = await activeSubscriptionPlan(userId);
  if (plan) return { allowed: true, reason: 'subscription' };

  return { allowed: false, reason: 'denied' };
}

/** Every pack tool this user owns, for My Documents and the catalog's badges. */
export async function ownedPackToolCodes(userId: number): Promise<string[]> {
  const rows = await query<RowDataPacket & { code: string }>(
    `SELECT DISTINCT t.code
       FROM tool_entitlements te
       JOIN tools t ON t.id = te.tool_id
      WHERE te.user_id = ?
        AND (te.expires_at IS NULL OR te.expires_at > NOW())`,
    [userId]
  );
  return rows.map((r) => r.code);
}
