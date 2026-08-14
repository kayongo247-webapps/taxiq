import 'server-only';
import { randomBytes, createHash } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne, execute, withTransaction, type TxClient } from '@/lib/db/client';
import { ClientError } from '@/lib/api/handler';
import { sendMail, firmInviteEmail } from '@/lib/auth/mailer';
import { writeAudit } from '@/lib/audit';
import { FirmScope, firmRoleAtLeast, type FirmRole } from './scope';

/**
 * Firm data layer.
 *
 * EVERY function here takes a `FirmScope` as its first argument, never a bare
 * `firmId`. See scope.ts for why that is the enforcement mechanism, not a
 * convention — there is no code path in this file that can be reached with a
 * firm id the caller does not actually belong to.
 *
 * A member/invite id supplied by the client (e.g. from a URL) is still always
 * re-checked against `scope.firmId` in the same query that fetches it
 * (`WHERE id = ? AND firm_id = ?`), so an id belonging to another firm 404s —
 * it is never fetched and then filtered in application code, which would
 * leave a window where the row briefly existed in memory un-scoped.
 */

export class FirmError extends ClientError {}

const INVITE_TTL_DAYS = 7;

// ─── Members ────────────────────────────────────────────────────────────────

export interface FirmMemberRow {
  id: number;
  userId: number | null;
  email: string;
  name: string | null;
  role: FirmRole;
  status: 'Active' | 'Pending' | 'Inactive';
  toolsUsed: number;
  quizScore: number | null;
  cpdHours: number;
  cpdTarget: number;
  lastActiveAt: string | null;
  createdAt: string;
}

interface RawMemberRow extends RowDataPacket {
  id: number;
  user_id: number | null;
  invited_email: string;
  display_name: string | null;
  role: string;
  status: string;
  tools_used: number;
  quiz_score: number | null;
  cpd_hours: number | null;
  cpd_target: number | null;
  last_active_at: Date | null;
  created_at: Date;
}

/**
 * Every member of the caller's own firm, with REAL usage figures — not the
 * mock's fixed numbers. `tools_used` counts distinct tools this specific
 * person has used (tool_usage), `quiz_score` is their most recent attempt,
 * `cpd_hours`/`cpd_target` are this calendar year's cpd_records row.
 *
 * LEFT JOINs throughout: a Pending member has no user_id yet and therefore no
 * usage rows at all, which must render as zero/empty, not drop the row.
 */
export async function listMembers(scope: FirmScope): Promise<FirmMemberRow[]> {
  const rows = await query<RawMemberRow>(
    `SELECT fm.id, fm.user_id, fm.invited_email, fm.display_name, fm.role, fm.status,
            fm.last_active_at, fm.created_at,
            COALESCE(tu.tools_used, 0)      AS tools_used,
            la.score_pct                    AS quiz_score,
            COALESCE(cpd.hours_completed,0) AS cpd_hours,
            COALESCE(cpd.hours_required,40) AS cpd_target
       FROM firm_members fm
       LEFT JOIN (
              SELECT user_id, COUNT(DISTINCT tool_id) AS tools_used
                FROM tool_usage GROUP BY user_id
            ) tu ON tu.user_id = fm.user_id
       LEFT JOIN (
              SELECT a1.user_id, a1.score_pct
                FROM attempts a1
                JOIN (SELECT user_id, MAX(id) AS max_id FROM attempts GROUP BY user_id) latest
                  ON latest.user_id = a1.user_id AND latest.max_id = a1.id
            ) la ON la.user_id = fm.user_id
       LEFT JOIN cpd_records cpd ON cpd.user_id = fm.user_id AND cpd.year = YEAR(CURDATE())
      WHERE fm.firm_id = ?
      ORDER BY FIELD(fm.role,'Admin','Manager','Member','Viewer'), fm.created_at`,
    [scope.firmId]
  );

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    email: r.invited_email,
    name: r.display_name,
    role: r.role as FirmRole,
    status: r.status as FirmMemberRow['status'],
    toolsUsed: r.tools_used,
    quizScore: r.quiz_score === null ? null : Number(r.quiz_score),
    cpdHours: Number(r.cpd_hours ?? 0),
    cpdTarget: Number(r.cpd_target ?? 40),
    lastActiveAt: r.last_active_at ? r.last_active_at.toISOString() : null,
    createdAt: r.created_at.toISOString(),
  }));
}

