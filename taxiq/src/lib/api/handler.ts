import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError, type ZodType } from 'zod';
import { requireSession, AuthorizationError, type SessionUser } from '@/lib/auth/session';
import { assertSameOrigin, CsrfError } from '@/lib/auth/csrf';

/**
 * Shared wrapper for authenticated Route Handlers.
 *
 * Every data endpoint added in Phase 5 goes through this so that authentication,
 * CSRF, input validation and error shaping cannot be forgotten one route at a
 * time. The session is resolved server-side (Phase 4); nothing the client sends
 * influences identity or role.
 */

export const NO_STORE: HeadersInit = { 'Cache-Control': 'no-store, private' };

/**
 * Base class for "the request was well-formed JSON but the data layer
 * rejected it against the database" — a submitted question id that does not
 * belong to the paper, a question already retired, and so on. zod's .strict()
 * schemas catch shape errors before a query ever runs; this catches the
 * referential ones a schema cannot express. Any lib/data/* module may throw a
 * subclass and get a clean 400 instead of falling through to the generic 500.
 */
export class ClientError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, { status: 200, headers: NO_STORE, ...init });
}

export function jsonError(status: number, message: string, details?: unknown) {
  return NextResponse.json(
    details === undefined ? { error: message } : { error: message, details },
    { status, headers: NO_STORE }
  );
}

/** Map any thrown error to a response without leaking internals. */
export function toErrorResponse(err: unknown) {
  if (err instanceof AuthorizationError) return jsonError(err.status, err.message);
  if (err instanceof CsrfError) return jsonError(403, 'Request rejected');
  if (err instanceof ClientError) return jsonError(err.status, err.message);
  if (err instanceof ZodError) {
    // Field-level messages are safe: they describe the client's own input.
    //
    // Zod's default text for a rejected unknown key is `path: ""` with the
    // message "Invalid input", which tells a caller nothing about WHICH field
    // was refused. Since every mutation schema here is .strict() — deliberately,
    // so `role` or `isAdmin` in a body cannot be silently ignored — that was the
    // most likely 400 to hit and the least useful one to receive. Name the keys.
    return jsonError(
      400,
      'Invalid input',
      err.issues.map((i) => {
        const issue = i as typeof i & { keys?: string[]; options?: unknown[] };
        if (issue.code === 'unrecognized_keys' && issue.keys?.length) {
          return {
            path: issue.keys.join(', '),
            message: `Unrecognised field${issue.keys.length > 1 ? 's' : ''}: ${issue.keys.join(', ')}. This endpoint does not accept ${issue.keys.length > 1 ? 'them' : 'it'}.`,
          };
        }
        if (issue.options?.length) {
          return {
            path: i.path.join('.') || '(root)',
            message: `Expected one of: ${issue.options.join(', ')}.`,
          };
        }
        return { path: i.path.join('.') || '(root)', message: i.message };
      })
    );
  }
  console.error('[api] unhandled error:', err);
  return jsonError(500, 'Something went wrong');
}

/** GET handler requiring a signed-in user. */
export function authedGet<T>(fn: (user: SessionUser, request: Request) => Promise<T>) {
  return async (request: Request) => {
    try {
      const user = await requireSession();
      return jsonOk(await fn(user, request));
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}

/**
 * Mutating handler requiring a signed-in user, a same-origin request, and a
 * body that satisfies `schema`.
 */
export function authedMutation<S extends ZodType, T>(
  schema: S,
  fn: (input: import('zod').infer<S>, user: SessionUser, request: Request) => Promise<T>
) {
  return async (request: Request) => {
    try {
      assertSameOrigin(request);
      const user = await requireSession();

      let raw: unknown;
      try {
        raw = await request.json();
      } catch {
        return jsonError(400, 'Expected a JSON body');
      }

      const input = schema.parse(raw);
      return jsonOk(await fn(input, user, request));
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}
