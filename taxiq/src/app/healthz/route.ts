import { NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2/promise';
import { queryOne } from '@/lib/db/client';
import { RW_2026_1 } from '@/lib/rates/data';
import buildInfo from '@/generated/build-info.json';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /healthz — the uptime-monitor target.
 *
 * `rates` reports RW_2026_1.code directly rather than querying the
 * `tax_rate_sets` table: /api/tax-rates itself still reads this same bundled
 * constant (see its own PHASE 5 NOTE — the DB table exists and is seeded,
 * but the read path isn't wired to it yet). Reporting the DB value here
 * would claim a rate version healthz never actually serves to a calculator.
 * Switch this import to a `tax_rate_sets` query in the same change that
 * rewires /api/tax-rates, so the two can never disagree.
 *
 * `version` comes from src/generated/build-info.json, written at build time
 * by scripts/write-build-info.mjs (see that file for why build-time, not
 * runtime — the short version: runtime disk persistence across a redeploy
 * is unverified on Hostinger, so nothing here depends on it).
 *
 * 503 on a failed DB check is deliberate, not a nicety — it is what makes an
 * external uptime monitor (§DEPLOY.md) actually catch a database outage
 * instead of reporting "OK" because the process itself is still listening.
 */
export async function GET() {
  let dbOk = false;
  try {
    const row = await queryOne<RowDataPacket & { ping: number }>('SELECT 1 AS ping');
    dbOk = row?.ping === 1;
  } catch (err) {
    console.error('[healthz] database check failed:', err);
  }

  const body = {
    ok: dbOk,
    db: dbOk ? 'up' : 'down',
    version: buildInfo.version,
    rates: RW_2026_1.code,
  };

  return NextResponse.json(body, {
    status: dbOk ? 200 : 503,
    headers: { 'Cache-Control': 'no-store, private' },
  });
}