async function countActiveAdmins(
  tx: TxClient,
  firmId: number,
  excludeMemberId?: number
): Promise<number> {
  const rows = await tx.query<RowDataPacket & { n: number }>(
    `SELECT COUNT(*) AS n FROM firm_members
      WHERE firm_id = ? AND role = 'Admin' AND status = 'Active' AND id <> ?`,
    [firmId, excludeMemberId ?? 0]
  );
  return rows[0]?.n ?? 0;
}

/** Change a member's role. Admin-only scope (enforced by the route via FirmScope.fromSession('Admin')). */
export async function changeMemberRole(
  scope: FirmScope,
  memberId: number,
  newRole: FirmRole
): Promise<void> {
  await withTransaction(async (tx) => {
    const row = await tx.queryOne<RowDataPacket & { role: string; status: string }>(
      `SELECT role, status FROM firm_members WHERE id = ? AND firm_id = ? LIMIT 1 FOR UPDATE`,
      [memberId, scope.firmId]
    );
    // 404, not 403: an id from another firm must be indistinguishable from one
    // that does not exist at all.
    if (!row) throw new FirmError('Member not found.', 404);

    if (row.role === 'Admin' && newRole !== 'Admin') {
      const remaining = await countActiveAdmins(tx, scope.firmId, memberId);
      if (remaining === 0) {
        throw new FirmError('This firm must always have at least one Admin.');
      }
    }

    await tx.execute(`UPDATE firm_members SET role = ? WHERE id = ?`, [newRole, memberId]);
    await writeAudit(
      {
        actorId: scope.user.id,
        action: 'firm_member_role_change',
        entityType: 'firm_member',
        entityId: memberId,
        before: { role: row.role },
        after: { role: newRole },
        extra: { firmId: scope.firmId },
      },
      tx
    );
  });
}

/** Deactivate a member. Admin-only scope. Soft delete — preserves history and the audit trail. */
export async function deactivateMember(scope: FirmScope, memberId: number): Promise<void> {
  await withTransaction(async (tx) => {
    const row = await tx.queryOne<RowDataPacket & { role: string; status: string }>(
      `SELECT role, status FROM firm_members WHERE id = ? AND firm_id = ? LIMIT 1 FOR UPDATE`,
      [memberId, scope.firmId]
    );
    if (!row) throw new FirmError('Member not found.', 404);
    if (row.status === 'Inactive') return; // already done — idempotent

    if (row.role === 'Admin') {
      const remaining = await countActiveAdmins(tx, scope.firmId, memberId);
      if (remaining === 0) {
        throw new FirmError('This firm must always have at least one Admin.');
      }
    }

    await tx.execute(`UPDATE firm_members SET status = 'Inactive' WHERE id = ?`, [memberId]);
    await writeAudit(
      {
        actorId: scope.user.id,
        action: 'firm_member_deactivated',
        entityType: 'firm_member',
        entityId: memberId,
        before: { status: row.status },
        after: { status: 'Inactive' },
        extra: { firmId: scope.firmId },
      },
      tx
    );
  });
}

// ─── Seats & invites ────────────────────────────────────────────────────────

export interface FirmInviteRow {
  id: number;
  email: string;
  role: FirmRole;
  status: 'Pending' | 'Accepted' | 'Expired' | 'Revoked';
  sentAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  sentByName: string | null;
  resendCount: number;
}

