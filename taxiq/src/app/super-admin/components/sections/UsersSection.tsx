'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { PencilSquareIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { Skeleton } from '@/components/states/DataStates';
import { useElevatedFetch } from '../useElevatedFetch';
import ReauthModal from '../ReauthModal';

interface AdminUser {
  id: number;
  email: string;
  fullName: string;
  role: string;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isActive: boolean;
  isDemo: boolean;
}
const ROLES = ['free', 'student', 'practitioner', 'firm', 'admin'] as const;

/**
 * User & role administration. Every write requires step-up re-auth
 * (requireElevatedSuperAdmin) — granting or revoking someone else's access is
 * the textbook destructive admin action (rule g). Self-lockout (removing your
 * own Super Admin or deactivating yourself) is refused server-side
 * (lib/admin/platform.ts::updateUser); the error surfaces here unchanged.
 */
export default function UsersSection() {
  const { run, reauthModalOpen, reauthing, reauthError, submitPassword, cancelReauth } =
    useElevatedFetch();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(() => {
    const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    fetch(`/api/admin/users${qs}`, { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d: { users: AdminUser[] }) => setUsers(d.users));
  }, [search]);
  useEffect(load, [load]);

  const save = async (
    patch: Partial<Pick<AdminUser, 'role' | 'isAdmin' | 'isSuperAdmin' | 'isActive'>>
  ) => {
    if (!editing) return;
    setSaveError(null);
    const res = await run(() =>
      fetch(`/api/admin/users/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(patch),
      })
    );
    const data = await res.json().catch(() => null);
    if (res.ok) {
      setEditing(null);
      load();
    } else if (data?.error !== 'REAUTH_REQUIRED') setSaveError(data?.error ?? 'Could not save.');
  };

  return (
    <div className="flex flex-col gap-4">
      <ReauthModal
        open={reauthModalOpen}
        busy={reauthing}
        error={reauthError}
        onSubmit={submitPassword}
        onCancel={cancelReauth}
      />
      <h2 className="font-display font-bold text-xl text-foreground">Users</h2>
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by email or name…"
        className="input-field text-sm max-w-sm"
      />

      {!users ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl divide-y divide-border">
          {users.map((u) => (
            <div key={u.id} className="flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <p className="font-medium text-foreground">
                  {u.fullName}{' '}
                  {u.isDemo && <span className="text-xs text-muted-foreground">(demo)</span>}
                </p>
                <p className="text-xs text-muted-foreground">{u.email}</p>
                <div className="flex gap-1.5 mt-1.5 flex-wrap">
                  <span className="text-xs font-semibold bg-muted px-2 py-0.5 rounded-full">
                    {u.role}
                  </span>
                  {u.isAdmin && (
                    <span className="text-xs font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                      Admin
                    </span>
                  )}
                  {u.isSuperAdmin && (
                    <span className="text-xs font-semibold bg-danger/10 text-danger px-2 py-0.5 rounded-full">
                      Super Admin
                    </span>
                  )}
                  {!u.isActive && (
                    <span className="text-xs font-semibold bg-warning/10 text-warning px-2 py-0.5 rounded-full">
                      Inactive
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => {
                  setEditing(u);
                  setSaveError(null);
                }}
                className="shrink-0 text-muted-foreground hover:text-foreground"
              >
                <PencilSquareIcon className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-foreground">{editing.fullName}</h3>
              <button onClick={() => setEditing(null)}>
                <XCircleIcon className="w-6 h-6 text-muted-foreground" />
              </button>
            </div>
            <label className="block text-sm font-medium mb-1.5">Role</label>
            <select
              className="input-field mb-4"
              value={editing.role}
              onChange={(e) => setEditing({ ...editing, role: e.target.value })}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 mb-2 text-sm">
              <input
                type="checkbox"
                checked={editing.isAdmin}
                onChange={(e) => setEditing({ ...editing, isAdmin: e.target.checked })}
              />
              Admin (read-only insights access)
            </label>
            <label className="flex items-center gap-2 mb-2 text-sm">
              <input
                type="checkbox"
                checked={editing.isSuperAdmin}
                onChange={(e) => setEditing({ ...editing, isSuperAdmin: e.target.checked })}
              />
              Super Admin (mutating access)
            </label>
            <label className="flex items-center gap-2 mb-4 text-sm">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              Active
            </label>
            {saveError && <p className="text-sm text-danger mb-3">{saveError}</p>}
            <button
              onClick={() =>
                save({
                  role: editing.role as AdminUser['role'],
                  isAdmin: editing.isAdmin,
                  isSuperAdmin: editing.isSuperAdmin,
                  isActive: editing.isActive,
                })
              }
              className="btn-primary w-full py-2.5 text-sm"
            >
              Save (requires re-auth)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
