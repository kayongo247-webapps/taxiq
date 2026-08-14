'use client';
import React, { useState } from 'react';
import { EnvelopeIcon, XCircleIcon, ClockIcon } from '@heroicons/react/24/outline';
import { Skeleton, EmptyState, ErrorState } from '@/components/states/DataStates';

export interface Invite {
  id: number;
  email: string;
  role: string;
  status: 'Pending' | 'Accepted' | 'Expired' | 'Revoked';
  sentAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  sentByName: string | null;
  resendCount: number;
}

const ROLES = ['Admin', 'Manager', 'Member', 'Viewer'] as const;

function statusChip(status: Invite['status']) {
  const map: Record<Invite['status'], string> = {
    Pending: 'text-primary bg-primary/10',
    Accepted: 'text-success bg-success/10',
    Expired: 'text-warning bg-warning/10',
    Revoked: 'text-muted-foreground bg-muted',
  };
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${map[status]}`}>
      {status}
    </span>
  );
}

/**
 * Invites tab: send + track + revoke. Real endpoints only — POST /api/firm/invites,
 * DELETE /api/firm/invites/:id. Seat-limit and last-Admin rules are enforced
 * server-side (lib/firm/data.ts); this component just surfaces whatever error
 * the server returns.
 */
export default function InviteTracker({ canManage }: { canManage: boolean }) {
  const [invites, setInvites] = useState<Invite[] | null>(null);
  const [error, setError] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<(typeof ROLES)[number]>('Member');
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formOk, setFormOk] = useState<string | null>(null);

  const load = React.useCallback(() => {
    setError(false);
    fetch('/api/firm/invites', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { invites: Invite[] }) => setInvites(d.invites))
      .catch(() => setError(true));
  }, []);
  React.useEffect(load, [load]);

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFormError(null);
    setFormOk(null);
    try {
      const res = await fetch('/api/firm/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email, role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Could not send the invite.');
      setEmail('');
      setFormOk(`Invite sent to ${email}.`);
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not send the invite.');
    } finally {
      setSending(false);
    }
  };

  const revoke = async (id: number) => {
    await fetch(`/api/firm/invites/${id}`, { method: 'DELETE', credentials: 'same-origin' });
    load();
  };

  if (error)
    return (
      <div className="bg-card border border-border rounded-2xl">
        <ErrorState onRetry={load} />
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      {canManage && (
        <form
          onSubmit={sendInvite}
          className="bg-card border border-border rounded-2xl p-5 flex flex-col sm:flex-row gap-3 items-end"
        >
          <div className="flex-1 w-full">
            <label className="block text-sm font-medium mb-1.5" htmlFor="invite-email">
              Invite by email
            </label>
            <input
              id="invite-email"
              type="email"
              required
              placeholder="teammate@example.com"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="invite-role">
              Role
            </label>
            <select
              id="invite-role"
              className="input-field"
              value={role}
              onChange={(e) => setRole(e.target.value as typeof role)}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={sending}
            className="btn-primary px-5 py-2.5 text-sm disabled:opacity-50"
          >
            {sending ? 'Sending…' : 'Send invite'}
          </button>
        </form>
      )}
      {formError && (
        <div className="bg-danger/10 border border-danger/25 rounded-lg px-4 py-3 text-sm text-danger">
          {formError}
        </div>
      )}
      {formOk && (
        <div className="bg-success/10 border border-success/25 rounded-lg px-4 py-3 text-sm text-success">
          {formOk}
        </div>
      )}

      {!invites ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : invites.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl">
          <EmptyState
            title="No invites yet"
            body="Invite a teammate above — they'll show up here once sent."
            icon={<EnvelopeIcon className="w-8 h-8" />}
          />
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl divide-y divide-border">
          {invites.map((inv) => (
            <div key={inv.id} className="flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-medium text-foreground truncate">{inv.email}</p>
                  {statusChip(inv.status)}
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {inv.role}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                  <ClockIcon className="w-3.5 h-3.5" />
                  {inv.status === 'Pending'
                    ? `Expires ${inv.expiresAt.slice(0, 10)}`
                    : `Sent ${inv.sentAt.slice(0, 10)}`}
                  {inv.sentByName ? ` · by ${inv.sentByName}` : ''}
                </p>
              </div>
              {canManage && inv.status === 'Pending' && (
                <button
                  onClick={() => revoke(inv.id)}
                  className="shrink-0 text-danger hover:bg-danger/10 rounded-lg p-2 transition-colors"
                  title="Revoke invite"
                >
                  <XCircleIcon className="w-5 h-5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