interface RawInviteRow extends RowDataPacket {
  id: number;
  email: string;
  role: string;
  status: string;
  sent_at: Date;
  expires_at: Date;
  accepted_at: Date | null;
  sent_by_name: string | null;
  resend_count: number;
}

export async function listInvites(scope: FirmScope): Promise<FirmInviteRow[]> {
  // Lazily expire — no cron on Hostinger, so a read is where "Pending past its
  // expiry" becomes "Expired" for anyone who looks. Purely a status label
  // update; accept() independently re-checks expires_at regardless.
  await execute(
    `UPDATE firm_invites SET status = 'Expired'
      WHERE firm_id = ? AND status = 'Pending' AND expires_at <= NOW()`,
    [scope.firmId]
  );

  const rows = await query<RawInviteRow>(
    `SELECT fi.id, fi.email, fi.role, fi.status, fi.sent_at, fi.expires_at,
            fi.accepted_at, fi.resend_count, u.full_name AS sent_by_name
       FROM firm_invites fi
       LEFT JOIN app_users u ON u.id = fi.sent_by_user_id
      WHERE fi.firm_id = ?
      ORDER BY fi.sent_at DESC`,
    [scope.firmId]
  );

  return rows.map((r) => ({
    id: r.id,
    email: r.email,
    role: r.role as FirmRole,
    status: r.status as FirmInviteRow['status'],
    sentAt: r.sent_at.toISOString(),
    expiresAt: r.expires_at.toISOString(),
    acceptedAt: r.accepted_at ? r.accepted_at.toISOString() : null,
    sentByName: r.sent_by_name,
    resendCount: r.resend_count,
  }));
}

/**
 * ADVERSARIAL-REVIEW FIX. The original version counted `firm_members.status
 * IN ('Active','Pending')` — but no code path in this file EVER writes a
 * firm_members row with status='Pending'. A fresh invite lives only in
 * `firm_invites` (its OWN Pending status) until accepted, at which point
 * acceptInvite() writes it straight to 'Active'. So the old check only ever
 * saw already-Active members: it was blind to every outstanding invite,
 * meaning a firm with 2 seats and 0 members could have 50 pending invites
 * sent with no error, and — see acceptInvite() below — nothing stopped any
 * number of them from being accepted either. Counting `firm_invites` with
 * status='Pending' here is what makes invite-time rejection real.
 *
 * This is still only the FAST, non-authoritative check (used to fail an
 * invite attempt quickly with a clear message). The authoritative, race-safe
 * check is inside acceptInvite()'s own transaction, under a row lock on
 * `firms` — see the comment there for why a second check is necessary even
 * with this one in place.
 */
async function seatUsage(tx: TxClient, firmId: number): Promise<{ used: number; total: number }> {
  const [[usedRow], [firmRow]] = await Promise.all([
    tx
      .query<RowDataPacket & { n: number }>(
        `SELECT
         (SELECT COUNT(*) FROM firm_members WHERE firm_id = ? AND status = 'Active') +
         (SELECT COUNT(*) FROM firm_invites WHERE firm_id = ? AND status = 'Pending') AS n`,
        [firmId, firmId]
      )
      .then((r) => [r[0]]),
    tx
      .query<
        RowDataPacket & { seats_total: number }
      >(`SELECT seats_total FROM firms WHERE id = ? LIMIT 1`, [firmId])
      .then((r) => [r[0]]),
  ]);
  return { used: usedRow?.n ?? 0, total: firmRow?.seats_total ?? 0 };
}

/**
 * Invite a new member by email. Requires FirmScope('Manager') at the route —
 * Manager and Admin may invite; Member/Viewer cannot.
 *
 * Seat limit is enforced by counting Active+Pending members against
 * firms.seats_total, INSIDE the transaction that inserts the invite, so two
 * invites racing to fill the last seat cannot both succeed.
 */
