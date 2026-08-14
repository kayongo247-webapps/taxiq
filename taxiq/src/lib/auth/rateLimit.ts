import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { queryOne, execute } from '@/lib/db/client';

/**
 * Login/signup rate limiting and the auth audit log — one table, because a
 * failed-attempt log IS the rate limiter's state.
 *
 * Stored in MySQL rather than in memory on purpose. The previous build used an
 * in-process counter, which resets on every redeploy — and on Hostinger a
 * redeploy is how you ship, so an attacker could clear their own budget by
 * waiting for one. A table also survives moving to more than one Node process.
 *
 * Cost: one INSERT and one COUNT per attempt. At this scale that is nothing
 * next to the ~50-100ms the password hash already takes.
 */

const WINDOW_MINUTES = Number(process.env.AUTH_RATELIMIT_WINDOW_MIN ?? 15);
const MAX_PER_EMAIL = Number(process.env.AUTH_RATELIMIT_EMAIL_MAX ?? 8);
const MAX_PER_IP = Number(process.env.AUTH_RATELIMIT_IP_MAX ?? 25);

export type AuthAction = 'login' | 'signup' | 'password_reset_request' | 'password_reset_confirm';

/**
 * Record an attempt.
 *
 * `email` is stored in full for successful and failed logins alike so an
 * operator can investigate a compromised account. It is already in app_users;
 * hashing it here would buy nothing and make investigation impossible.
 */
export async function recordAttempt(args: {
  action: AuthAction;
  email: string | null;
  ip: string | null;
  success: boolean;
  reason?: string | null;
}): Promise<void> {
  try {
    await execute(
      `INSERT INTO auth_attempts (action, email, ip_address, success, reason)
       VALUES (?, ?, ?, ?, ?)`,
      [
        args.action,
        args.email ? args.email.toLowerCase().slice(0, 190) : null,
        args.ip,
        args.success ? 1 : 0,
        args.reason?.slice(0, 120) ?? null,
      ]
    );
  } catch {
    // Never let audit logging break authentication itself.
  }
}

export interface RateLimitVerdict {
  blocked: boolean;
  retryAfterSeconds: number;
  reason?: 'email' | 'ip';
}

interface CountRow extends RowDataPacket {
  n: number;
}

/**
 * Are there too many recent FAILURES for this email or IP?
 *
 * Only failures count. A user who signs in successfully ten times is not
 * attacking anyone, and locking them out would be the attack.
 */
export async function checkRateLimit(args: {
  action: AuthAction;
  email: string | null;
  ip: string | null;
}): Promise<RateLimitVerdict> {
  const windowSeconds = WINDOW_MINUTES * 60;

  if (args.email) {
    const row = await queryOne<CountRow>(
      `SELECT COUNT(*) AS n FROM auth_attempts
        WHERE action = ? AND email = ? AND success = 0
          AND created_at > DATE_SUB(NOW(), INTERVAL ? MINUTE)`,
      [args.action, args.email.toLowerCase(), WINDOW_MINUTES]
    );
    if ((row?.n ?? 0) >= MAX_PER_EMAIL) {
      return { blocked: true, retryAfterSeconds: windowSeconds, reason: 'email' };
    }
  }

  if (args.ip) {
    const row = await queryOne<CountRow>(
      `SELECT COUNT(*) AS n FROM auth_attempts
        WHERE ip_address = ? AND success = 0
          AND created_at > DATE_SUB(NOW(), INTERVAL ? MINUTE)`,
      [args.ip, WINDOW_MINUTES]
    );
    if ((row?.n ?? 0) >= MAX_PER_IP) {
      return { blocked: true, retryAfterSeconds: windowSeconds, reason: 'ip' };
    }
  }

  return { blocked: false, retryAfterSeconds: 0 };
}

/** Housekeeping: attempts older than 30 days have no investigative value. */
export async function purgeOldAttempts(): Promise<number> {
  const r = await execute(
    `DELETE FROM auth_attempts WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)`
  );
  return r.affectedRows;
}
