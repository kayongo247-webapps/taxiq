import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { queryOne } from '@/lib/db/client';
import { requireSession, AuthorizationError, type SessionUser } from '@/lib/auth/session';

/**
 * Firm tenancy boundary.
 *
 * THE RULE THIS FILE EXISTS TO ENFORCE (Phase 8 brief, rule a): every
 * firm-scoped query is filtered by a firm_id derived from the session, never
 * from a request parameter — and the query helper is written so that
 * forgetting the filter is hard, not just documented as a convention.
 *
 * "Hard to forget" here means a TYPE-LEVEL constraint, not a comment: no
 * function in lib/data/firm.ts accepts a bare `firmId: number`. Every one of
 * them takes a `FirmScope`, and FirmScope has a PRIVATE constructor — the only
 * way to obtain one is `FirmScope.fromSession()`, which reads firm_id out of
 * `firm_members` keyed on the session's own user_id. A route handler cannot
 * accidentally thread a client-supplied firm id into a data function, because
 * there is no code path that turns a raw number into a FirmScope. If a future
 * change adds a `firmId` parameter to a firm data function, that is the
 * regression to catch in review — it re-opens exactly the hole this exists to
 * close.
 *
 * A caller who needs to reach across tenants (a Super Admin support view) is
 * NOT what this class is for — that is a separate, explicitly audited path
 * through lib/admin, never through FirmScope.
 */

export type FirmRole = 'Admin' | 'Manager' | 'Member' | 'Viewer';

interface MembershipRow extends RowDataPacket {
  member_id: number;
  firm_id: number;
  role: string;
  status: string;
}

const ROLE_RANK: Record<FirmRole, number> = { Viewer: 0, Member: 1, Manager: 2, Admin: 3 };

/** Does `have` satisfy a requirement of at least `need`? */
export function firmRoleAtLeast(have: FirmRole, need: FirmRole): boolean {
  return ROLE_RANK[have] >= ROLE_RANK[need];
}

export class FirmScope {
  private constructor(
    readonly firmId: number,
    readonly memberId: number,
    readonly role: FirmRole,
    readonly user: SessionUser
  ) {}

  /**
   * The only constructor. Resolves the caller's OWN active firm membership
   * from the database — nothing here reads a request body, query string, or
   * header. A signed-in user with no active membership gets 403, not an
   * arbitrary firm.
   *
   * `requiredRole` when given must be met or exceeded (Admin > Manager >
   * Member > Viewer) or this throws 403. Checking it here, once, means route
   * handlers cannot forget the check — they ask for the role they need and
   * either get a valid scope or an exception, never a scope they must
   * remember to validate themselves.
   */
  static async fromSession(requiredRole?: FirmRole): Promise<FirmScope> {
    const user = await requireSession();

    const row = await queryOne<MembershipRow>(
      `SELECT id AS member_id, firm_id, role, status
         FROM firm_members
        WHERE user_id = ? AND status = 'Active'
        ORDER BY created_at DESC
        LIMIT 1`,
      [user.id]
    );
    if (!row) {
      throw new AuthorizationError(403, 'No active firm membership');
    }

    const role = row.role as FirmRole;
    if (requiredRole && !firmRoleAtLeast(role, requiredRole)) {
      throw new AuthorizationError(403, `This action requires the ${requiredRole} role or higher`);
    }

    return new FirmScope(row.firm_id, row.member_id, role, user);
  }
}
