'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ArrowPathIcon,
  DocumentArrowDownIcon,
} from '@heroicons/react/24/outline';

/**
 * Pack purchase — MTN MoMo / Airtel Money.
 *
 * Follows the /upgrade screen's structure (large amount, telco tiles, phone
 * field, terms) but deliberately does NOT reuse UpgradeClient: that component
 * still carries the card-number/CVV form from the mock's per-seat USD model,
 * which docs/DEFECTS.md D11 records as contradicting the product's RWF
 * mobile-money model. Reusing it would drag a card form into a flow that has no
 * card path. Rewriting /upgrade is its own task, not this one.
 *
 * ─── THE FREE-RESULT RULE (Phase 7 requirement i) ──────────────────────────
 * This component renders BELOW a tool's completed on-screen result and never
 * over it. There is no blur, no overlay, no truncation, and no `filter` style
 * anywhere in this file — grep it. The free answer is already on screen and
 * stays fully readable while the purchase runs, succeeds, or fails. The pack is
 * additive: a formatted document of the answer the user already has.
 *
 * ─── STATES ────────────────────────────────────────────────────────────────
 *   form     → choose telco, enter phone
 *   waiting  → "check your phone", polls GET /api/payments/:id
 *   success  → "Open your pack"
 *   failed   → plain reason + retry
 *   expired  → timed out, retry
 */

type Channel = 'mtn' | 'airtel';
type Phase = 'form' | 'waiting' | 'success' | 'failed' | 'expired';

interface PollBody {
  status: 'pending' | 'success' | 'failed' | 'expired';
  documentId: number | null;
  failureReason: string | null;
  expiresInSeconds: number;
}

const RWF = new Intl.NumberFormat('en-RW');

/** Poll cadence. Fast enough to feel responsive, slow enough not to hammer. */
const POLL_INTERVAL_MS = 2500;

