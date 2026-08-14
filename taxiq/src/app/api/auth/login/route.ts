import { NextResponse } from 'next/server';
import { queryOne, execute } from '@/lib/db/client';
import type { RowDataPacket } from 'mysql2/promise';
import { passwordHasher, DUMMY_HASH } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { assertSameOrigin, clientIp } from '@/lib/auth/csrf';
import { checkRateLimit, recordAttempt } from '@/lib/auth/rateLimit';
import { apiError, handleAuthError, readJson, normalizeEmail, NO_STORE } from '@/lib/auth/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** One message for every failure mode. Never says which part was wrong. */
const GENERIC_FAILURE = 'Email or password is incorrect.';

interface UserRow extends RowDataPacket {
  id: number;
  password_hash: string;
  is_active: number;
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);

    const ip = clientIp(request);
    const body = await readJson(request);
    const email = normalizeEmail(body?.email);
    const password = typeof body?.password === 'string' ? body.password : '';

    // Rate-limit before touching the database for credentials.
    const limit = await checkRateLimit({ action: 'login', email, ip });
    if (limit.blocked) {
      await recordAttempt({
        action: 'login',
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

    if (!email || !password) {
      await recordAttempt({ action: 'login', email, ip, success: false, reason: 'malformed' });
      return apiError(400, GENERIC_FAILURE, NO_STORE);
    }

    const user = await queryOne<UserRow>(
      `SELECT id, password_hash, is_active FROM app_users WHERE email = ? LIMIT 1`,
      [email]
    );

    // ACCOUNT ENUMERATION DEFENCE: when the email is unknown we still run a
    // full hash verification against a dummy, so the response takes the same
    // ~50-100ms as a real failed password. Returning early here would let an
    // attacker distinguish "no such user" from "wrong password" by timing.
    const storedHash = user?.password_hash ?? DUMMY_HASH;
    const passwordOk = await passwordHasher.verify(password, storedHash);

    if (!user || !passwordOk || user.is_active !== 1) {
      const reason = !user ? 'no_such_user' : !passwordOk ? 'bad_password' : 'inactive';
      await recordAttempt({ action: 'login', email, ip, success: false, reason });
      return apiError(401, GENERIC_FAILURE, NO_STORE);
    }

    // Transparently upgrade a hash stored with weaker parameters.
    if (passwordHasher.needsRehash(storedHash)) {
      try {
        const fresh = await passwordHasher.hash(password);
        await execute(`UPDATE app_users SET password_hash = ? WHERE id = ?`, [fresh, user.id]);
      } catch {
        /* a failed rehash must never fail an otherwise valid login */
      }
    }

    await createSession(user.id, { ip, userAgent: request.headers.get('user-agent') });
    await recordAttempt({ action: 'login', email, ip, success: true });

    // No role in the response body — the client is told only that it worked.
    // Anything it needs comes from /api/auth/session, which reads the session.
    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return handleAuthError(err);
  }
}