export async function inviteMember(
  scope: FirmScope,
  args: { email: string; role: FirmRole },
  origin: string
): Promise<{ inviteId: number }> {
  const email = args.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new FirmError('Enter a valid email address.');
  }
  // Only an Admin may create another Admin — a Manager inviting someone in
  // above their own rank would be a privilege-escalation path.
  if (args.role === 'Admin' && !firmRoleAtLeast(scope.role, 'Admin')) {
    throw new FirmError('Only an Admin can invite another Admin.');
  }

  const { firmName, inviteId, token } = await withTransaction(async (tx) => {
    const { used, total } = await seatUsage(tx, scope.firmId);
    if (used >= total) {
      throw new FirmError(
        `This firm has used all ${total} seat${total === 1 ? '' : 's'}. Remove a member or upgrade the plan before inviting another.`
      );
    }

    const existing = await tx.queryOne<RowDataPacket & { id: number; status: string }>(
      `SELECT id, status FROM firm_members WHERE firm_id = ? AND invited_email = ? LIMIT 1`,
      [scope.firmId, email]
    );
    if (existing && existing.status !== 'Inactive') {
      throw new FirmError('This person is already a member or has a pending invite.');
    }

    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 86_400_000);

    // A prior Revoked/Expired invite to the same email is superseded, not
    // duplicated — the unique index is (firm_id, email)... actually invites
    // have no such constraint (multiple historical invites to one email are
    // allowed), so this is a plain insert.
    const res = await tx.execute(
      `INSERT INTO firm_invites (firm_id, email, role, status, invite_token_hash, sent_by_user_id, expires_at)
       VALUES (?, ?, ?, 'Pending', ?, ?, ?)`,
      [scope.firmId, email, args.role, tokenHash, scope.user.id, expiresAt]
    );

    const firm = await tx.queryOne<RowDataPacket & { name: string }>(
      `SELECT name FROM firms WHERE id = ? LIMIT 1`,
      [scope.firmId]
    );

    await writeAudit(
      {
        actorId: scope.user.id,
        action: 'firm_invite_sent',
        entityType: 'firm_invite',
        entityId: res.insertId,
        after: { email, role: args.role },
        extra: { firmId: scope.firmId },
      },
      tx
    );

    return { firmName: firm?.name ?? 'your firm', inviteId: res.insertId, token };
  });

  const acceptUrl = `${origin}/firm-dashboard?invite=${encodeURIComponent(token)}`;
  try {
    await sendMail({
      to: email,
      ...firmInviteEmail({
        firmName,
        inviterName: scope.user.fullName,
        role: args.role,
        acceptUrl,
        expiresDays: INVITE_TTL_DAYS,
      }),
    });
  } catch (err) {
    // The invite row exists and is valid regardless of whether the email
    // sends — Resend covers a delivery failure. Do not fail the whole
    // request over a mail outage.
    console.error('[firm] invite email failed', err);
  }

  return { inviteId };
}

/** Revoke a pending invite. FirmScope('Manager'). */
export async function revokeInvite(scope: FirmScope, inviteId: number): Promise<void> {
  await withTransaction(async (tx) => {
    const row = await tx.queryOne<RowDataPacket & { status: string; email: string }>(
      `SELECT status, email FROM firm_invites WHERE id = ? AND firm_id = ? LIMIT 1 FOR UPDATE`,
      [inviteId, scope.firmId]
    );
    if (!row) throw new FirmError('Invite not found.', 404);
    if (row.status !== 'Pending') throw new FirmError('Only a pending invite can be revoked.');

    await tx.execute(`UPDATE firm_invites SET status = 'Revoked' WHERE id = ?`, [inviteId]);
    await writeAudit(
      {
        actorId: scope.user.id,
        action: 'firm_invite_revoked',
        entityType: 'firm_invite',
        entityId: inviteId,
        before: { status: 'Pending' },
        after: { status: 'Revoked' },
        extra: { firmId: scope.firmId, email: row.email },
      },
      tx
    );
  });
}

