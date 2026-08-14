import React from 'react';
import {
  LockOpenIcon,
  TicketIcon,
  StarIcon,
  BuildingOffice2Icon,
  ClockIcon,
} from '@heroicons/react/24/solid';

type GateType = 'free' | 'premium' | 'firm' | 'pack' | 'coming-soon';

interface GateBadgeProps {
  type: GateType;
  packPrice?: number;
}

/*
 * The four gate tiers, made unmistakable (Phase 9b).
 *
 * The previous build distinguished them by HUE ALONE — and worse, `--free`,
 * `--premium` and `--success` were all the SAME lime (#A3E635), so FREE and
 * PREMIUM were visually identical, and the pack badge literally read
 * "FREE · PACK RWF 2,000" (the word FREE on a paid tier). That is a gating
 * comprehension bug, not a style preference.
 *
 * Now each tier differs on THREE independent channels, so it survives
 * grayscale and colour-blindness and a glance on a dim phone:
 *
 *   tier     shape            fill          icon              reads as
 *   ───────  ───────────────  ────────────  ────────────────  ─────────────────
 *   free     outline pill     none          open padlock      "costs nothing"
 *   pack     filled pill      amber         ticket + price    "buy this one item"
 *   premium  filled pill      ink blue      star              "the paid plan"
 *   firm     filled pill      wine          building          "institutional"
 *   soon     filled pill      muted         clock             "not yet"
 *
 * FREE is the only outline-only tier — the absence of a fill IS the signal that
 * nothing is being sold. The colour classes live in tailwind.css (.badge-*)
 * and are already contrast-checked in both themes.
 */

const baseClass =
  'text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full inline-flex items-center gap-1 whitespace-nowrap';

export default function GateBadge({ type, packPrice }: GateBadgeProps) {
  if (type === 'free') {
    return (
      <span className={`${baseClass} badge-free`}>
        <LockOpenIcon className="w-3 h-3" aria-hidden="true" />
        Free
      </span>
    );
  }
  if (type === 'pack') {
    return (
      <span className={`${baseClass} badge-pack`}>
        <TicketIcon className="w-3 h-3" aria-hidden="true" />
        {packPrice ? `Pack · ${packPrice.toLocaleString('en-RW')} RWF` : 'Pack'}
      </span>
    );
  }
  if (type === 'premium') {
    return (
      <span className={`${baseClass} badge-premium`}>
        <StarIcon className="w-3 h-3" aria-hidden="true" />
        Premium
      </span>
    );
  }
  if (type === 'firm') {
    return (
      <span className={`${baseClass} badge-firm`}>
        <BuildingOffice2Icon className="w-3 h-3" aria-hidden="true" />
        Firm
      </span>
    );
  }
  return (
    <span className={`${baseClass} bg-muted text-muted-foreground border border-border`}>
      <ClockIcon className="w-3 h-3" aria-hidden="true" />
      Coming soon
    </span>
  );
}
