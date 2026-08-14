import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { queryOne, execute } from '@/lib/db/client';
import {
  requireSession,
  currentSessionTokenHash,
  AuthorizationError,
  type SessionUser,
} from './session';
import { passwordHasher, DUMMY_HASH } from './password';

/**
 * Super Admin authorization: the two-tier permission from rule (g), and the
 * step-up re-authentication rule (g) requires for destructive actions.
 *
 * ── TWO TIERS ─────────────────────────────────────────────────────────────
 * requireAdmin() (session.ts, unchanged) gates /admin-insights: read-only
 * analytics. requireSuperAdmin() here gates /super-admin: everything that
 * mutates. is_super_admin is a separate column from is_admin — see migration
 * 024 — so granting someone dashboard visibility never silently hands them
 * write access, and the two can be revoked independently.
 *
 * ── STEP-UP RE-AUTH ───────────────────────────────────────────────────────
 * A super admin's session cookie alone is not enough to, say, grant another
 * user admin rights or change a tool's price. requireElevated() additionally
 * demands that THIS session re-proved the caller's password within the last
 * ELEVATION_WINDOW_MINUTES, via POST /api/admin/reauth. That call sets
 * sessions.admin_elevated_at = NOW() on the caller's own session row (see
 * currentSessionTokenHash — never a client-supplied session id).
 *
 * Tied to the session, not a separate long-lived token: elevation cannot
 * outlive the cookie it was granted to, and expires automatically at logout or
 * when the session's own TTL ends. It is deliberately short — long enough to
 * finish a batch of related edits, short enough that a workstation left
 * unlocked an hour later has reverted to "read but cannot mutate."
 */

const ELEVATION_WINDOW_MINUTES = 15;

/**
 * Which actions require step-up re-auth. Reviewing/importing content is
 * excluded — see the report for the reasoning: it is audited and reversible
 * (still `draft`/`reviewed`, not live), whereas these four touch money, access
 * control, or another person's account directly.
 */
export const DESTRUCTIVE_ACTION_KINDS = [
  'user_role_change',
  'tool_registry_edit',
  'platform_config_edit',
  'question_publish',
] as const;
export type DestructiveActionKind = (typeof DESTRUCTIVE_ACTION_KINDS)[number];

interface ElevationRow extends RowDataPacket {
  admin_elevated_at: Date | null;
}

/** A signed-in Super Admin, or 401/403. Does NOT check elevation. */
export async function requireSuperAdmin(): Promise<SessionUser> {
  const user = await requireSession();
  if (!user.isSuperAdmin) {
    throw new AuthorizationError(403, 'Super Admin access required');
  }
  return user;
}

/**
 * A signed-in, elevated Super Admin. Throws 403 with a distinguishable message
 * if the session is a super admin but has not (recently) re-proven its
 * password — the route handler maps that specific message to a
 * "re-authenticate" prompt rather than a bare access-denied page.
 */
export async function requireElevatedSuperAdmin(): Promise<SessionUser> {
  const user = await requireSuperAdmin();

  const hash = await currentSessionTokenHash();
  if (!hash) throw new AuthorizationError(401, 'Authentication required');

  const row = await queryOne<ElevationRow>(
    `SELECT admin_elevated_at FROM sessions WHERE token_hash = ? LIMIT 1`,
    [hash]
  );
  const elevatedAt = row?.admin_elevated_at ?? null;
  const freshEnough =
    elevatedAt !== null && Date.now() - elevatedAt.getTime() < ELEVATION_WINDOW_MINUTES * 60_000;

  if (!freshEnough) {
    throw new AuthorizationError(403, 'REAUTH_REQUIRED');
  }
  return user;
}

/**
 * Verify the caller's current password and elevate their session.
 *
 * Constant-cost on failure: an unknown-password check runs against DUMMY_HASH
 * so a wrong-password response takes the same time whether or not the account
 * exists — matching the pattern already established for login (password.ts).
 * Not that account existence is in question here (the caller is already
 * signed in), but the habit of a fixed-cost verify path is worth keeping
 * uniform rather than re-deriving "is this one different enough to skip it."
 */
export async function elevateSession(password: string): Promise<void> {
  const user = await requireSuperAdmin();

  const row = await queryOne<RowDataPacket & { password_hash: string }>(
    `SELECT password_hash FROM app_users WHERE id = ? LIMIT 1`,
    [user.id]
  );
  const ok = await passwordHasher.verify(password, row?.password_hash ?? DUMMY_HASH);
  if (!ok) throw new AuthorizationError(403, 'Incorrect password');

  const hash = await currentSessionTokenHash();
  if (!hash) throw new AuthorizationError(401, 'Authentication required');

  await execute(`UPDATE sessions SET admin_elevated_at = NOW() WHERE token_hash = ?`, [hash]);
}