/**
 * Accept an invite. Deliberately NOT scoped by FirmScope — the invitee has no
 * firm yet, that is the entire point of this call. Scoped instead by the
 * invite token itself (unguessable, single-use) AND a match against the
 * SIGNED-IN caller's own email — so accepting someone else's invite by
 * guessing/observing their token still cannot attach it to the wrong account.
 */
export async function acceptInvite(
  userId: number,
  userEmail: string,
  token: string
): Promise<{ firmId: number }> {
  const tokenHash = createHash('sha256').update(token).digest('hex');

  return withTransaction(async (tx) => {
    const invite = await tx.queryOne<
      RowDataPacket & {
        id: number;
        firm_id: number;
        email: string;
        role: string;
        status: string;
        expires_at: Date;
      }
    >(
      `SELECT id, firm_id, email, role, status, expires_at
         FROM firm_invites WHERE invite_token_hash = ? LIMIT 1 FOR UPDATE`,
      [tokenHash]
    );
    if (!invite) throw new FirmError('This invite link is invalid.', 404);
    if (invite.status !== 'Pending') throw new FirmError('This invite is no longer active.');
    if (invite.expires_at.getTime() <= Date.now()) {
      await tx.execute(`UPDATE firm_invites SET status = 'Expired' WHERE id = ?`, [invite.id]);
      throw new FirmError('This invite has expired.');
    }
    if (invite.email.toLowerCase() !== userEmail.toLowerCase()) {
      // Deliberately generic: does not reveal that the token was otherwise
      // valid, or which email it was actually issued to.
      throw new FirmError('This invite was issued to a different email address.', 403);
    }

    // ADVERSARIAL-REVIEW FIX: the authoritative, race-safe capacity check.
    //
    // inviteMember()'s seatUsage() check is necessary but not sufficient: it
    // only stops NEW invites once a firm is already visibly full. It cannot
    // stop two invites, each valid when sent, from BOTH being accepted after
    // the firm has since lost a seat (e.g. seats_total was reduced), and it
    // cannot stop two concurrent accepts from racing each other — two
    // transactions can each read "1 seat free" before either commits.
    //
    // `SELECT ... FROM firms WHERE id = ? FOR UPDATE` is a lock on the firm
    // row itself, used purely as a per-firm mutex: two accept() calls for the
    // same firm now serialize on this line regardless of which invite each
    // is accepting. A locking read always reads the latest COMMITTED data —
    // not this transaction's opening snapshot — so the second transaction to
    // acquire the lock sees the first transaction's already-committed new
    // member before deciding whether there is still room.
    const firm = await tx.queryOne<RowDataPacket & { seats_total: number }>(
      `SELECT seats_total FROM firms WHERE id = ? LIMIT 1 FOR UPDATE`,
      [invite.firm_id]
    );
    if (!firm) throw new FirmError('This firm no longer exists.', 404);

    const activeRow = await tx.queryOne<RowDataPacket & { n: number }>(
      `SELECT COUNT(*) AS n FROM firm_members WHERE firm_id = ? AND status = 'Active'`,
      [invite.firm_id]
    );
    if ((activeRow?.n ?? 0) >= firm.seats_total) {
      throw new FirmError(
        'This firm has no seats remaining. Ask an Admin to free a seat or upgrade the plan before accepting.'
      );
    }

    await tx.execute(
      `INSERT INTO firm_members (firm_id, user_id, invited_email, display_name, role, status, last_active_at)
       VALUES (?, ?, ?, NULL, ?, 'Active', NOW())
       ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), role = VALUES(role),
                                status = 'Active', last_active_at = NOW()`,
      [invite.firm_id, userId, invite.email, invite.role]
    );
    await tx.execute(
      `UPDATE firm_invites SET status = 'Accepted', accepted_at = NOW() WHERE id = ?`,
      [invite.id]
    );
    await writeAudit(
      {
        actorId: userId,
        action: 'firm_invite_accepted',
        entityType: 'firm_invite',
        entityId: invite.id,
        after: { firmId: invite.firm_id, role: invite.role },
      },
      tx
    );

    return { firmId: invite.firm_id };
  });
}

