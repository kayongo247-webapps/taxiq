'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { PencilSquareIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { Skeleton } from '@/components/states/DataStates';
import { useElevatedFetch } from '../useElevatedFetch';
import ReauthModal from '../ReauthModal';

interface Tool {
  code: string;
  name: string;
  category: string;
  gateType: string;
  priceRwf: number | null;
  isActive: boolean;
}

const GATES = ['free', 'pack', 'firm', 'premium'] as const;
const RWF = new Intl.NumberFormat('en-RW');

/**
 * Tools registry editor. Rule (e): "changing a price must not need a
 * deploy" — this PATCHes the live `tools` row directly. Every edit here goes
 * through requireElevatedSuperAdmin (step-up re-auth), since it changes what
 * every visitor can reach or pay, immediately.
 */
export default function ToolsSection() {
  const { run, reauthModalOpen, reauthing, reauthError, submitPassword, cancelReauth } =
    useElevatedFetch();
  const [tools, setTools] = useState<Tool[] | null>(null);
  const [editing, setEditing] = useState<Tool | null>(null);

  const load = useCallback(() => {
    fetch('/api/admin/tools', { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d: { tools: Tool[] }) => setTools(d.tools));
  }, []);
  useEffect(load, [load]);

  const save = async (patch: {
    gateType?: string;
    priceRwf?: number | null;
    isActive?: boolean;
  }) => {
    if (!editing) return;
    const res = await run(() =>
      fetch(`/api/admin/tools/${editing.code}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(patch),
      })
    );
    if (res.ok) {
      setEditing(null);
      load();
    } else {
      const d = await res.json().catch(() => null);
      if (d?.error !== 'REAUTH_REQUIRED') alert(d?.error ?? 'Could not save.');
    }
  };

  if (!tools)
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-12 rounded-xl" />
        ))}
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <ReauthModal
        open={reauthModalOpen}
        busy={reauthing}
        error={reauthError}
        onSubmit={submitPassword}
        onCancel={cancelReauth}
      />
      <h2 className="font-display font-bold text-xl text-foreground">Tools Registry</h2>
      <div className="bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="p-3 text-xs font-semibold text-muted-foreground uppercase">Tool</th>
              <th className="p-3 text-xs font-semibold text-muted-foreground uppercase">Gate</th>
              <th className="p-3 text-xs font-semibold text-muted-foreground uppercase text-right">
                Price
              </th>
              <th className="p-3 text-xs font-semibold text-muted-foreground uppercase">Active</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {tools.map((t) => (
              <tr key={t.code} className="border-b border-border last:border-0">
                <td className="p-3 text-foreground">{t.name}</td>
                <td className="p-3">
                  <span className="text-xs font-semibold bg-muted px-2 py-0.5 rounded-full">
                    {t.gateType}
                  </span>
                </td>
                <td className="p-3 text-right font-mono tabular-nums">
                  {t.priceRwf !== null ? `RWF ${RWF.format(t.priceRwf)}` : '—'}
                </td>
                <td className="p-3">
                  {t.isActive ? (
                    <span className="text-success text-xs font-semibold">Active</span>
                  ) : (
                    <span className="text-muted-foreground text-xs">Inactive</span>
                  )}
                </td>
                <td className="p-3 text-right">
                  <button
                    onClick={() => setEditing(t)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <PencilSquareIcon className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-foreground">{editing.name}</h3>
              <button onClick={() => setEditing(null)}>
                <XCircleIcon className="w-6 h-6 text-muted-foreground" />
              </button>
            </div>
            <label className="block text-sm font-medium mb-1.5">Gate</label>
            <select
              className="input-field mb-4"
              value={editing.gateType}
              onChange={(e) => setEditing({ ...editing, gateType: e.target.value })}
            >
              {GATES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            {editing.gateType === 'pack' && (
              <>
                <label className="block text-sm font-medium mb-1.5">Price (RWF)</label>
                <select
                  className="input-field mb-4"
                  value={editing.priceRwf ?? ''}
                  onChange={(e) => setEditing({ ...editing, priceRwf: Number(e.target.value) })}
                >
                  {[1000, 2000, 2500, 3000].map((p) => (
                    <option key={p} value={p}>
                      {RWF.format(p)}
                    </option>
                  ))}
                </select>
              </>
            )}
            <label className="flex items-center gap-2 mb-5 text-sm">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              Active
            </label>
            <button
              onClick={() =>
                save({
                  gateType: editing.gateType,
                  isActive: editing.isActive,
                  priceRwf: editing.gateType === 'pack' ? editing.priceRwf : null,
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
