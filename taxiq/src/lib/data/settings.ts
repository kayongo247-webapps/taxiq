import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query, execute } from '@/lib/db/client';

/**
 * Platform settings.
 *
 * These were constants at the bottom of src/data/mockData.ts:
 *   ICPAR_PASS_RATE_BENCHMARK, CPD_ANNUAL_REQUIRED, CPD_STRUCTURED_MIN,
 *   ICPAR_DEC_EXAM_DATE
 * Living in code meant moving the December exam date required a redeploy. They
 * now live in `platform_config` (created by migration 011 and seeded there), so
 * an admin can change them without shipping.
 *
 * FIRM_TOTAL_SEATS is deliberately NOT here — seats are per-firm and live on
 * firms.seats_total (Phase 2 decision).
 */

export interface PlatformSettings {
  icparPassRateBenchmark: number;
  cpdAnnualRequired: number;
  cpdStructuredMin: number;
  icparDecExamDate: string;
  activeRateSet: string;
}

/** Values used if a row is missing, so a config gap degrades rather than crashes. */
const FALLBACKS: PlatformSettings = {
  icparPassRateBenchmark: 58,
  cpdAnnualRequired: 40,
  cpdStructuredMin: 20,
  icparDecExamDate: '2026-12-07T08:00:00Z',
  activeRateSet: 'RW-2026.1',
};

interface ConfigRow extends RowDataPacket {
  config_key: string;
  config_value: string;
}

/** One query. Reads the whole config table — it is a handful of rows. */
export async function getPlatformSettings(): Promise<PlatformSettings> {
  const rows = await query<ConfigRow>(`SELECT config_key, config_value FROM platform_config`);
  const map = new Map(rows.map((r) => [r.config_key, r.config_value]));
  const num = (k: string, fb: number) => {
    const v = Number(map.get(k));
    return Number.isFinite(v) ? v : fb;
  };
  return {
    icparPassRateBenchmark: num('ICPAR_PASS_RATE_BENCHMARK', FALLBACKS.icparPassRateBenchmark),
    cpdAnnualRequired: num('CPD_ANNUAL_REQUIRED', FALLBACKS.cpdAnnualRequired),
    cpdStructuredMin: num('CPD_STRUCTURED_MIN', FALLBACKS.cpdStructuredMin),
    icparDecExamDate: map.get('ICPAR_DEC_EXAM_DATE') ?? FALLBACKS.icparDecExamDate,
    activeRateSet: map.get('ACTIVE_RATE_SET') ?? FALLBACKS.activeRateSet,
  };
}

/** Admin-editable path. Caller must have already checked the admin flag. */
export async function setPlatformSetting(key: string, value: string): Promise<void> {
  await execute(
    `INSERT INTO platform_config (config_key, config_value, value_type)
     VALUES (?, ?, 'string')
     ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)`,
    [key, value]
  );
}