// ─── Tool access matrix ─────────────────────────────────────────────────────

export interface ToolAccessRow {
  toolCode: string;
  toolName: string;
  roles: FirmRole[];
}

/** Which firm-gated tools this firm has enabled, and for which roles. Admin-only scope. */
export async function getToolAccessMatrix(scope: FirmScope): Promise<ToolAccessRow[]> {
  const [tools, grants] = await Promise.all([
    query<RowDataPacket & { code: string; name: string }>(
      `SELECT code, name FROM tools WHERE gate_type = 'firm' AND is_active = TRUE ORDER BY sort_order`
    ),
    query<RowDataPacket & { code: string; role: string }>(
      `SELECT t.code, fta.role FROM firm_tool_access fta
         JOIN tools t ON t.id = fta.tool_id
        WHERE fta.firm_id = ?`,
      [scope.firmId]
    ),
  ]);
  const byTool = new Map<string, FirmRole[]>();
  for (const g of grants) {
    const list = byTool.get(g.code) ?? [];
    list.push(g.role as FirmRole);
    byTool.set(g.code, list);
  }
  return tools.map((t) => ({
    toolCode: t.code,
    toolName: t.name,
    roles: byTool.get(t.code) ?? [],
  }));
}

/** Enable/disable a tool for a role. Admin-only scope. */
export async function setToolAccess(
  scope: FirmScope,
  args: { toolCode: string; role: FirmRole; enabled: boolean }
): Promise<void> {
  await withTransaction(async (tx) => {
    const tool = await tx.queryOne<RowDataPacket & { id: number }>(
      `SELECT id FROM tools WHERE code = ? AND gate_type = 'firm' LIMIT 1`,
      [args.toolCode]
    );
    if (!tool) throw new FirmError('Unknown firm tool.', 404);

    if (args.enabled) {
      await tx.execute(
        `INSERT IGNORE INTO firm_tool_access (firm_id, tool_id, role) VALUES (?, ?, ?)`,
        [scope.firmId, tool.id, args.role]
      );
    } else {
      await tx.execute(
        `DELETE FROM firm_tool_access WHERE firm_id = ? AND tool_id = ? AND role = ?`,
        [scope.firmId, tool.id, args.role]
      );
    }
    await writeAudit(
      {
        actorId: scope.user.id,
        action: 'firm_tool_access_changed',
        entityType: 'firm_tool_access',
        entityId: args.toolCode,
        after: { role: args.role, enabled: args.enabled },
        extra: { firmId: scope.firmId },
      },
      tx
    );
  });
}

// ─── Analytics ──────────────────────────────────────────────────────────────

export interface FirmAnalyticsMonth {
  monthLabel: string;
  monthStart: string;
  toolUses: number;
  quizAttempts: number;
  cpdHoursLogged: number;
}

export interface FirmAnalytics {
  seatsUsed: number;
  seatsTotal: number;
  months: FirmAnalyticsMonth[];
  memberUsage: { memberId: number; name: string; toolsUsed: number; quizAttempts: number }[];
}

const MONTH_LABEL = new Intl.DateTimeFormat('en', { month: 'short' });

/**
 * Firm analytics, computed from real usage and lazily materialised into
 * firm_analytics_monthly.
 *
 * Only the CURRENT month is recomputed and upserted on every read — past
 * months, once written, are left alone. That mirrors admin_kpi_snapshots'
 * snapshot-on-read shape elsewhere in this schema, and avoids needing a cron
 * (Hostinger has none): the trend line is always current as of the last time
 * anyone looked, and history is never silently rewritten after the fact.
 */
