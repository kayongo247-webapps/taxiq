import { NextResponse } from 'next/server';
import { queryOne, execute } from '@/lib/db/client';
import type { RowDataPacket } from 'mysql2/promise';
import { passwordHasher, validatePassword } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { assertSameOrigin, clientIp } from '@/lib/auth/csrf';
import { checkRateLimit, recordAttempt } from '@/lib/auth/rateLimit';
import { apiError, handleAuthError, readJson, normalizeEmail, NO_STORE } from '@/lib/auth/http';
import { isPersona, personaToRole, type Persona } from '@/lib/auth/access';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface IdRow extends RowDataPacket {
  id: number;
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);

    const ip = clientIp(request);
    const body = await readJson(request);
    const email = normalizeEmail(body?.email);
    const password = typeof body?.password === 'string' ? body.password : '';
    const fullName = typeof body?.fullName === 'string' ? body.fullName.trim().slice(0, 160) : '';
    const personaRaw = body?.persona;

    const limit = await checkRateLimit({ action: 'signup', email, ip });
    if (limit.blocked) {
      await recordAttempt({
        action: 'signup',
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

    if (!email) {
      await recordAttempt({
        action: 'signup',
        email: null,
        ip,
        success: false,
        reason: 'bad_email',
      });
      return apiError(400, 'Enter a valid email address.', NO_STORE);
    }
    if (!fullName) {
      return apiError(400, 'Enter your name.', NO_STORE);
    }
    const pwError = validatePassword(password);
    if (pwError) {
      await recordAttempt({ action: 'signup', email, ip, success: false, reason: 'weak_password' });
      return apiError(400, pwError, NO_STORE);
    }
    if (!isPersona(personaRaw)) {
      return apiError(400, 'Choose Student, Practitioner, or Firm.', NO_STORE);
    }
    const persona: Persona = personaRaw;

    // PERSONA IS NOT A ROLE. Every new account starts on 'free'; the tier is
    // raised only by the payment webhook or an admin. Without this, anyone
    // could take the firm tier by selecting a radio button at signup.
    const role = personaToRole(persona);

    const existing = await queryOne<IdRow>(`SELECT id FROM app_users WHERE email = ? LIMIT 1`, [
      email,
    ]);

    // Hash regardless, so a taken address costs the same time as a free one.
    const passwordHash = await passwordHasher.hash(password);

    if (existing) {
      await recordAttempt({ action: 'signup', email, ip, success: false, reason: 'email_taken' });
      // ACCOUNT ENUMERATION DEFENCE: the response is deliberately the same
      // shape as success and does NOT confirm that the address is registered.
      // Cost: a user who forgot they had an account gets a slightly opaque
      // message instead of "email already in use". See the report — this is the
      // one place where the no-enumeration rule and signup UX genuinely
      // conflict, and it is your call which way it goes.
      return NextResponse.json(
        {
          ok: true,
          signedIn: false,
          message: 'If that address was available, your account is ready. Try signing in.',
        },
        { status: 200, headers: NO_STORE }
      );
    }

    const result = await execute(
      `INSERT INTO app_users (email, password_hash, password_changed_at, full_name, role, is_admin)
       VALUES (?, ?, NOW(), ?, ?, FALSE)`,
      [email, passwordHash, fullName, role]
    );
    const userId = result.insertId;

    await execute(`INSERT INTO user_profiles (user_id, persona) VALUES (?, ?)`, [userId, persona]);
    await execute(`INSERT INTO user_notification_preferences (user_id) VALUES (?)`, [userId]);

    await createSession(userId, { ip, userAgent: request.headers.get('user-agent') });
    await recordAttempt({ action: 'signup', email, ip, success: true });

    return NextResponse.json({ ok: true, signedIn: true }, { status: 201, headers: NO_STORE });
  } catch (err) {
    return handleAuthError(err);
  }
}
