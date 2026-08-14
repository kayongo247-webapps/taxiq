'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { PencilSquareIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { Skeleton } from '@/components/states/DataStates';
import { useElevatedFetch } from '../useElevatedFetch';
import ReauthModal from '../ReauthModal';

interface ConfigItem {
  key: string;
  value: string;
  valueType: 'int' | 'decimal' | 'string' | 'date' | 'bool';
  description: string | null;
  updatedAt: string;
}

/**
 * Platform config editor. Rule (e): "the constants moved in Phase 5,
 * including the December exam date" — this is that editor. Every write goes
 * through requireElevatedSuperAdmin: a wrong pass-rate benchmark or exam date
 * is wrong for every candidate on the platform at once.
 */
export default function SettingsSection() {
  const { run, reauthModalOpen, reauthing, reauthError, submitPassword, cancelReauth } =
    useElevatedFetch();
  const [items, setItems] = useState<ConfigItem[] | null>(null);
  const [editing, setEditing] = useState<ConfigItem | null>(null);
  const [draft, setDraft] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch('/api/admin/config', { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d: { items: ConfigItem[] }) => setItems(d.items));
  }, []);
  useEffect(load, [load]);

  const save = async () => {
    if (!editing) return;
    setSaveError(null);
    const res = await run(() =>
      fetch('/api/admin/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ key: editing.key, value: draft }),
      })
    );
    const data = await res.json().catch(() => null);
    if (res.ok) {
      setEditing(null);
      load();
    } else if (data?.error !== 'REAUTH_REQUIRED') setSaveError(data?.error ?? 'Could not save.');
  };

  if (!items)
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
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
      <h2 className="font-display font-bold text-xl text-foreground">Platform Config</h2>
      <div className="bg-card border border-border rounded-2xl divide-y divide-border">
        {items.map((it) => (
          <div key={it.key} className="flex items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <p className="font-mono text-sm text-foreground">{it.key}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{it.description}</p>
              <p className="font-mono tabular-nums text-sm text-primary mt-1">{it.value}</p>
            </div>
            <button
              onClick={() => {
                setEditing(it);
                setDraft(it.value);
                setSaveError(null);
              }}
              className="shrink-0 text-muted-foreground hover:text-foreground"
            >
              <PencilSquareIcon className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-foreground font-mono text-sm">
                {editing.key}
              </h3>
              <button onClick={() => setEditing(null)}>
                <XCircleIcon className="w-6 h-6 text-muted-foreground" />
              </button>
            </div>
            <label className="block text-sm font-medium mb-1.5">
              Value{' '}
              {editing.valueType === 'bool'
                ? '(true/false)'
                : editing.valueType === 'date'
                  ? '(ISO date)'
                  : `(${editing.valueType})`}
            </label>
            <input
              className="input-field mb-2"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            {saveError && <p className="text-sm text-danger mb-3">{saveError}</p>}
            <button onClick={save} className="btn-primary w-full py-2.5 text-sm mt-2">
              Save (requires re-auth)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