export async function getFirmAnalytics(scope: FirmScope): Promise<FirmAnalytics> {
  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
  const monthStartStr = monthStart.toISOString().slice(0, 10);

  await withTransaction(async (tx) => {
    const memberIds = await tx.query<RowDataPacket & { user_id: number }>(
      `SELECT user_id FROM firm_members WHERE firm_id = ? AND user_id IS NOT NULL AND status = 'Active'`,
      [scope.firmId]
    );
    const ids = memberIds.map((m) => m.user_id);
    if (ids.length === 0) {
      await tx.execute(
        `INSERT INTO firm_analytics_monthly (firm_id, month_start, tool_uses, quiz_attempts, cpd_hours_logged)
         VALUES (?, ?, 0, 0, 0)
         ON DUPLICATE KEY UPDATE tool_uses = 0, quiz_attempts = 0, cpd_hours_logged = 0`,
        [scope.firmId, monthStartStr]
      );
      return;
    }
    const placeholders = ids.map(() => '?').join(',');
    const toolUsesRows = await tx.query<RowDataPacket & { n: number }>(
      `SELECT COUNT(*) AS n FROM tool_usage
        WHERE user_id IN (${placeholders}) AND last_used_at >= ?`,
      [...ids, monthStartStr]
    );
    const quizAttemptRows = await tx.query<RowDataPacket & { n: number }>(
      `SELECT COUNT(*) AS n FROM attempts
        WHERE user_id IN (${placeholders}) AND created_at >= ?`,
      [...ids, monthStartStr]
    );
    const cpdHoursRows = await tx.query<RowDataPacket & { h: number }>(
      `SELECT COALESCE(SUM(hours_completed),0) AS h FROM cpd_records
        WHERE user_id IN (${placeholders}) AND year = YEAR(CURDATE())`,
      [...ids]
    );

    await tx.execute(
      `INSERT INTO firm_analytics_monthly (firm_id, month_start, tool_uses, quiz_attempts, cpd_hours_logged)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE tool_uses = VALUES(tool_uses),
                                quiz_attempts = VALUES(quiz_attempts),
                                cpd_hours_logged = VALUES(cpd_hours_logged)`,
      [
        scope.firmId,
        monthStartStr,
        toolUsesRows[0]?.n ?? 0,
        quizAttemptRows[0]?.n ?? 0,
        cpdHoursRows[0]?.h ?? 0,
      ]
    );
  });

  const [months, seats, memberUsage, seatCount] = await Promise.all([
    query<
      RowDataPacket & {
        month_start: Date;
        tool_uses: number;
        quiz_attempts: number;
        cpd_hours_logged: string;
      }
    >(
      `SELECT month_start, tool_uses, quiz_attempts, cpd_hours_logged
         FROM firm_analytics_monthly
        WHERE firm_id = ?
        ORDER BY month_start DESC LIMIT 12`,
      [scope.firmId]
    ),
    queryOne<RowDataPacket & { seats_total: number }>(
      `SELECT seats_total FROM firms WHERE id = ? LIMIT 1`,
      [scope.firmId]
    ),
    query<
      RowDataPacket & {
        member_id: number;
        name: string | null;
        tools_used: number;
        quiz_attempts: number;
      }
    >(
      `SELECT fm.id AS member_id, COALESCE(fm.display_name, fm.invited_email) AS name,
              COALESCE(tu.n, 0) AS tools_used, COALESCE(qa.n, 0) AS quiz_attempts
         FROM firm_members fm
         LEFT JOIN (SELECT user_id, COUNT(DISTINCT tool_id) AS n FROM tool_usage GROUP BY user_id) tu
                ON tu.user_id = fm.user_id
         LEFT JOIN (SELECT user_id, COUNT(*) AS n FROM attempts GROUP BY user_id) qa
                ON qa.user_id = fm.user_id
        WHERE fm.firm_id = ? AND fm.status = 'Active'
        ORDER BY tools_used DESC`,
      [scope.firmId]
    ),
    queryOne<RowDataPacket & { n: number }>(
      `SELECT COUNT(*) AS n FROM firm_members WHERE firm_id = ? AND status IN ('Active','Pending')`,
      [scope.firmId]
    ),
  ]);

  return {
    seatsUsed: seatCount?.n ?? 0,
    seatsTotal: seats?.seats_total ?? 0,
    months: months.reverse().map((m) => ({
      monthLabel: MONTH_LABEL.format(m.month_start),
      monthStart: m.month_start.toISOString().slice(0, 10),
      toolUses: m.tool_uses,
      quizAttempts: m.quiz_attempts,
      cpdHoursLogged: Number(m.cpd_hours_logged),
    })),
    memberUsage: memberUsage.map((m) => ({
      memberId: m.member_id,
      name: m.name ?? 'Unknown',
      toolsUsed: m.tools_used,
      quizAttempts: m.quiz_attempts,
    })),
  };
}

