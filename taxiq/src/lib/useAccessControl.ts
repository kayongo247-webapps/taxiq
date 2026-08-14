'use client';
import { useState, useEffect } from 'react';
import {
  canAccess as canAccessMatrix,
  isLocked as isLockedMatrix,
  requiredTierLabel as requiredTierLabelMatrix,
  isUserRole,
  type UserRole,
  type GateType,
  type Persona,
} from '@/lib/auth/access';

export type { UserRole, GateType, Persona };

/**
 * ⚠️ THIS IS NOT A SECURITY BOUNDARY. ⚠️
 *
 * It decides whether to draw a padlock. That is its entire job.
 *
 * Anything this hook returns is under the user's control — they can edit React
 * state in devtools, or simply respond to the network request with whatever
 * role they like. Treating its answer as permission is precisely the bug this
 * phase removed: the previous version read a role out of
 * localStorage['taxiq_user'], so granting yourself the firm tier took one line
 * in the console.
 *
 * Authorization happens on the server, in lib/auth/session.ts:
 *   • requireSession()     — a valid session, or 401
 *   • requireAdmin()       — the admin flag, or 403
 *   • requireGate(gate)    — the tool's gate against the session's role, or 403
 *   • requireToolAccess()  — reads the gate from the `tools` table and enforces it
 *
 * If a tool's data is worth protecting, its Route Handler must call one of
 * those. Hiding the button is a courtesy to honest users, not a control.
 */

export interface AccessState {
  role: UserRole;
  isLoggedIn: boolean;
  isAdmin: boolean;
  persona: Persona | null;
  /** Still loading the session — render neutrally rather than as signed-out. */
  loading: boolean;
  /** Presentation only. The server decides for real. */
  canAccess: (gate: string) => boolean;
  /** Presentation only. The server decides for real. */
  isLocked: (gate: string) => boolean;
}

interface SessionPayload {
  authenticated: boolean;
  role?: string;
  isAdmin?: boolean;
  persona?: Persona | null;
}

export function useAccessControl(): AccessState {
  const [role, setRole] = useState<UserRole>('free');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [persona, setPersona] = useState<Persona | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    // Reads the httpOnly session cookie server-side. The cookie itself is
    // unreadable from JavaScript, which is why there is a fetch here rather
    // than a localStorage lookup.
    fetch('/api/auth/session', { signal: controller.signal, credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SessionPayload | null) => {
        if (cancelled || !data) return;
        setIsLoggedIn(Boolean(data.authenticated));
        setRole(isUserRole(data.role) ? data.role : 'free');
        setIsAdmin(Boolean(data.isAdmin));
        setPersona(data.persona ?? null);
      })
      .catch(() => {
        // Fail closed for presentation: show everything locked rather than
        // flashing paid tools to someone whose session could not be read.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  return {
    role,
    isLoggedIn,
    isAdmin,
    persona,
    loading,
    canAccess: (gate: string) => canAccessMatrix(gate as GateType, role),
    isLocked: (gate: string) => isLockedMatrix(gate as GateType, role),
  };
}

/** Label for the upgrade prompt. Re-exported so callers need one import. */
export function requiredTierLabel(gate: string): string {
  return requiredTierLabelMatrix(gate as GateType);
}
