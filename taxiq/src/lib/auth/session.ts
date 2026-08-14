import 'server-only';
import { cookies } from 'next/headers';
import { createHash, randomBytes } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne, execute } from '@/lib/db/client';
import type { UserRole, GateType, Persona } from './access';
import { canAccess, isUserRole } from './access';
import { decideToolAccess } from './entitlements';

/**
 * Server-side sessions.
 *
 * The cookie holds an OPAQUE random token — not a JWT, not a signed blob, and
 * nothing the client can decode or forge. The database stores only the SHA-256
 * of that token, so a leaked database dump yields no usable sessions. Every
 * request resolves the token against `sessions` joined to `app_users`, which
 * means a role change or a logout takes effect immediately rather than when
 * some token happens to expire.
 *
 * THIS is the security boundary. Not middleware (which only redirects), and
 * certainly not useAccessControl (which only draws padlocks).
 */

export const SESSION_COOKIE = 'taxiq_session';

/** Absolute lifetime. There is no sliding renewal — a session dies at 30 days. */
const SESSION_TTL_DAYS = Number(process.env.AUTH_SESSION_TTL_DAYS ?? 30);

export interface SessionUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  isAdmin: boolean;
  /** Grants /super-admin mutations. See lib/auth/superAdmin.ts. Separate from isAdmin (rule g). */
  isSuperAdmin: boolean;
  persona: Persona | null;
}

interface SessionRow extends RowDataPacket {
  user_id: number;
  email: string;
  full_name: string;
  role: string;
  is_admin: number;
  is_super_admin: number;
  persona: string | null;
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** Cryptographically random, URL-safe, 256 bits. */
function newToken(): string {
  return randomBytes(32).toString('base64url');
}

/**
 * Issue a session and set the cookie.
 * Call only from a Route Handler or Server Action — cookies are read-only
 * inside Server Components.
 */
export async function createSession(
  userId: number,
  meta: { ip?: string | null; userAgent?: string | null } = {}
): Promise<string> {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000);

  await execute(
    `INSERT INTO sessions (token_hash, user_id, expires_at, ip_address, user_agent)
     VALUES (?, ?, ?, ?, ?)`,
    [
      hashToken(token),
      userId,
      expiresAt,
      meta.ip ?? null,
      (meta.userAgent ?? '').slice(0, 255) || null,
    ]
  );

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    // Secure is dropped in dev so http://localhost still works; it is always on
    // in production, where the cookie must never traverse plaintext.
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });

  return token;
}

/** Resolve the current session, or null. Safe in Server Components. */
export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = await queryOne<SessionRow>(
    `SELECT s.user_id, u.email, u.full_name, u.role, u.is_admin, u.is_super_admin, p.persona
       FROM sessions s
       JOIN app_users u ON u.id = s.user_id
  LEFT JOIN user_profiles p ON p.user_id = u.id
      WHERE s.token_hash = ?
        AND s.revoked_at IS NULL
        AND s.expires_at > NOW()
        AND u.is_active = TRUE
      LIMIT 1`,
    [hashToken(token)]
  );
  if (!row) return null;

  // Role comes from the database, never from the cookie or the request body.
  const role: UserRole = isUserRole(row.role) ? row.role : 'free';

  return {
    id: row.user_id,
    email: row.email,
    fullName: row.full_name,
    role,
    isAdmin: row.is_admin === 1,
    isSuperAdmin: row.is_super_admin === 1,
    persona: (row.persona as Persona | null) ?? null,
  };
}

/**
 * The SHA-256 of the current request's session token, or null if signed out.
 *
 * Exists so other modules (lib/auth/superAdmin.ts's step-up re-auth) can key an
 * UPDATE against the caller's own session row without ever handling the raw
 * cookie token themselves — the hash is a one-way derivation of it, safe to
 * pass around, and matches exactly the row `getSession()` just authenticated.
 */
export async function currentSessionTokenHash(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  return token ? hashToken(token) : null;
}

/** Best-effort last-seen tracking. Never blocks a request. */
export async function touchSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return;
  try {
    await execute(
      `UPDATE sessions SET last_seen_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL`,
      [hashToken(token)]
    );
  } catch {
    /* telemetry only */
  }
}

