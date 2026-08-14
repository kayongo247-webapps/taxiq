'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { WrenchScrewdriverIcon, LockClosedIcon, LockOpenIcon } from '@heroicons/react/24/outline';
import { Skeleton, ErrorState, EmptyState } from '@/components/states/DataStates';

/**
 * Firm Management — the tool-access matrix.
 *
 * Team roster, invites, and usage analytics live at /firm-dashboard; this
 * screen is specifically the per-role tool ACL (firm_tool_access,
 * migration 020 + the Phase 8 gate fix in lib/auth/entitlements.ts). Admin
 * only — the route (PUT /api/firm/tool-access) enforces that independently.
 */

const ROLES = ['Admin', 'Manager', 'Member', 'Viewer'] as const;
type Role = (typeof ROLES)[number];

interface ToolAccess {
  toolCode: string;
  toolName: string;
  roles: Role[];
}

export default function FirmManagementClient() {
  const [tools, setTools] = useState<ToolAccess[] | null>(null);
  const [error, setError] = useState<'load' | 'forbidden' | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    fetch('/api/firm/tool-access', { credentials: 'same-origin' })
      .then((r) => {
        if (r.status === 403) {
          setError('forbidden');
          return null;
        }
        if (!r.ok) return Promise.reject(new Error(String(r.status)));
        return r.json();
      })
      .then((d: { tools: ToolAccess[] } | null) => {
        if (d) setTools(d.tools);
      })
      .catch(() => setError('load'));
  }, []);
  useEffect(load, [load]);

  const toggle = async (toolCode: string, role: Role, enabled: boolean) => {
    const key = `${toolCode}:${role}`;
    setBusy(key);
    const res = await fetch('/api/firm/tool-access', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ toolCode, role, enabled }),
    });
    if (res.ok) load();
    setBusy(null);
  };

  return (
    <div className="max-w-screen-xl mx-auto px-4 lg:px-8 py-10">
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl text-foreground">Firm Tool Access</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Which roles at your firm can open each firm-gated tool. Changes apply immediately — no
          purchase needed per member.
        </p>
      </div>

      {error === 'forbidden' && (
        <div className="bg-card border border-border rounded-2xl">
          <EmptyState
            title="Admin access required"
            body="Only your firm's Admin can edit tool access. Ask an Admin to make changes here."
            icon={<LockClosedIcon className="w-8 h-8" />}
          />
        </div>
      )}
      {error === 'load' && (
        <div className="bg-card border border-border rounded-2xl">
          <ErrorState onRetry={load} />
        </div>
      )}

      {!error && !tools && (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-xl" />
          ))}
        </div>
      )}

      {!error && tools && tools.length === 0 && (
        <div className="bg-card border border-border rounded-2xl">
          <EmptyState
            title="No firm tools yet"
            body="Firm-gated tools will appear here once added to the catalog."
            icon={<WrenchScrewdriverIcon className="w-8 h-8" />}
          />
        </div>
      )}

      {!error && tools && tools.length > 0 && (
        <div className="bg-card border border-border rounded-2xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="p-4 text-xs font-semibold text-muted-foreground uppercase">Tool</th>
                {ROLES.map((r) => (
                  <th
                    key={r}
                    className="p-4 text-xs font-semibold text-muted-foreground uppercase text-center"
                  >
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tools.map((t) => (
                <tr key={t.toolCode} className="border-b border-border last:border-0">
                  <td className="p-4 font-medium text-foreground">{t.toolName}</td>
                  {ROLES.map((r) => {
                    const enabled = t.roles.includes(r);
                    const key = `${t.toolCode}:${r}`;
                    return (
                      <td key={r} className="p-4 text-center">
                        <button
                          disabled={busy === key}
                          onClick={() => toggle(t.toolCode, r, !enabled)}
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors ${
                            enabled
                              ? 'bg-success/15 text-success'
                              : 'bg-muted text-muted-foreground'
                          }`}
                          title={
                            enabled ? 'Enabled — click to disable' : 'Disabled — click to enable'
                          }
                        >
                          {enabled ? (
                            <LockOpenIcon className="w-4 h-4" />
                          ) : (
                            <LockClosedIcon className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
