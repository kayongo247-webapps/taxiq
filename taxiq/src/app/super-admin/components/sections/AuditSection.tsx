'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Skeleton, EmptyState } from '@/components/states/DataStates';

interface AuditEvent {
  id: number;
  actorName: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  detail: unknown;
  createdAt: string;
}

/**
 * The audit trail (rule f). Every privileged mutation this phase adds — firm
 * invites/role changes AND every Super Admin write — lands here via
 * lib/audit.ts::writeAudit. Read-only, but still requireSuperAdmin: who did
 * what to whom is itself sensitive.
 */
export default function AuditSection() {
  const [events, setEvents] = useState<AuditEvent[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<number | null>(null);
  const pageSize = 30;

  const load = useCallback(() => {
    setEvents(null);
    fetch(`/api/admin/audit?page=${page}&pageSize=${pageSize}`, { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d: { events: AuditEvent[]; total: number }) => {
        setEvents(d.events);
        setTotal(d.total);
      });
  }, [page]);
  useEffect(load, [load]);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-display font-bold text-xl text-foreground">Audit Log</h2>
      <p className="text-sm text-muted-foreground -mt-2">
        {total} recorded event{total === 1 ? '' : 's'}
      </p>

      {!events ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-12 rounded-xl" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl">
          <EmptyState
            title="Nothing logged yet"
            body="Privileged actions will appear here as they happen."
          />
        </div>
      ) : (
        <>
          <div className="bg-card border border-border rounded-2xl divide-y divide-border">
            {events.map((e) => (
              <button
                key={e.id}
                onClick={() => setExpanded(expanded === e.id ? null : e.id)}
                className="w-full text-left p-3.5 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded-full shrink-0">
                      {e.action}
                    </span>
                    <span className="text-foreground truncate">{e.actorName ?? 'system'}</span>
                    {e.entityType && (
                      <span className="text-muted-foreground text-xs truncate">
                        → {e.entityType} {e.entityId ?? ''}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0 font-mono tabular-nums">
                    {e.createdAt.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
                {expanded === e.id && (
                  <pre className="text-xs text-muted-foreground mt-2 bg-muted/40 rounded-lg p-3 overflow-x-auto">
                    {JSON.stringify(e.detail, null, 2)}
                  </pre>
                )}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between text-sm">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-border disabled:opacity-40"
            >
              Prev
            </button>
            <span className="text-muted-foreground">
              Page {page} of {Math.max(1, Math.ceil(total / pageSize))}
            </span>
            <button
              disabled={page * pageSize >= total}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-border disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
