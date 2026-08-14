'use client';
import React from 'react';
import Link from 'next/link';
import { LockClosedIcon, ArrowRightIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { TicketIcon, StarIcon, BuildingOffice2Icon } from '@heroicons/react/24/solid';
import { requiredTierLabel } from '@/lib/useAccessControl';

interface GateLockProps {
  gate: string;
  toolName?: string;
  /** 'overlay' = covers a section with blur, 'inline' = inline banner, 'card' = standalone card */
  variant?: 'overlay' | 'inline' | 'card';
  className?: string;
}

/*
 * Aligned with GateBadge (Phase 9b): Heroicons line-icons and gate tokens, no
 * emoji, no hardcoded blue-500. Each gate keeps its own hue via the .badge-*
 * classes so a lock reads the same tier the catalog badge showed.
 */
const GATE_META: Record<string, { badge: string; Icon: typeof StarIcon }> = {
  pack: { badge: 'badge-pack', Icon: TicketIcon },
  premium: { badge: 'badge-premium', Icon: StarIcon },
  firm: { badge: 'badge-firm', Icon: BuildingOffice2Icon },
};

export default function GateLock({
  gate,
  toolName,
  variant = 'overlay',
  className = '',
}: GateLockProps) {
  const meta = GATE_META[gate] ?? GATE_META['premium'];
  const GateIcon = meta.Icon;
  const tierLabel = requiredTierLabel(gate);

  if (variant === 'inline') {
    return (
      <div
        className={`flex items-center justify-between gap-4 px-4 py-3 rounded-xl border border-border bg-muted/40 ${className}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-card/60 flex items-center justify-center shrink-0">
            <LockClosedIcon className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">
              {toolName ? `${toolName} requires upgrade` : 'Upgrade required'}
            </p>
            <p className="text-xs text-muted-foreground">Requires: {tierLabel}</p>
          </div>
        </div>
        <Link
          href="/upgrade"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-accent transition-colors shrink-0"
        >
          Upgrade
          <ArrowRightIcon className="w-3 h-3" />
        </Link>
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-4 p-8 rounded-2xl border border-border bg-card text-center ${className}`}
      >
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${meta.badge}`}>
          <GateIcon className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <p className="font-display font-bold text-lg text-foreground mb-1">
            {toolName ? `${toolName} is locked` : 'Feature locked'}
          </p>
          <p className="text-sm text-muted-foreground max-w-xs">
            This tool requires <span className="font-semibold text-foreground">{tierLabel}</span>.
            Upgrade your plan to use it.
          </p>
        </div>
        <Link
          href="/upgrade"
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-accent transition-colors"
        >
          <SparklesIcon className="w-4 h-4" />
          View Upgrade Plans
        </Link>
      </div>
    );
  }

  // overlay variant (default)
  return (
    <div
      className={`absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-xl backdrop-blur-sm bg-background/70 border border-border ${className}`}
    >
      <div
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${meta.badge}`}
      >
        <GateIcon className="w-3.5 h-3.5" aria-hidden="true" /> {tierLabel.toUpperCase()}
      </div>
      <div className="text-center px-6">
        <p className="font-display font-bold text-base text-foreground mb-1">
          {toolName ? `${toolName} is locked` : 'Upgrade for access'}
        </p>
        <p className="text-xs text-muted-foreground">
          Requires {tierLabel} to access this feature.
        </p>
      </div>
      <Link
        href="/upgrade"
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-accent transition-colors"
      >
        <SparklesIcon className="w-4 h-4" />
        Upgrade Now
      </Link>
    </div>
  );
}
