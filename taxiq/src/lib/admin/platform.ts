import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne, withTransaction } from '@/lib/db/client';
import { ClientError } from '@/lib/api/handler';
import { writeAudit } from '@/lib/audit';

/**
 * Super Admin: platform config, tools registry, user/role administration.
 *
 * All four mutating exports here (config edit, tool edit, user role change)
 * are called from routes gated by requireElevatedSuperAdmin — see
 * lib/auth/superAdmin.ts. This file does not re-check elevation itself; it
 * trusts the caller passed a route-level check, same division of labour as
 * FirmScope trusting a route already resolved the right role.
 */

export class AdminError extends ClientError {}

// ─── Platform config ────────────────────────────────────────────────────────

export interface ConfigItem {
  key: string;
  value: string;
  valueType: 'int' | 'decimal' | 'string' | 'date' | 'bool';
  description: string | null;
  updatedAt: string;
}

export async function listConfig(): Promise<ConfigItem[]> {
  const rows = await query<
    RowDataPacket & {
      config_key: string;
      config_value: string;
      value_type: string;
      description: string | null;
      updated_at: Date;
    }
  >(
    `SELECT config_key, config_value, value_type, description, updated_at FROM platform_config ORDER BY config_key`
  );
  return rows.map((r) => ({
    key: r.config_key,
    value: r.config_value,
    valueType: r.value_type as ConfigItem['valueType'],
    description: r.description,
    updatedAt: r.updated_at.toISOString(),
  }));
}

/** Type-check a value against its declared value_type before it is stored as a string. */
function validateConfigValue(valueType: string, value: string): string | null {
  switch (valueType) {
    case 'int':
      return /^-?\d+$/.test(value) ? null : 'Must be a whole number.';
    case 'decimal':
      return /^-?\d+(\.\d+)?$/.test(value) ? null : 'Must be a number.';
    case 'bool':
      return value === 'true' || value === 'false' ? null : 'Must be "true" or "false".';
    case 'date':
      return !Number.isNaN(Date.parse(value)) ? null : 'Must be a valid ISO date.';
    default:
      return null; // 'string' accepts anything
  }
}

export async function updateConfig(actorId: number, key: string, value: string): Promise<void> {
  await withTransaction(async (tx) => {
    const row = await tx.queryOne<RowDataPacket & { config_value: string; value_type: string }>(
      `SELECT config_value, value_type FROM platform_config WHERE config_key = ? LIMIT 1 FOR UPDATE`,
      [key]
    );
    if (!row) throw new AdminError('Unknown config key.', 404);

    const problem = validateConfigValue(row.value_type, value);
    if (problem) throw new AdminError(problem);

    await tx.execute(`UPDATE platform_config SET config_value = ? WHERE config_key = ?`, [
      value,
      key,
    ]);
    await writeAudit(
      {
        actorId,
        action: 'platform_config_edit',
        entityType: 'platform_config',
        entityId: key,
        before: { value: row.config_value },
        after: { value },
      },
      tx
    );
  });
}

// ─── Tools registry ─────────────────────────────────────────────────────────

export interface ToolAdminRow {
  code: string;
  name: string;
  category: string;
  gateType: string;
  priceRwf: number | null;
  isActive: boolean;
}

export async function listToolsForAdmin(): Promise<ToolAdminRow[]> {
  const rows = await query<
    RowDataPacket & {
      code: string;
      name: string;
      category: string;
      gate_type: string;
      price_rwf: number | null;
      is_active: number;
    }
  >(`SELECT code, name, category, gate_type, price_rwf, is_active FROM tools ORDER BY sort_order`);
  return rows.map((r) => ({
    code: r.code,
    name: r.name,
    category: r.category,
    gateType: r.gate_type,
    priceRwf: r.price_rwf,
    isActive: r.is_active === 1,
  }));
}

const PACK_LADDER = new Set([1000, 2000, 2500, 3000]);

export interface ToolPatch {
  gateType?: 'free' | 'pack' | 'firm' | 'premium';
  priceRwf?: number | null;
  isActive?: boolean;
}

/**
 * Edit a tool's gate/price/active state. This is the whole point of rule (e):
 * "changing a price must not need a deploy" — it is a row update, live
 * immediately, with the CLAUDE.md pack ladder enforced in application code
 * (clear error message) backed by the database CHECK constraint (migration
 * 022) as the real guarantee.
 */
