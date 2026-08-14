import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { queryOne, execute } from '@/lib/db/client';
import type { RowDataPacket } from 'mysql2/promise';
import { passwordHasher, validatePassword } from '@/lib/auth/password';
import { revokeAllSessions } from '@/lib/auth/session';
import { assertSameOrigin, clientIp } from '@/lib/auth/csrf';
import { checkRateLimit, recordAttempt } from '@/lib/auth/rateLimit';
import { apiError, handleAuthError, readJson, NO_STORE } from '@/lib/auth/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface TokenRow extends RowDataPacket {
  id: number;
  user_id: number;
  email: string;
}

/** Redeem a reset token and set a new password. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);

    const ip = clientIp(request);
    const body = await readJson(request);
    const token = typeof body?.token === 'string' ? body.token : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    const limit = await checkRateLimit({ action: 'password_reset_confirm', email: null, ip });
    if (limit.blocked) {
      return apiError(429, 'Too many attempts. Try again later.', {
        ...NO_STORE,
        'Retry-After': String(limit.retryAfterSeconds),
      });
    }

    const pwError = validatePassword(password);
    if (pwError) return apiError(400, pwError, NO_STORE);

    if (!token || token.length > 200) {
      await recordAttempt({
        action: 'password_reset_confirm',
        email: null,
        ip,
        success: false,
        reason: 'malformed_token',
      });
      return apiError(400, 'This reset link is invalid or has expired.', NO_STORE);
    }

    const tokenHash = createHash('sha256').update(token).digest('hex');
    const row = await queryOne<TokenRow>(
      `SELECT t.id, t.user_id, u.email
         FROM password_reset_tokens t
         JOIN app_users u ON u.id = t.user_id
        WHERE t.token_hash = ?
          AND t.used_at IS NULL
          AND t.expires_at > NOW()
          AND u.is_active = TRUE
        LIMIT 1`,
      [tokenHash]
    );

    if (!row) {
      await recordAttempt({
        action: 'password_reset_confirm',
        email: null,
        ip,
        success: false,
        reason: 'invalid_or_expired',
      });
      // One message for expired, already-used, and never-existed alike.
      return apiError(400, 'This reset link is invalid or has expired.', NO_STORE);
    }

    const newHash = await passwordHasher.hash(password);

    await execute(
      `UPDATE app_users SET password_hash = ?, password_changed_at = NOW() WHERE id = ?`,
      [newHash, row.user_id]
    );
    // Single use.
    await execute(`UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?`, [row.id]);

    // A password reset must end every existing session. If the account was
    // taken over, the attacker's cookie dies here — otherwise resetting the
    // password would lock the owner out of nothing at all.
    await revokeAllSessions(row.user_id);

    await recordAttempt({ action: 'password_reset_confirm', email: row.email, ip, success: true });

    return NextResponse.json(
      { ok: true, message: 'Password updated. Sign in with your new password.' },
      { status: 200, headers: NO_STORE }
    );
  } catch (err) {
    return handleAuthError(err);
  }
}
