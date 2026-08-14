import 'server-only';
import { NextResponse } from 'next/server';
import { AuthorizationError } from './session';
import { CsrfError } from './csrf';

/**
 * Uniform error responses.
 *
 * Bodies carry a short, generic message and nothing else. No stack traces, no
 * SQL, no "user not found" — the client learns only that it may not proceed.
 * The detailed reason goes to auth_attempts and the server log.
 */
export function apiError(status: number, message: string, extraHeaders?: HeadersInit) {
  return NextResponse.json({ error: message }, { status, headers: extraHeaders });
}

/** Map a thrown error to a response without leaking internals. */
export function handleAuthError(err: unknown) {
  if (err instanceof AuthorizationError) {
    return apiError(err.status, err.message);
  }
  if (err instanceof CsrfError) {
    return apiError(err.status, 'Request rejected');
  }
  console.error('[auth] unhandled error:', err);
  return apiError(500, 'Something went wrong');
}

/** Parse a JSON body defensively — a malformed body is a 400, never a 500. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Trim, lowercase, and sanity-check an email. Not full RFC validation — enough. */
export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  if (email.length < 3 || email.length > 190) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

/** Responses that must never be cached by a browser, proxy, or the framework. */
export const NO_STORE: HeadersInit = { 'Cache-Control': 'no-store, private' };
