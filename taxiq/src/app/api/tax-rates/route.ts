/**
 * GET /api/tax-rates?country=RW
 *
 * Serves the rate set in force for a country. This is the runtime source of
 * truth for every calculator; the constants in src/lib/rates/data.ts are the
 * offline fallback the client uses only when this call fails.
 *
 * PHASE 5 NOTE: this currently reads the versioned constants. The tax_rate_sets
 * / tax_rates tables exist (Phase 2 migration 005 + seed 013) and hold the same
 * RW-2026.1 figures, but app→DB wiring is Phase 5 by design. When that lands,
 * only `loadRateSet` below changes — the response shape is already the shape a
 * DB read produces, so no client changes are needed.
 */
import { NextResponse } from 'next/server';
import type { CountryCode, RateSet } from '@/lib/rates';
import { getRateSet } from '@/lib/rates';

/** Rates change a few times a year. An hour of staleness is harmless; a stale deploy is not. */
export const revalidate = 3600;

const SUPPORTED: CountryCode[] = ['RW', 'KE', 'UG', 'TZ'];

function isSupported(value: string | null): value is CountryCode {
  return value !== null && (SUPPORTED as string[]).includes(value);
}

function loadRateSet(country: CountryCode, asOf?: string): RateSet | null {
  // Phase 5 replaces this with a parameterized query against tax_rate_sets.
  return getRateSet(country, asOf);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const countryParam = searchParams.get('country') ?? 'RW';
  const asOfParam = searchParams.get('asOf') ?? undefined;

  if (!isSupported(countryParam)) {
    return NextResponse.json(
      { error: `Unsupported country. Expected one of: ${SUPPORTED.join(', ')}` },
      { status: 400 }
    );
  }

  if (asOfParam && !/^\d{4}-\d{2}-\d{2}$/.test(asOfParam)) {
    return NextResponse.json({ error: 'asOf must be an ISO date (YYYY-MM-DD)' }, { status: 400 });
  }

  const rateSet = loadRateSet(countryParam, asOfParam);

  if (!rateSet) {
    return NextResponse.json(
      { error: `No rate set in force for ${countryParam} on ${asOfParam ?? 'today'}` },
      { status: 404 }
    );
  }

  return NextResponse.json(
    { rateSet, servedAt: new Date().toISOString() },
    {
      status: 200,
      headers: {
        // Public: rate sets carry no user data. Stale-while-revalidate keeps
        // calculators responsive during the refresh window.
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      },
    }
  );
}
