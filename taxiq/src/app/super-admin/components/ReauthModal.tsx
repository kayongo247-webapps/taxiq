'use client';
import React, { useState } from 'react';
import { LockClosedIcon } from '@heroicons/react/24/outline';

/**
 * The password prompt behind useElevatedFetch. Appears exactly when a
 * destructive action was refused with REAUTH_REQUIRED — never speculatively.
 */
export default function ReauthModal({
  open,
  busy,
  error,
  onSubmit,
  onCancel,
}: {
  open: boolean;
  busy: boolean;
  error: string | null;
  onSubmit: (password: string) => void;
  onCancel: () => void;
}) {
  const [password, setPassword] = useState('');
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full">
        <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center mb-4">
          <LockClosedIcon className="w-5 h-5 text-warning" />
        </div>
        <h3 className="font-display font-semibold text-lg text-foreground mb-1">
          Confirm it&apos;s you
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          This action changes access or configuration for other people. Re-enter your password to
          continue.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(password);
          }}
        >
          <input
            type="password"
            autoFocus
            required
            placeholder="Password"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p className="text-sm text-danger mt-2">{error}</p>}
          <div className="flex gap-3 mt-5">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-border text-foreground hover:bg-muted/40 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !password}
              className="flex-1 btn-primary py-2.5 text-sm disabled:opacity-50"
            >
              {busy ? 'Verifying…' : 'Confirm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
