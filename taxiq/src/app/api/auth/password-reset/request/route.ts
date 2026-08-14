import { NextResponse } from 'next/server';
import { randomBytes, createHash } from 'node:crypto';
import { queryOne, execute } from '@/lib/db/client';
import type { RowDataPacket } from 'mysql2/promise';
import { assertSameOrigin, clientIp } from '@/lib/auth/csrf';
import { checkRateLimit, recordAttempt } from '@/lib/auth/rateLimit';
import { sendMail, passwordResetEmail } from '@/lib/auth/mailer';
import { apiError, handleAuthError, readJson, normalizeEmail, NO_STORE } from '@/lib/auth/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TOKEN_TTL_MINUTES = Number(process.env.AUTH_RESET_TTL_MIN ?? 30);

interface IdRow extends RowDataPacket {
  id: number;
}

/**
 * Start a password reset.
 *
 * The response is IDENTICAL whether or not the address is registered. This is
 * the single most enumeration-sensitive endpoint in the app: it accepts a bare
 * email and, done naively, answers "does this person have an account?" to
 * anybody who asks.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);

    const ip = clientIp(request);
    const body = await readJson(request);
    const email = normalizeEmail(body?.email);

    const limit = await checkRateLimit({ action: 'password_reset_request', email, ip });
    if (limit.blocked) {
      await recordAttempt({
        action: 'password_reset_request',
        email,
        ip,
        success: false,
        reason: `rate_limited:${limit.reason}`,
      });
      return apiError(429, 'Too many attempts. Try again later.', {
        ...NO_STORE,
        'Retry-After': String(limit.retryAfterSeconds),
      });
    }

    // Same body, same status, for every outcome below.
    const genericResponse = NextResponse.json(
      { ok: true, message: 'If that address has an account, a reset link is on its way.' },
      { status: 200, headers: NO_STORE }
    );

    if (!email) return genericResponse;

    const user = await queryOne<IdRow>(
      `SELECT id FROM app_users WHERE email = ? AND is_active = TRUE LIMIT 1`,
      [email]
    );

    if (!user) {
      await recordAttempt({
        action: 'password_reset_request',
        email,
        ip,
        success: false,
        reason: 'no_such_user',
      });
      return genericResponse;
    }

    // Invalidate any outstanding tokens so only the newest link works.
    await execute(
      `UPDATE password_reset_tokens SET used_at = NOW()
        WHERE user_id = ? AND used_at IS NULL AND expires_at > NOW()`,
      [user.id]
    );

    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MINUTES * 60_000);

    await execute(
      `INSERT INTO password_reset_tokens (token_hash, user_id, expires_at, ip_address)
       VALUES (?, ?, ?, ?)`,
      [tokenHash, user.id, expiresAt, ip]
    );

    const origin = process.env.APP_ORIGIN ?? new URL(request.url).origin;
    const resetUrl = `${origin}/sign-up-login-screen?reset=${encodeURIComponent(token)}`;

    try {
      await sendMail({ to: email, ...passwordResetEmail(resetUrl, TOKEN_TTL_MINUTES) });
      await recordAttempt({ action: 'password_reset_request', email, ip, success: true });
    } catch (mailErr) {
      // Log it, but still answer generically — a mail outage must not become an
      // account-existence oracle.
      console.error('[auth] reset mail failed:', mailErr);
      await recordAttempt({
        action: 'password_reset_request',
        email,
        ip,
        success: false,
        reason: 'mail_failed',
      });
    }

    return genericResponse;
  } catch (err) {
    return handleAuthError(err);
  }
}