/** Revoke the current session and clear the cookie. */
export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await execute(
      `UPDATE sessions SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL`,
      [hashToken(token)]
    );
  }
  jar.delete(SESSION_COOKIE);
}

/** Revoke every session for a user — password change, or "sign out everywhere". */
export async function revokeAllSessions(userId: number): Promise<void> {
  await execute(`UPDATE sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL`, [
    userId,
  ]);
}

/** Housekeeping: drop rows that are long dead. */
export async function purgeExpiredSessions(): Promise<number> {
  const r = await execute(
    `DELETE FROM sessions WHERE expires_at < DATE_SUB(NOW(), INTERVAL 7 DAY)`
  );
  return r.affectedRows;
}

// ─── Authorization helpers ───────────────────────────────────────────────────

/** Thrown by the require* helpers. Carries the status a handler should return. */
export class AuthorizationError extends Error {
  constructor(
    readonly status: 401 | 403,
    message: string
  ) {
    super(message);
    this.name = 'AuthorizationError';
  }
}

/** A signed-in user, or 401. */
export async function requireSession(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) throw new AuthorizationError(401, 'Authentication required');
  return user;
}

/** A signed-in admin, or 401/403. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireSession();
  if (!user.isAdmin) throw new AuthorizationError(403, 'Administrator access required');
  return user;
}

/**
 * Enforce a tool gate against the SESSION's role.
 *
 * Anonymous visitors are treated as 'free', which is correct: free-gated tools
 * are public. Anything above free therefore 403s for a signed-out visitor.
 */
export async function requireGate(gate: GateType): Promise<SessionUser | null> {
  const user = await getSession();
  const role: UserRole = user?.role ?? 'free';
  if (!canAccess(gate, role)) {
    throw new AuthorizationError(403, `This tool requires a higher plan (gate: ${gate})`);
  }
  return user;
}

interface ToolGateRow extends RowDataPacket {
  code: string;
  name: string;
  gate_type: string;
  is_active: number;
}

/**
 * Look a tool's gate up in the database and enforce it.
 *
 * The gate is read from the `tools` table on every request. A gate supplied by
 * the client is ignored entirely — that is the whole point.
 *
 * PHASE 7 CHANGE: this now consults per-tool ENTITLEMENT, not just the session
 * role. Previously the `pack` gate passed on `role !== 'free'`, so one paid tier
 * reached all 8 packs regardless of what had been bought. It now requires an
 * actual `tool_entitlements` row for THIS tool (or a subscription that covers
 * pack tools). The premium and firm gates keep their Phase 4 role semantics —
 * see lib/auth/entitlements.ts for the evaluation order and why.
 */
export async function requireToolAccess(toolCode: string): Promise<{
  user: SessionUser | null;
  tool: { code: string; name: string; gate: GateType };
  /** Why access was granted — lets a caller distinguish "owns it" from "tier". */
  reason: string;
}> {
  const row = await queryOne<ToolGateRow>(
    `SELECT code, name, gate_type, is_active FROM tools WHERE code = ? LIMIT 1`,
    [toolCode]
  );
  if (!row || row.is_active !== 1) {
    // 404 is deliberate: do not confirm that a tool exists to someone who
    // cannot reach it anyway.
    throw new AuthorizationError(403, 'Tool not found or unavailable');
  }

  const gate = row.gate_type as GateType;
  const user = await getSession();
  const role: UserRole = user?.role ?? 'free';

  const decision = await decideToolAccess({
    userId: user?.id ?? null,
    role,
    gate,
    toolCode: row.code,
  });

  if (!decision.allowed) {
    throw new AuthorizationError(
      403,
      `This tool requires a purchase or a higher plan (gate: ${gate})`
    );
  }

  return { user, tool: { code: row.code, name: row.name, gate }, reason: decision.reason };
}

/** All sessions for a user, for an "active devices" screen. */
export async function listUserSessions(userId: number) {
  return query<RowDataPacket & { id: number }>(
    `SELECT id, created_at, last_seen_at, expires_at, ip_address, user_agent
       FROM sessions
      WHERE user_id = ? AND revoked_at IS NULL AND expires_at > NOW()
      ORDER BY last_seen_at DESC`,
    [userId]
  );
}