export default function PackPurchase({
  toolCode,
  toolName,
  priceRwf,
  onPurchased,
}: {
  toolCode: string;
  toolName: string;
  /** Integer RWF, from the server. Displayed only — never sent back. */
  priceRwf: number;
  onPurchased?: (documentId: number) => void;
}) {
  const [phase, setPhase] = useState<Phase>('form');
  const [channel, setChannel] = useState<Channel>('mtn');
  const [phone, setPhone] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<number | null>(null);
  const [documentId, setDocumentId] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  // Held in a ref so the poll loop can be stopped from anywhere without it
  // becoming a dependency of the effect that owns it.
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopPolling = useCallback(() => {
    if (pollTimer.current) {
      clearTimeout(pollTimer.current);
      pollTimer.current = null;
    }
  }, []);

  useEffect(() => stopPolling, [stopPolling]);

  const poll = useCallback(
    async (id: number) => {
      try {
        const res = await fetch(`/api/payments/${id}`, { credentials: 'same-origin' });
        if (!res.ok) throw new Error(String(res.status));
        const data: PollBody = await res.json();

        setSecondsLeft(data.expiresInSeconds);

        if (data.status === 'success') {
          stopPolling();
          setDocumentId(data.documentId);
          setPhase('success');
          if (data.documentId) onPurchased?.(data.documentId);
          return;
        }
        if (data.status === 'failed') {
          stopPolling();
          setError(data.failureReason ?? 'The payment did not go through.');
          setPhase('failed');
          return;
        }
        if (data.status === 'expired') {
          stopPolling();
          setPhase('expired');
          return;
        }
        // Still pending — keep waiting.
        pollTimer.current = setTimeout(() => poll(id), POLL_INTERVAL_MS);
      } catch {
        // A transient poll failure must not look like a failed payment; the money
        // may well have moved. Keep polling and say nothing alarming.
        pollTimer.current = setTimeout(() => poll(id), POLL_INTERVAL_MS);
      }
    },
    [onPurchased, stopPolling]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      const res = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        // No amount is sent. The server reads the price from the tools table.
        body: JSON.stringify({ toolCode, phone, channel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Could not start the payment.');

      setPaymentId(data.paymentId);
      setSecondsLeft(data.expiresInSeconds);
      setPhase('waiting');
      poll(data.paymentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the payment.');
      setPhase('failed');
    }
  };

  const retry = () => {
    stopPolling();
    setPaymentId(null);
    setDocumentId(null);
    setError(null);
    setSecondsLeft(null);
    setPhase('form');
  };

  // ─── success ─────────────────────────────────────────────────────────────
  if (phase === 'success') {
    return (
      <div className="bg-card border border-success/30 rounded-2xl p-8 text-center">
        <div className="w-14 h-14 rounded-full bg-success/15 flex items-center justify-center mx-auto mb-4">
          <CheckCircleIcon className="w-7 h-7 text-success" />
        </div>
        <h3 className="font-display font-bold text-xl text-foreground mb-1">
          Murakoze — your pack is ready
        </h3>
        <p className="text-sm text-muted-foreground mb-6">
          <span className="font-mono tabular-nums">RWF {RWF.format(priceRwf)}</span> paid.{' '}
          {toolName}.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {documentId && (
            <a
              href={`/api/documents/${documentId}/download`}
              className="btn-primary px-6 py-2.5 text-sm inline-flex items-center gap-2 justify-center"
            >
              <DocumentArrowDownIcon className="w-4 h-4" /> Open your pack
            </a>
          )}
          <a
            href="/my-documents"
            className="px-6 py-2.5 text-sm rounded-xl border border-border text-foreground hover:bg-muted/40 transition-colors inline-flex items-center justify-center"
          >
            My Documents
          </a>
        </div>
        <p className="text-xs text-muted-foreground mt-5">
          It stays in My Documents. You can download it again any time.
        </p>
      </div>
    );
  }

  // ─── waiting ─────────────────────────────────────────────────────────────
  if (phase === 'waiting') {
    return (
      <div className="bg-card border border-border rounded-2xl p-8 text-center">
        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <ArrowPathIcon className="w-7 h-7 text-primary animate-spin" />
        </div>
        <h3 className="font-display font-bold text-xl text-foreground mb-2">
          Check your phone to approve
        </h3>
        <p className="text-sm text-muted-foreground mb-1">
          We sent a request for{' '}
          <span className="font-mono tabular-nums font-semibold text-foreground">
            RWF {RWF.format(priceRwf)}
          </span>{' '}
          to <span className="font-mono">+{phone.replace(/^\+/, '')}</span>.
        </p>
        <p className="text-sm text-muted-foreground">
          {channel === 'mtn'
            ? 'Enter your MTN MoMo PIN on the prompt.'
            : 'Confirm on the Airtel Money prompt.'}
        </p>

        {secondsLeft !== null && secondsLeft > 0 && (
          <p className="text-xs text-muted-foreground mt-6 font-mono tabular-nums">
            Expires in {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
          </p>
        )}

        <p className="text-xs text-muted-foreground mt-4 max-w-sm mx-auto">
          Keep this page open. If you close it, the payment still completes — your pack will be
          waiting in My Documents.
        </p>
      </div>
    );
  }

  // ─── expired ─────────────────────────────────────────────────────────────
  if (phase === 'expired') {
    return (
      <div className="bg-card border border-warning/30 rounded-2xl p-8 text-center">
        <div className="w-14 h-14 rounded-full bg-warning/15 flex items-center justify-center mx-auto mb-4">
          <ClockIcon className="w-7 h-7 text-warning" />
        </div>
        <h3 className="font-display font-bold text-xl text-foreground mb-2">
          The request timed out
        </h3>
        <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
          We did not get an approval in time, so nothing was charged. If your phone shows a prompt,
          ignore it — it will not go through.
        </p>
        <button onClick={retry} className="btn-primary px-6 py-2.5 text-sm">
          Try again
        </button>
        <p className="text-xs text-muted-foreground mt-5">
          If money did leave your account, it will appear in{' '}
          <a href="/my-documents" className="text-primary underline">
            My Documents
          </a>{' '}
          — contact us if it does not.
        </p>
      </div>
    );
  }

  // ─── failed ──────────────────────────────────────────────────────────────
  if (phase === 'failed') {
    return (
      <div className="bg-card border border-danger/30 rounded-2xl p-8 text-center">
        <div className="w-14 h-14 rounded-full bg-danger/15 flex items-center justify-center mx-auto mb-4">
          <XCircleIcon className="w-7 h-7 text-danger" />
        </div>
        <h3 className="font-display font-bold text-xl text-foreground mb-2">
          The payment did not go through
        </h3>
        <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">{error}</p>
        <button onClick={retry} className="btn-primary px-6 py-2.5 text-sm">
          Try again
        </button>
      </div>
    );
  }

  // ─── form ────────────────────────────────────────────────────────────────
  return (
    <div className="bg-card border border-border rounded-2xl p-6 sm:p-8">
      <div className="text-center mb-6">
        <p className="text-sm text-muted-foreground mb-1">Download pack — {toolName}</p>
        {/* Amount: large, mono, tabular. */}
        <p className="font-mono tabular-nums font-bold text-4xl text-foreground tracking-tight">
          RWF {RWF.format(priceRwf)}
        </p>
        <p className="text-xs text-muted-foreground mt-2">
          One-off payment. Instant PDF. No subscription.
        </p>
      </div>

      {/* MTN and Airtel as EQUAL primary options — same size, same weight. */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        {[
          { id: 'mtn' as Channel, label: 'MTN MoMo', hint: '078 · 079' },
          { id: 'airtel' as Channel, label: 'Airtel Money', hint: '072 · 073' },
        ].map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setChannel(opt.id)}
            aria-pressed={channel === opt.id}
            className={`flex flex-col items-center gap-1 p-4 rounded-xl border-2 transition-all duration-150 ${
              channel === opt.id
                ? 'border-primary bg-primary/5 text-primary-foreground'
                : 'border-border text-muted-foreground hover:border-primary/40'
            }`}
          >
            <span className="text-sm font-semibold">{opt.label}</span>
            <span className="text-xs font-mono tabular-nums opacity-70">{opt.hint}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="momo-phone">
            {channel === 'mtn' ? 'MTN MoMo number' : 'Airtel Money number'}
          </label>
          {/* +250 is a fixed prefix, not an editable field — the server accepts
              only Rwandan numbers, so letting someone type another country code
              would just produce a validation error later. */}
          <div className="flex items-stretch">
            <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-border bg-muted/40 text-sm font-mono tabular-nums text-muted-foreground">
              +250
            </span>
            <input
              id="momo-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="788 123 456"
              className="input-field font-mono tabular-nums rounded-l-none flex-1"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1.5">
            {channel === 'mtn'
              ? 'You will get a prompt on this number. Enter your MoMo PIN to approve.'
              : 'You will get a USSD prompt on this number to confirm.'}
          </p>
        </div>

        <label className="flex items-start gap-3 cursor-pointer group">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 w-4 h-4 shrink-0 accent-primary"
          />
          <span className="text-sm text-muted-foreground leading-relaxed">
            I understand this is a one-off charge of{' '}
            <span className="font-mono tabular-nums text-foreground">
              RWF {RWF.format(priceRwf)}
            </span>{' '}
            and the pack is delivered immediately.
          </span>
        </label>

        {error && (
          <div className="bg-danger/10 border border-danger/25 rounded-lg px-4 py-3 text-sm text-danger">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={!agreed || phone.trim().length < 9}
          className="btn-primary w-full py-3 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Pay RWF {RWF.format(priceRwf)}
        </button>
      </form>

      <p className="text-xs text-muted-foreground mt-4 text-center">
        Your result above stays free and complete. This pack is a formatted PDF of it.
      </p>
    </div>
  );
}
