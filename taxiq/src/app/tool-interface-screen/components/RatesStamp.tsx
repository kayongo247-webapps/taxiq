/**
 * Provenance stamp shown on every calculator that consumes a rate set.
 *
 * Three states, because "we don't know" is information a tax tool owes its user:
 *   verified   — every figure used traces to a confirmed source
 *   partial    — the headline figures are verified, named fields are not
 *   unverified — nothing in this group has been confirmed
 */
import React from 'react';
import type { RateSet } from '@/lib/rates';
import { rateStamp } from '@/lib/rates';
import { HelpIcon } from './FormEnhancements';

interface RatesStampProps {
  rateSet: RateSet;
  /**
   * Where the figures came from. 'loading' and 'bundled' both render the
   * bundled copy silently; only 'fallback' — a genuine fetch failure — is
   * surfaced to the user.
   */
  source?: 'loading' | 'api' | 'fallback' | 'bundled';
  /** Rate groups this calculator actually uses, e.g. ['paye', 'rssb']. */
  groups?: Array<'paye' | 'rssb' | 'vat' | 'cit' | 'wht' | 'penalty' | 'smallBusiness'>;
}

export function RatesStamp({ rateSet, source = 'bundled', groups = [] }: RatesStampProps) {
  const used = groups
    .map((g) => ({ name: g, group: rateSet[g] }))
    .filter((x): x is { name: (typeof groups)[number]; group: NonNullable<typeof x.group> } =>
      Boolean(x.group)
    );

  const allVerified = used.length > 0 && used.every((u) => u.group.verified);
  const noneVerified = used.length > 0 && used.every((u) => !u.group.verified);

  const unverifiedFields = used.flatMap((u) =>
    u.group.verified ? (u.group.unverifiedFields ?? []) : [u.name]
  );

  const state: 'verified' | 'partial' | 'unverified' =
    allVerified && unverifiedFields.length === 0
      ? 'verified'
      : noneVerified
        ? 'unverified'
        : 'partial';

  const tone =
    state === 'verified'
      ? 'bg-success/10 text-success border-success/25'
      : state === 'partial'
        ? 'bg-warning/10 text-warning border-warning/25'
        : 'bg-danger/10 text-danger border-danger/25';

  const label =
    state === 'verified'
      ? rateStamp(rateSet)
      : state === 'partial'
        ? `${rateStamp(rateSet)} · ${unverifiedFields.length} unconfirmed`
        : `rates ${rateSet.code} — unconfirmed`;

  const tooltip =
    state === 'verified'
      ? `Every rate used here traces to: ${rateSet.sourceNote}`
      : state === 'partial'
        ? `Verified except: ${unverifiedFields.join(', ')}. Confirm with RRA before relying on those figures.`
        : `No rate in this calculator has been confirmed against an official source. ${rateSet.sourceNote}`;

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span
        className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border ${tone}`}
        data-testid="rates-stamp"
      >
        <svg
          className="w-3 h-3 flex-shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          {state === 'verified' ? (
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          ) : (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
            />
          )}
        </svg>
        {label}
      </span>
      {source === 'fallback' && (
        <span
          className="text-xs text-muted-foreground"
          title="Live rates could not be fetched. Showing the version bundled with this release."
        >
          offline copy
        </span>
      )}
      <HelpIcon tooltip={tooltip} position="bottom" />
    </div>
  );
}

export default RatesStamp;
