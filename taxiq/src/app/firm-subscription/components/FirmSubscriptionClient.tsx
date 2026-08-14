'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { BanknotesIcon, DocumentTextIcon, LockClosedIcon } from '@heroicons/react/24/outline';
import AppLayout from '@/components/AppLayout';
import { Skeleton, ErrorState, EmptyState } from '@/components/states/DataStates';

/**
 * Firm Subscription — real data, RWF only, no stored card.
 *
 * The mock this replaced (git history: MOCK_SUBSCRIPTION/MOCK_PAYMENT_METHOD)
 * modelled a per-seat USD price and a stored Visa card — flagged as defect
 * D11 in docs/ARCHITECTURE.md: it contradicts the actual product, which is
 * integer RWF billing (Phase 7's `subscriptions`/`invoices` tables) and
 * MTN MoMo/Airtel Money, never a card. This screen now reads the REAL
 * subscription and invoice rows and shows nothing that was not verified.
 *
 * WHAT THIS DOES NOT DO: start or change a firm subscription. That is a
 * checkout flow (seat-based Paypack payment) that Phase 8's brief did not
 * ask for and building it here would be new-feature scope creep — flagged
 * explicitly in the Phase 8 report rather than guessed at.
 */

const RWF = new Intl.NumberFormat('en-RW');

interface Billing {
  subscription: {
    planCode: string;
    planName: string;
    priceRwf: number;
    billingPeriod: string;
    status: string;
    currentPeriodStart: string;
    currentPeriodEnd: string;
  } | null;
  invoices: {
    id: number;
    invoiceNumber: string;
    invoiceDate: string;
    amountRwf: number;
    status: string;
    description: string;
  }[];
}

export default function FirmSubscriptionClient() {
  const [billing, setBilling] = useState<Billing | null>(null);
  const [error, setError] = useState<'load' | 'forbidden' | null>(null);

  const load = useCallback(() => {
    setError(null);
    fetch('/api/firm/billing', { credentials: 'same-origin' })
      .then((r) => {
        if (r.status === 403) {
          setError('forbidden');
          return null;
        }
        if (!r.ok) return Promise.reject(new Error(String(r.status)));
        return r.json();
      })
      .then((d: Billing | null) => {
        if (d) setBilling(d);
      })
      .catch(() => setError('load'));
  }, []);
  useEffect(load, [load]);

  return (
    <AppLayout>
      <div className="max-w-screen-lg mx-auto px-4 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="font-display font-bold text-2xl text-foreground">
            Subscription & Billing
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Your firm&apos;s plan, billing period, and invoice history.
          </p>
        </div>

        {error === 'forbidden' && (
          <div className="bg-card border border-border rounded-2xl">
            <EmptyState
              title="Manager access required"
              body="Billing is visible to your firm's Admin or Manager."
              icon={<LockClosedIcon className="w-8 h-8" />}
            />
          </div>
        )}
        {error === 'load' && (
          <div className="bg-card border border-border rounded-2xl">
            <ErrorState onRetry={load} />
          </div>
        )}

        {!error && !billing && (
          <div className="flex flex-col gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        )}

        {!error && billing && !billing.subscription && (
          <div className="bg-card border border-border rounded-2xl">
            <EmptyState
              title="No active subscription"
              body="Your firm does not have a billed plan on file yet. Contact TaxIQ to set one up — pricing is integer RWF, billed via MTN MoMo or Airtel Money."
              icon={<BanknotesIcon className="w-8 h-8" />}
            />
          </div>
        )}

        {!error && billing?.subscription && (
          <div className="flex flex-col gap-6">
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">
                    Current plan
                  </p>
                  <p className="font-display font-bold text-xl text-foreground mt-1">
                    {billing.subscription.planName}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full ${
                    billing.subscription.status === 'active'
                      ? 'bg-success/10 text-success'
                      : 'bg-warning/10 text-warning'
                  }`}
                >
                  {billing.subscription.status}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-5">
                <div>
                  <p className="text-xs text-muted-foreground">Price</p>
                  <p className="font-mono tabular-nums font-semibold text-foreground mt-0.5">
                    RWF {RWF.format(billing.subscription.priceRwf)} /{' '}
                    {billing.subscription.billingPeriod}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Current period</p>
                  <p className="font-mono tabular-nums text-foreground mt-0.5">
                    {billing.subscription.currentPeriodStart} →{' '}
                    {billing.subscription.currentPeriodEnd}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-6">
              <h3 className="font-display font-semibold text-sm text-foreground mb-4 flex items-center gap-2">
                <DocumentTextIcon className="w-4 h-4" /> Invoices
              </h3>
              {billing.invoices.length === 0 ? (
                <p className="text-sm text-muted-foreground">No invoices yet.</p>
              ) : (
                <div className="divide-y divide-border">
                  {billing.invoices.map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-medium text-foreground">{inv.invoiceNumber}</p>
                        <p className="text-xs text-muted-foreground">
                          {inv.description} · {inv.invoiceDate}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono tabular-nums font-semibold text-foreground">
                          RWF {RWF.format(inv.amountRwf)}
                        </p>
                        <p
                          className={`text-xs ${inv.status === 'paid' ? 'text-success' : 'text-warning'}`}
                        >
                          {inv.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
