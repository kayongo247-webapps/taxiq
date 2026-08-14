'use client';
/**
 * Client hook that supplies a rate set to a calculator.
 *
 * It returns the BUNDLED FALLBACK synchronously so a calculator always renders
 * correct figures on first paint, then swaps in the API response when it
 * arrives. There is deliberately no loading state: a tax calculator that shows
 * a spinner instead of a number is worse than one showing correct bundled
 * rates, and both sources carry the same RW-2026.1 figures.
 *
 * `source` tells the UI which one is live, so the stamp can say so honestly.
 */
import { useEffect, useState } from 'react';
import type { CountryCode, RateSet } from './types.ts';
import { getRateSet } from './index.ts';

/**
 * `loading` is distinct from `fallback` on purpose. The bundled figures are in
 * use in both states, but only `fallback` means the fetch actually FAILED.
 * Starting in `fallback` made every calculator flash "offline copy" on each
 * load, which told the user something untrue.
 */
export type RateSource = 'loading' | 'api' | 'fallback';

export interface UseRateSetResult {
  rateSet: RateSet;
  source: RateSource;
  error: string | null;
}

export function useRateSet(country: CountryCode = 'RW'): UseRateSetResult {
  const fallback = getRateSet(country);
  if (!fallback) {
    throw new Error(`No bundled rate set for ${country} — cannot render a calculator safely.`);
  }

  const [rateSet, setRateSet] = useState<RateSet>(fallback);
  const [source, setSource] = useState<RateSource>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    fetch(`/api/tax-rates?country=${country}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`rates API returned ${res.status}`);
        return res.json();
      })
      .then((data: { rateSet: RateSet }) => {
        if (cancelled || !data?.rateSet) return;
        setRateSet(data.rateSet);
        setSource('api');
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled || (err instanceof Error && err.name === 'AbortError')) return;
        // Keep the bundled figures — they are correct, just possibly older —
        // and say so, now that the fetch has genuinely failed.
        setSource('fallback');
        setError(err instanceof Error ? err.message : 'rates unavailable');
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [country]);

  return { rateSet, source, error };
}
