import 'server-only';
import { execute, type TxClient } from '@/lib/db/client';

/**
 * The one writer for `super_admin_audit_events`.
 *
 * Used by BOTH firm-admin actions (invite, role change, seat revoke) and
 * true super-admin actions (config edit, tool price change, user role grant).
 * The brief's rule (f) — "every privileged action writes to
 * super_admin_audit_events" — sits in the Super Admin section of the document
 * but is not scoped to super-admin actors only; the table itself is generic
 * (actor_id/action/entity_type/entity_id/detail), and a firm Admin revoking a
 * teammate's seat is exactly the kind of action a firm owner would want to
 * audit later. One table, one writer, every privileged mutation in the app.
 *
 * `before`/`after` are folded into `detail` as `{before, after, ...extra}`
 * rather than given their own columns, because the table already ships with a
 * single JSON `detail` column (Phase 2) and adding parallel `before_json`/
 * `after_json` columns would just be two ways to store the same thing.
 */
export interface AuditEntry {
  actorId: number | null;
  action: string;
  entityType: string;
  entityId: string | number | null;
  before?: unknown;
  after?: unknown;
  /** Anything else worth recording that isn't a before/after pair. */
  extra?: Record<string, unknown>;
  ip?: string | null;
}

/**
 * Accepts an optional TxClient so an audit row can commit atomically with the
 * mutation it describes — a firm invite that succeeds but whose audit write
 * fails (or vice versa) is exactly the kind of gap rule (f) exists to close.
 * Falls back to the pool when no transaction is open (e.g. a pure read-review
 * action that still needs auditing, like a config read is not audited but a
 * config write always runs inside a transaction anyway).
 */
export async function writeAudit(entry: AuditEntry, tx?: TxClient): Promise<void> {
  const detail = JSON.stringify({
    before: entry.before ?? null,
    after: entry.after ?? null,
    ...(entry.extra ?? {}),
  });

  const run = tx ? tx.execute.bind(tx) : execute;
  await run(
    `INSERT INTO super_admin_audit_events
       (actor_id, action, entity_type, entity_id, detail, ip_address)
     VALUES (?, ?, ?, ?, ?, INET6_ATON(?))`,
    [
      entry.actorId,
      entry.action,
      entry.entityType,
      entry.entityId ?? null,
      detail,
      entry.ip ?? null,
    ]
  );
}