export async function updateTool(actorId: number, code: string, patch: ToolPatch): Promise<void> {
  await withTransaction(async (tx) => {
    const row = await tx.queryOne<
      RowDataPacket & { gate_type: string; price_rwf: number | null; is_active: number }
    >(`SELECT gate_type, price_rwf, is_active FROM tools WHERE code = ? LIMIT 1 FOR UPDATE`, [
      code,
    ]);
    if (!row) throw new AdminError('Unknown tool.', 404);

    const nextGate = patch.gateType ?? row.gate_type;
    const nextPrice = patch.priceRwf !== undefined ? patch.priceRwf : row.price_rwf;

    if (nextGate === 'pack') {
      if (nextPrice === null || !PACK_LADDER.has(nextPrice)) {
        throw new AdminError('Pack tools must be priced 1,000 / 2,000 / 2,500 / 3,000 RWF.');
      }
    } else if (nextPrice !== null) {
      throw new AdminError(
        'Only pack tools carry a price. Set gate to "pack" first, or clear the price.'
      );
    }

    const sets: string[] = [];
    const params: (string | number | null)[] = [];
    if (patch.gateType !== undefined) {
      sets.push('gate_type = ?');
      params.push(patch.gateType);
    }
    if (patch.priceRwf !== undefined) {
      sets.push('price_rwf = ?');
      params.push(patch.priceRwf);
    }
    if (patch.isActive !== undefined) {
      sets.push('is_active = ?');
      params.push(patch.isActive ? 1 : 0);
    }
    if (sets.length === 0) return;

    await tx.execute(`UPDATE tools SET ${sets.join(', ')} WHERE code = ?`, [...params, code]);
    await writeAudit(
      {
        actorId,
        action: 'tool_registry_edit',
        entityType: 'tool',
        entityId: code,
        before: { gateType: row.gate_type, priceRwf: row.price_rwf, isActive: row.is_active === 1 },
        after: {
          gateType: nextGate,
          priceRwf: nextPrice,
          isActive: patch.isActive ?? row.is_active === 1,
        },
      },
      tx
    );
  });
}

// ─── User / role administration ────────────────────────────────────────────

export interface UserAdminRow {
  id: number;
  email: string;
  fullName: string;
  role: string;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isActive: boolean;
  isDemo: boolean;
  createdAt: string;
}

