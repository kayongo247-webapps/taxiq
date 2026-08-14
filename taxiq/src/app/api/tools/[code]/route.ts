import { NextResponse } from 'next/server';
import { queryOne } from '@/lib/db/client';
import type { RowDataPacket } from 'mysql2/promise';
import { requireToolAccess } from '@/lib/auth/session';
import { handleAuthError, apiError, NO_STORE } from '@/lib/auth/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/tools/:code — the data behind a single tool.
 *
 * THIS IS THE ROUTE THE AUTHORIZATION TEST TARGETS.
 *
 * The gate is read from the `tools` table and compared against the role on the
 * SESSION. Nothing the client sends participates in the decision: no header, no
 * query parameter, no body field, no cookie other than the opaque session token.
 * A `free` session asking for a `firm`-gated tool gets 403 and no payload —
 * including no tool name, description, or price, since leaking the shape of a
 * paid product to someone who has not paid is still a leak.
 */

interface ToolRow extends RowDataPacket {
  code: string;
  name: string;
  description: string | null;
  category: string;
  gate_type: string;
  price_rwf: number | null;
  time_estimate: string | null;
  last_verified: string | null;
  href: string | null;
}

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;

    if (typeof code !== 'string' || !/^[a-z0-9-]{1,64}$/.test(code)) {
      return apiError(400, 'Invalid tool code', NO_STORE);
    }

    // Throws AuthorizationError(403) when the session's role fails the gate.
    // Every line below this point is unreachable without entitlement.
    // Only `user` is needed here — the gate itself was already enforced inside.
    const { user } = await requireToolAccess(code);

    const row = await queryOne<ToolRow>(
      `SELECT code, name, description, category, gate_type, price_rwf,
              time_estimate, last_verified, href
         FROM tools
        WHERE code = ? AND is_active = TRUE
        LIMIT 1`,
      [code]
    );
    if (!row) return apiError(403, 'Tool not found or unavailable', NO_STORE);

    return NextResponse.json(
      {
        tool: {
          code: row.code,
          name: row.name,
          description: row.description,
          category: row.category,
          gate: row.gate_type,
          priceRwf: row.price_rwf,
          timeEstimate: row.time_estimate,
          lastVerified: row.last_verified,
          href: row.href,
        },
        // Echoed so a caller can see which identity was used. Derived from the
        // session, never from the request.
        grantedTo: user ? { role: user.role } : { role: 'free' },
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (err) {
    return handleAuthError(err);
  }
}
