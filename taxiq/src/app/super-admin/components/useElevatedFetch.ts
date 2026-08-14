'use client';
import { useState, useCallback } from 'react';

/**
 * Step-up re-authentication (rule g), client side.
 *
 * A mutating request can come back 403 `{error:"REAUTH_REQUIRED"}` — see
 * lib/auth/superAdmin.ts::requireElevatedSuperAdmin. Rather than every
 * destructive action in this file hand-rolling a password prompt, this hook
 * centralises it: call `run(fetcher)`; if the FIRST attempt is refused for
 * needing elevation, it queues the request, shows a password modal, calls
 * POST /api/admin/reauth on submit, and — only on success — retries the
 * original request exactly once. Wrong password loops back to the same
 * modal; nothing pretends to have succeeded.
 */
export function useElevatedFetch() {
  const [pending, setPending] = useState<null | { resolve: (v: boolean) => void }>(null);
  const [reauthing, setReauthing] = useState(false);
  const [reauthError, setReauthError] = useState<string | null>(null);

  const elevate = useCallback((): Promise<boolean> => {
    return new Promise((resolve) => setPending({ resolve }));
  }, []);

  const submitPassword = useCallback(
    async (password: string) => {
      setReauthing(true);
      setReauthError(null);
      try {
        const res = await fetch('/api/admin/reauth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ password }),
        });
        if (!res.ok) {
          const d = await res.json().catch(() => null);
          setReauthError(d?.error ?? 'Could not verify password.');
          return;
        }
        pending?.resolve(true);
        setPending(null);
      } finally {
        setReauthing(false);
      }
    },
    [pending]
  );

  const cancel = useCallback(() => {
    pending?.resolve(false);
    setPending(null);
    setReauthError(null);
  }, [pending]);

  /** Wrap any fetch call. Retries once, automatically, after a successful reauth. */
  const run = useCallback(
    async (fetcher: () => Promise<Response>): Promise<Response> => {
      const first = await fetcher();
      if (first.status !== 403) return first;
      const body = await first
        .clone()
        .json()
        .catch(() => null);
      if (body?.error !== 'REAUTH_REQUIRED') return first;

      const ok = await elevate();
      if (!ok) return first;
      return fetcher();
    },
    [elevate]
  );

  return {
    run,
    reauthModalOpen: pending !== null,
    reauthing,
    reauthError,
    submitPassword,
    cancelReauth: cancel,
  };
}
