'use client';
import React, { useState, useCallback, useEffect } from 'react';
import { UsersIcon, ChartBarIcon, EnvelopeIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Skeleton, ErrorState, EmptyState } from '@/components/states/DataStates';
import InviteTracker from './InviteTracker';

/**
 * Firm Dashboard — real data throughout.
 *
 * Every fetch here hits an endpoint gated by FirmScope.fromSession() (see
 * lib/firm/scope.ts): there is no firm id anywhere in this component for a
 * caller to tamper with, and the server independently re-derives it from the
 * session on every request. `canManage`/`isAdmin` below are UI convenience —
 * a Member who edits the DOM to reveal the buttons still gets a 403 from the
 * server, which is the actual boundary.
 */

interface Member {
  id: number;
  userId: number | null;
  email: string;
  name: string | null;
  role: 'Admin' | 'Manager' | 'Member' | 'Viewer';
  status: 'Active' | 'Pending' | 'Inactive';
  toolsUsed: number;
  quizScore: number | null;
  cpdHours: number;
  cpdTarget: number;
  lastActiveAt: string | null;
}
interface Analytics {
  seatsUsed: number;
  seatsTotal: number;
  months: { monthLabel: string; toolUses: number; quizAttempts: number; cpdHoursLogged: number }[];
  memberUsage: { memberId: number; name: string; toolsUsed: number; quizAttempts: number }[];
}

const ROLES = ['Admin', 'Manager', 'Member', 'Viewer'] as const;