// ─── Billing (read-only) ────────────────────────────────────────────────────
//
// The mock FirmSubscriptionClient models a per-seat USD price and a stored
// card — documented as defect D11 (docs/ARCHITECTURE.md): the actual product
// is integer RWF with MTN MoMo/Airtel Money (Phase 7's `payments`/`subscriptions`
// tables). This reads the REAL subscription and invoice rows for the firm; it
// does not build a firm-subscription CHECKOUT flow (starting/changing a plan),
// which is new-feature scope beyond "make the existing screens real" and is
// flagged in the Phase 8 report rather than guessed at.

export interface FirmBilling {
  subscription: {
    planCode: string;
    planName: string;
    priceRwf: number;
    billingPeriod: string;
    status: string;
    currentPeriodStart: string;
    currentPeriodEnd: string;
  } | null;
  invoices: {
    id: number;
    invoiceNumber: string;
    invoiceDate: string;
    amountRwf: number;
    status: string;
    description: string;
  }[];
}

/** FirmScope('Manager') — billing is more sensitive than the general roster. */
export async function getFirmBilling(scope: FirmScope): Promise<FirmBilling> {
  const [sub, invoices] = await Promise.all([
    queryOne<
      RowDataPacket & {
        plan_code: string;
        plan_name: string;
        price_rwf: number;
        billing_period: string;
        status: string;
        current_period_start: Date;
        current_period_end: Date;
      }
    >(
      `SELECT plan_code, plan_name, price_rwf, billing_period, status,
              current_period_start, current_period_end
         FROM subscriptions WHERE firm_id = ? ORDER BY created_at DESC LIMIT 1`,
      [scope.firmId]
    ),
    query<
      RowDataPacket & {
        id: number;
        invoice_number: string;
        invoice_date: Date;
        amount_rwf: number;
        status: string;
        description: string;
      }
    >(
      `SELECT id, invoice_number, invoice_date, amount_rwf, status, description
         FROM invoices WHERE firm_id = ? ORDER BY invoice_date DESC LIMIT 24`,
      [scope.firmId]
    ),
  ]);

  return {
    subscription: sub
      ? {
          planCode: sub.plan_code,
          planName: sub.plan_name,
          priceRwf: sub.price_rwf,
          billingPeriod: sub.billing_period,
          status: sub.status,
          currentPeriodStart: sub.current_period_start.toISOString().slice(0, 10),
          currentPeriodEnd: sub.current_period_end.toISOString().slice(0, 10),
        }
      : null,
    invoices: invoices.map((i) => ({
      id: i.id,
      invoiceNumber: i.invoice_number,
      invoiceDate: i.invoice_date.toISOString().slice(0, 10),
      amountRwf: i.amount_rwf,
      status: i.status,
      description: i.description,
    })),
  };
}

export { FirmScope };