export async function listUsers(args: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<{
  users: UserAdminRow[];
  total: number;
  page: number;
  pageSize: number;
}> {
  const page = Math.max(1, Math.trunc(args.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Math.trunc(args.pageSize ?? 25)));
  const offset = (page - 1) * pageSize;

  const where = args.search?.trim() ? 'WHERE email LIKE ? OR full_name LIKE ?' : '';
  const params = args.search?.trim() ? [`%${args.search.trim()}%`, `%${args.search.trim()}%`] : [];

  const countRow = await queryOne<RowDataPacket & { n: number }>(
    `SELECT COUNT(*) AS n FROM app_users ${where}`,
    params
  );
  const rows = await query<
    RowDataPacket & {
      id: number;
      email: string;
      full_name: string;
      role: string;
      is_admin: number;
      is_super_admin: number;
      is_active: number;
      is_demo: number;
      created_at: Date;
    }
  >(
    `SELECT id, email, full_name, role, is_admin, is_super_admin, is_active, is_demo, created_at
       FROM app_users ${where}
      ORDER BY created_at DESC
      LIMIT ${pageSize} OFFSET ${offset}`,
    params
  );

  return {
    users: rows.map((r) => ({
      id: r.id,
      email: r.email,
      fullName: r.full_name,
      role: r.role,
      isAdmin: r.is_admin === 1,
      isSuperAdmin: r.is_super_admin === 1,
      isActive: r.is_active === 1,
      isDemo: r.is_demo === 1,
      createdAt: r.created_at.toISOString(),
    })),
    total: countRow?.n ?? 0,
    page,
    pageSize,
  };
}

export interface UserPatch {
  role?: 'free' | 'student' | 'practitioner' | 'firm' | 'admin';
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  isActive?: boolean;
}

/**
 * Change a user's role/admin flags/active state.
 *
 * SELF-LOCKOUT GUARD: an actor may not remove their own is_super_admin or
 * is_active. Without this, the only super admin account could deactivate or
 * demote itself with no other account able to reverse it — the same class of
 * mistake the "at least one Admin" guard in lib/firm/data.ts exists to
 * prevent, at platform scope instead of firm scope.
 */
export async function updateUser(
  actorId: number,
  targetUserId: number,
  patch: UserPatch
): Promise<void> {
  if (actorId === targetUserId) {
    if (patch.isSuperAdmin === false) {
      throw new AdminError(
        'You cannot remove your own Super Admin access. Have another Super Admin do it.'
      );
    }
    if (patch.isActive === false) {
      throw new AdminError('You cannot deactivate your own account.');
    }
  }

  await withTransaction(async (tx) => {
    const row = await tx.queryOne<
      RowDataPacket & {
        role: string;
        is_admin: number;
        is_super_admin: number;
        is_active: number;
      }
    >(
      `SELECT role, is_admin, is_super_admin, is_active FROM app_users WHERE id = ? LIMIT 1 FOR UPDATE`,
      [targetUserId]
    );
    if (!row) throw new AdminError('User not found.', 404);

    const sets: string[] = [];
    const params: (string | number)[] = [];
    if (patch.role !== undefined) {
      sets.push('role = ?');
      params.push(patch.role);
    }
    if (patch.isAdmin !== undefined) {
      sets.push('is_admin = ?');
      params.push(patch.isAdmin ? 1 : 0);
    }
    if (patch.isSuperAdmin !== undefined) {
      sets.push('is_super_admin = ?');
      params.push(patch.isSuperAdmin ? 1 : 0);
    }
    if (patch.isActive !== undefined) {
      sets.push('is_active = ?');
      params.push(patch.isActive ? 1 : 0);
    }
    if (sets.length === 0) return;

    await tx.execute(`UPDATE app_users SET ${sets.join(', ')} WHERE id = ?`, [
      ...params,
      targetUserId,
    ]);

    // A deactivated or role-demoted user's existing sessions must not linger —
    // otherwise "deactivate this account" is cosmetic until the token expires.
    if (patch.isActive === false || patch.isSuperAdmin === false) {
      await tx.execute(
        `UPDATE sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL`,
        [targetUserId]
      );
    }

    await writeAudit(
      {
        actorId,
        action: 'user_role_change',
        entityType: 'app_user',
        entityId: targetUserId,
        before: {
          role: row.role,
          isAdmin: row.is_admin === 1,
          isSuperAdmin: row.is_super_admin === 1,
          isActive: row.is_active === 1,
        },
        after: patch,
      },
      tx
    );
  });
}

// ─── Audit log ──────────────────────────────────────────────────────────────

export interface AuditEventRow {
  id: number;
  actorName: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  detail: unknown;
  createdAt: string;
}

export async function listAuditLog(args: {
  page?: number;
  pageSize?: number;
  action?: string;
}): Promise<{
  events: AuditEventRow[];
  total: number;
  page: number;
  pageSize: number;
}> {
  const page = Math.max(1, Math.trunc(args.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Math.trunc(args.pageSize ?? 50)));
  const offset = (page - 1) * pageSize;

  const where = args.action ? 'WHERE ae.action = ?' : '';
  const params = args.action ? [args.action] : [];

  const countRow = await queryOne<RowDataPacket & { n: number }>(
    `SELECT COUNT(*) AS n FROM super_admin_audit_events ae ${where}`,
    params
  );
  const rows = await query<
    RowDataPacket & {
      id: number;
      actor_name: string | null;
      action: string;
      entity_type: string | null;
      entity_id: string | null;
      detail: unknown;
      created_at: Date;
    }
  >(
    `SELECT ae.id, u.full_name AS actor_name, ae.action, ae.entity_type, ae.entity_id, ae.detail, ae.created_at
       FROM super_admin_audit_events ae
       LEFT JOIN app_users u ON u.id = ae.actor_id
       ${where}
      ORDER BY ae.created_at DESC
      LIMIT ${pageSize} OFFSET ${offset}`,
    params
  );

  return {
    events: rows.map((r) => ({
      id: r.id,
      actorName: r.actor_name,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      detail: typeof r.detail === 'string' ? JSON.parse(r.detail) : r.detail,
      createdAt: r.created_at.toISOString(),
    })),
    total: countRow?.n ?? 0,
    page,
    pageSize,
  };
}