export default function FirmDashboardClient() {
  const [members, setMembers] = useState<Member[] | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [myUserId, setMyUserId] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<'team' | 'invites' | 'analytics'>('team');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [acceptState, setAcceptState] = useState<'idle' | 'accepting' | 'error'>('idle');
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [notMember, setNotMember] = useState(false);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('invite');
    if (token) setInviteToken(token);
  }, []);

  const load = useCallback(() => {
    setError(false);
    setNotMember(false);
    Promise.all([
      fetch('/api/firm/members', { credentials: 'same-origin' }),
      fetch('/api/firm/analytics', { credentials: 'same-origin' }),
      fetch('/api/me', { credentials: 'same-origin' }),
    ])
      .then(async ([mRes, aRes, meRes]) => {
        // 403 here means "signed in, but no active firm membership yet" — the
        // ordinary state for a brand-new invitee who has not accepted. That is
        // not a load failure, and must not render as one (see inviteBanner
        // below, which is the actual next step for exactly this person).
        if (mRes.status === 403 || aRes.status === 403) {
          setNotMember(true);
          return;
        }
        if (!mRes.ok || !aRes.ok || !meRes.ok) throw new Error('load failed');
        const [m, a, me] = await Promise.all([mRes.json(), aRes.json(), meRes.json()]);
        setMembers(m.members);
        setAnalytics(a);
        setMyUserId(me.user.id);
      })
      .catch(() => setError(true));
  }, []);
  useEffect(load, [load]);

  const acceptInvite = async () => {
    if (!inviteToken) return;
    setAcceptState('accepting');
    setAcceptError(null);
    const res = await fetch('/api/firm/invites/accept', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ token: inviteToken }),
    });
    if (res.ok) {
      setInviteToken(null);
      window.history.replaceState({}, '', '/firm-dashboard');
      load();
    } else {
      const d = await res.json().catch(() => null);
      setAcceptState('error');
      setAcceptError(d?.error ?? 'Could not accept this invite.');
    }
  };

  // The caller's OWN row — matched by user id, not "whichever Active row
  // sorts first" (a real bug that shipped in an earlier draft of this file:
  // it could show Admin-only controls to a Viewer purely because of row
  // order). This only affects which BUTTONS render — the server independently
  // re-derives the caller's role from the session on every mutation, so a
  // wrong guess here was a UX bug, never a security one.
  const myRole = members?.find((m) => m.userId === myUserId)?.role ?? null;
  const canManage = myRole === 'Admin' || myRole === 'Manager';
  const isAdmin = myRole === 'Admin';

  const changeRole = async (id: number, role: Member['role']) => {
    setBusyId(id);
    const res = await fetch(`/api/firm/members/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ role }),
    });
    if (res.ok) load();
    else {
      const d = await res.json().catch(() => null);
      alert(d?.error ?? 'Could not change role.');
    }
    setBusyId(null);
  };
  const deactivate = async (id: number) => {
    if (!confirm('Deactivate this member? They will lose access immediately.')) return;
    setBusyId(id);
    const res = await fetch(`/api/firm/members/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ status: 'Inactive' }),
    });
    if (res.ok) load();
    else {
      const d = await res.json().catch(() => null);
      alert(d?.error ?? 'Could not deactivate.');
    }
    setBusyId(null);
  };

  // Rendered ABOVE the error/loading gates below: a brand-new invitee has no
  // firm membership yet, so /api/firm/members and /api/firm/analytics both
  // correctly 403 (FirmScope.fromSession() — see file header) until they
  // accept. That must not hide the one thing they came here to do.
  const inviteBanner = inviteToken && (
    <div className="bg-primary/5 border border-primary/25 rounded-2xl p-5 flex items-center justify-between gap-4 flex-wrap">
      <div>
        <p className="font-semibold text-foreground">You have a pending firm invite</p>
        <p className="text-sm text-muted-foreground mt-0.5">
          {acceptError ?? 'Accept it to join the firm with the role you were invited as.'}
        </p>
      </div>
      <button
        onClick={acceptInvite}
        disabled={acceptState === 'accepting'}
        className="btn-primary px-5 py-2.5 text-sm disabled:opacity-50 shrink-0"
      >
        {acceptState === 'accepting' ? 'Accepting…' : 'Accept invite'}
      </button>
    </div>
  );

  if (notMember) {
    return (
      <div className="flex flex-col gap-5">
        {inviteBanner}
        <div className="bg-card border border-border rounded-2xl">
          <EmptyState
            title="No firm membership yet"
            body={
              inviteToken
                ? 'Accept the invite above to join.'
                : "You're not an active member of any firm. Ask your firm's Admin to send you an invite."
            }
            icon={<UsersIcon className="w-8 h-8" />}
          />
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col gap-5">
        {inviteBanner}
        <div className="bg-card border border-border rounded-2xl">
          <ErrorState onRetry={load} />
        </div>
      </div>
    );
  }
  if (!members || !analytics) {
    return (
      <div className="flex flex-col gap-5">
        {inviteBanner}
        <div className="flex flex-col gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const active = members.filter((m) => m.status === 'Active');

  return (
    <div className="flex flex-col gap-6">
      {inviteBanner}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-foreground">Firm Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Team, invites, and real usage — this firm only.
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="font-mono tabular-nums text-foreground font-semibold">
            {analytics.seatsUsed}/{analytics.seatsTotal}
          </span>
          <span className="text-muted-foreground">seats used</span>
        </div>
      </div>

      <div className="flex gap-1 bg-muted rounded-xl p-1 w-fit">
        {[
          { id: 'team' as const, label: 'Team', icon: UsersIcon },
          { id: 'invites' as const, label: 'Invites', icon: EnvelopeIcon },
          { id: 'analytics' as const, label: 'Analytics', icon: ChartBarIcon },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === t.id
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'team' &&
        (active.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl">
            <EmptyState
              title="No active members"
              body="Invite your first teammate from the Invites tab."
              icon={<UsersIcon className="w-8 h-8" />}
            />
          </div>
        ) : (
          <div className="bg-card border border-border rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="p-4 text-xs font-semibold text-muted-foreground uppercase">
                    Member
                  </th>
                  <th className="p-4 text-xs font-semibold text-muted-foreground uppercase">
                    Role
                  </th>
                  <th className="p-4 text-xs font-semibold text-muted-foreground uppercase text-right">
                    Tools used
                  </th>
                  <th className="p-4 text-xs font-semibold text-muted-foreground uppercase text-right">
                    Quiz score
                  </th>
                  <th className="p-4 text-xs font-semibold text-muted-foreground uppercase text-right">
                    CPD
                  </th>
                  {isAdmin && <th className="p-4" />}
                </tr>
              </thead>
              <tbody>
                {active.map((m) => (
                  <tr key={m.id} className="border-b border-border last:border-0">
                    <td className="p-4">
                      <p className="font-medium text-foreground">{m.name ?? m.email}</p>
                      <p className="text-xs text-muted-foreground">{m.email}</p>
                    </td>
                    <td className="p-4">
                      {isAdmin ? (
                        <select
                          value={m.role}
                          disabled={busyId === m.id}
                          onChange={(e) => changeRole(m.id, e.target.value as Member['role'])}
                          className="input-field text-xs py-1.5"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs font-semibold bg-muted px-2 py-0.5 rounded-full">
                          {m.role}
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right font-mono tabular-nums">{m.toolsUsed}</td>
                    <td className="p-4 text-right font-mono tabular-nums">
                      {m.quizScore === null ? '—' : `${m.quizScore}%`}
                    </td>
                    <td className="p-4 text-right font-mono tabular-nums">
                      {m.cpdHours}/{m.cpdTarget}h
                    </td>
                    {isAdmin && (
                      <td className="p-4 text-right">
                        <button
                          onClick={() => deactivate(m.id)}
                          disabled={busyId === m.id}
                          className="text-danger hover:bg-danger/10 rounded-lg p-1.5 transition-colors"
                          title="Deactivate"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

      {tab === 'invites' && <InviteTracker canManage={canManage} />}

      {tab === 'analytics' && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {[
              { label: 'Seats used', value: `${analytics.seatsUsed}/${analytics.seatsTotal}` },
              { label: 'Tool uses (this month)', value: analytics.months.at(-1)?.toolUses ?? 0 },
              {
                label: 'Quiz attempts (this month)',
                value: analytics.months.at(-1)?.quizAttempts ?? 0,
              },
            ].map((k) => (
              <div key={k.label} className="bg-card border border-border rounded-xl p-4">
                <p className="text-xs text-muted-foreground">{k.label}</p>
                <p className="font-mono tabular-nums text-2xl font-bold text-foreground mt-1">
                  {k.value}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-card border border-border rounded-2xl p-5">
            <h3 className="font-display font-semibold text-sm text-foreground mb-4">
              Usage by member
            </h3>
            {analytics.memberUsage.length === 0 ? (
              <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {analytics.memberUsage.map((mu) => (
                  <div
                    key={mu.memberId}
                    className="flex items-center justify-between text-sm py-1.5 border-b border-border last:border-0"
                  >
                    <span className="text-foreground">{mu.name}</span>
                    <span className="font-mono tabular-nums text-muted-foreground">
                      {mu.toolsUsed} tools · {mu.quizAttempts} attempts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
