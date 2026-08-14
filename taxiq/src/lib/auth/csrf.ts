import 'server-only';

/**
 * CSRF protection for mutating routes.
 *
 * Two independent layers, because neither is complete alone:
 *
 *  1. SameSite=Lax on the session cookie. The browser will not attach it to a
 *     cross-site POST/PUT/DELETE at all, which defeats the classic hidden-form
 *     attack without any token. Lax (not Strict) so that following an ordinary
 *     link into the app keeps you signed in.
 *
 *  2. Origin checking, enforced here. Covers the cases Lax does not: older
 *     browsers, and any future same-site subdomain that turns hostile. Modern
 *     browsers always send Origin on mutating requests, so a MISSING Origin on
 *     a state-changing call is itself suspicious.
 *
 * A token would add a third layer but also a failure mode — token desync after
 * a redeploy logs everyone out of their forms. Origin checking is stronger per
 * unit of complexity here. Say the word if you want tokens as well.
 */

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Origins allowed to make mutating requests. */
function allowedOrigins(): string[] {
  const configured = process.env.APP_ORIGIN;
  const list = configured ? [configured] : [];
  if (process.env.NODE_ENV !== 'production') {
    list.push('http://localhost:4028', 'http://127.0.0.1:4028');
  }
  return list;
}

export class CsrfError extends Error {
  readonly status = 403 as const;
  constructor(message: string) {
    super(message);
    this.name = 'CsrfError';
  }
}

/**
 * Throw unless the request originates from this application.
 *
 * Call at the top of EVERY mutating Route Handler and Server Action.
 */
export function assertSameOrigin(request: Request): void {
  if (!MUTATING.has(request.method.toUpperCase())) return;

  const allowed = allowedOrigins();
  if (allowed.length === 0) {
    // Fail closed. An unset APP_ORIGIN in production is a misconfiguration, and
    // guessing the origin from the Host header would let an attacker supply it.
    throw new CsrfError('APP_ORIGIN is not configured; refusing mutating request');
  }

  const origin = request.headers.get('origin');
  if (origin) {
    if (!allowed.includes(origin)) {
      throw new CsrfError('Cross-origin request rejected');
    }
    return;
  }

  // No Origin header: fall back to Referer, which older clients still send.
  const referer = request.headers.get('referer');
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!allowed.includes(refOrigin)) {
        throw new CsrfError('Cross-origin request rejected');
      }
      return;
    } catch {
      throw new CsrfError('Malformed Referer on mutating request');
    }
  }

  throw new CsrfError('Missing Origin and Referer on mutating request');
}

/**
 * Number of trusted reverse proxies between the internet and this Node process.
 * On Hostinger's managed hosting that is exactly one (their proxy → the app).
 * Override via env only if the topology changes.
 */
const TRUSTED_PROXY_COUNT = Math.max(1, Number(process.env.TRUSTED_PROXY_COUNT ?? 1));

/**
 * Client IP for rate limiting and the audit log.
 *
 * ── WHY NOT THE LEFT-MOST X-Forwarded-For ENTRY ─────────────────────────────
 * X-Forwarded-For is a list that each proxy APPENDS to. The left-most entry is
 * whatever the FIRST hop claimed — and the first hop is the client, so it is
 * fully attacker-controlled. Trusting it (as this code originally did) let an
 * attacker send `X-Forwarded-For: 9.9.9.9` and be attributed to a fresh IP on
 * every request, handing them an unlimited number of per-IP rate-limit budgets.
 * Verified: rotating the header reset the per-IP limiter every time.
 *
 * The trustworthy entry is the one written by OUR OWN proxy — the (N)th from the
 * RIGHT, where N = the number of proxies we control. An attacker can prepend
 * fakes, but those land to the LEFT of the real value and are ignored. A
 * spoofed header can therefore no longer forge the recorded IP.
 *
 * With no XFF header at all (direct local connection, tests) we fall back to
 * x-real-ip and then to null.
 */
export function clientIp(request: Request): string | null {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) {
    const parts = fwd
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      // Take the entry our trusted proxy appended: N-th from the right.
      // Clamp so a short chain (fewer hops than configured) yields the
      // left-most real entry rather than undefined.
      const idx = Math.max(0, parts.length - TRUSTED_PROXY_COUNT);
      const ip = parts[idx];
      if (ip) return ip.slice(0, 45);
    }
  }
  return request.headers.get('x-real-ip')?.slice(0, 45) ?? null;
}
