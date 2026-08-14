-- 017_rate_provenance_and_full_seed.sql
--
-- Phase 3. Two jobs:
--   1. Give every rate ROW its own provenance. Migration 013 recorded a single
--      source_note on the SET, but within RW-2026.1 the PAYE/RSSB/VAT/CIT-standard
--      figures are verified against CLAUDE.md while WHT, penalties and the CIT
--      SME/SEZ/microfinance rates are only inherited from the old component code.
--      Presenting those as equally certain on a tax platform is not acceptable.
--   2. Complete RW-2026.1 and add the KE/UG/TZ comparison sets.
--
-- `int_value` carries non-money integers — a filing day-of-month, a number of
-- years. Those are neither a percentage nor an amount, and overloading
-- fixed_amount_rwf for them would corrupt the money-column audit in verify.mjs.

ALTER TABLE tax_rate_sets
  ADD COLUMN verified    BOOLEAN NOT NULL DEFAULT FALSE
    COMMENT 'True only when every rate row in the set is verified'
    AFTER is_active,
  ADD COLUMN verified_on DATE NULL AFTER verified;

ALTER TABLE tax_rates
  ADD COLUMN int_value   INT NULL
    COMMENT 'Non-money integer: filing day-of-month, number of years. NOT currency'
    AFTER fixed_amount_rwf,
  ADD COLUMN verified    BOOLEAN NOT NULL DEFAULT FALSE AFTER label,
  ADD COLUMN verified_on DATE NULL AFTER verified,
  ADD COLUMN source_note VARCHAR(255) NULL AFTER verified_on;

-- The old CHECK demanded a percent or an amount. Rows carrying only an
-- int_value (loss carry-forward years, filing deadline) are legitimate.
ALTER TABLE tax_rates DROP CHECK chk_rate_value;
ALTER TABLE tax_rates
  ADD CONSTRAINT chk_rate_value CHECK (
    rate_percent IS NOT NULL OR fixed_amount_rwf IS NOT NULL OR int_value IS NOT NULL
  );

-- ── Backfill provenance on the rows migration 013 already seeded ────────────
-- Every one traces to the verified block in CLAUDE.md.
UPDATE tax_rates tr
  JOIN tax_rate_sets s ON s.id = tr.rate_set_id
   SET tr.verified = TRUE,
       tr.verified_on = '2026-07-01',
       tr.source_note = 'CLAUDE.md verified block — RRA, Jul 2026'
 WHERE s.code = 'RW-2026.1';

-- ── Complete RW-2026.1 ──────────────────────────────────────────────────────
INSERT INTO tax_rates
  (rate_set_id, rate_type, band_min_rwf, band_max_rwf, rate_percent, fixed_amount_rwf,
   int_value, payer, label, sort_order, verified, verified_on, source_note)
SELECT s.id, src.* FROM (
  -- Modelling choice, not a rate: which base the PAYE bands apply to.
  -- 0 = gross, 1 = gross less employee pension. See docs/DEFECTS.md D21.
  SELECT 'paye_basis' AS rate_type, NULL AS band_min_rwf, NULL AS band_max_rwf,
         NULL AS rate_percent, NULL AS fixed_amount_rwf, 0 AS int_value,
         'employee' AS payer, 'PAYE assessed on gross pay' AS label, 5 AS sort_order,
         FALSE AS verified, NULL AS verified_on,
         'Modelling choice — deductibility of the pension contribution is unconfirmed' AS source_note

  -- CIT concessions that are NOT in CLAUDE.md.
  UNION ALL SELECT 'cit_microfinance', NULL, NULL, 0.000, NULL, NULL, 'entity',
    'CIT 0% — registered microfinance institutions', 23,
    FALSE, NULL, 'Phase 3 brief; no citation supplied'
  UNION ALL SELECT 'cit_sme', NULL, NULL, 20.000, NULL, NULL, 'entity',
    'CIT 20% — SME rate', 24,
    FALSE, NULL, 'Inherited from CitCalculator.tsx — contradicts the 28% standard. DEFECTS.md D10'
  UNION ALL SELECT 'cit_sme_turnover_threshold', NULL, NULL, NULL, 400000000, NULL, 'entity',
    'SME turnover threshold RWF 400,000,000', 25,
    FALSE, NULL, 'Inherited from CitCalculator.tsx — unconfirmed'
  UNION ALL SELECT 'cit_preferential_sez', NULL, NULL, 15.000, NULL, NULL, 'entity',
    'CIT 15% — Special Economic Zone', 26,
    FALSE, NULL, 'Inherited from CitCalculator.tsx — unconfirmed'
  UNION ALL SELECT 'cit_loss_carry_forward_years', NULL, NULL, NULL, NULL, 5, 'entity',
    'Loss carry-forward: 5 years', 27,
    TRUE, '2026-07-01', 'CLAUDE.md verified block — RRA, Jul 2026'
  UNION ALL SELECT 'cit_annual_return_due_months', NULL, NULL, NULL, NULL, 3, 'entity',
    'Annual CIT return due 3 months after FY end', 28,
    TRUE, '2026-07-01', 'CLAUDE.md verified block — RRA, Jul 2026'

  -- VAT deadline.
  UNION ALL SELECT 'vat_filing_due_day', NULL, NULL, NULL, NULL, 15, 'entity',
    'VAT return + payment due 15th of following month', 32,
    TRUE, '2026-07-01', 'CLAUDE.md verified block — RRA, Jul 2026'

  -- WHT — all inherited, none confirmed.
  UNION ALL SELECT 'wht_services',    NULL, NULL, 15.000, NULL, NULL, 'entity', 'WHT 15% — services',        50, FALSE, NULL, 'Inherited from WhtCalculator.tsx — unconfirmed'
  UNION ALL SELECT 'wht_dividends',   NULL, NULL, 15.000, NULL, NULL, 'entity', 'WHT 15% — dividends',       51, FALSE, NULL, 'Inherited from WhtCalculator.tsx — unconfirmed'
  UNION ALL SELECT 'wht_interest',    NULL, NULL, 15.000, NULL, NULL, 'entity', 'WHT 15% — interest',        52, FALSE, NULL, 'Inherited from WhtCalculator.tsx — unconfirmed'
  UNION ALL SELECT 'wht_rent',        NULL, NULL, 15.000, NULL, NULL, 'entity', 'WHT 15% — rent',            53, FALSE, NULL, 'Inherited from WhtCalculator.tsx — unconfirmed'
  UNION ALL SELECT 'wht_royalties',   NULL, NULL, 15.000, NULL, NULL, 'entity', 'WHT 15% — royalties',       54, FALSE, NULL, 'Inherited from WhtCalculator.tsx — unconfirmed'
  UNION ALL SELECT 'wht_management',  NULL, NULL, 15.000, NULL, NULL, 'entity', 'WHT 15% — management fees', 55, FALSE, NULL, 'Inherited from WhtCalculator.tsx — unconfirmed'
  UNION ALL SELECT 'wht_contractor',  NULL, NULL, 15.000, NULL, NULL, 'entity', 'WHT 15% — non-resident contractor', 56, FALSE, NULL, 'Inherited from WhtCalculator.tsx — unconfirmed'
  UNION ALL SELECT 'wht_treaty',      NULL, NULL, 10.000, NULL, NULL, 'entity', 'WHT 10% — DTA treaty rate', 57, FALSE, NULL, 'Inherited from WhtCalculator.tsx — unconfirmed'
  UNION ALL SELECT 'wht_filing_due_day', NULL, NULL, NULL, NULL, 15, 'entity', 'WHT due 15th of following month', 58, FALSE, NULL, 'Inherited from WhtCalculator.tsx — unconfirmed'

  -- Penalties — inherited, unconfirmed. DEFECTS.md D21.
  UNION ALL SELECT 'penalty_late_filing_flat',     NULL, NULL, 10.000, NULL, NULL, 'entity', 'Late filing: flat 10% of tax due',      60, FALSE, NULL, 'Inherited from PenaltyCalculator.tsx — unconfirmed'
  UNION ALL SELECT 'penalty_late_payment_monthly', NULL, NULL,  1.500, NULL, NULL, 'entity', 'Late payment: 1.5% per month',         61, FALSE, NULL, 'Inherited from PenaltyCalculator.tsx — unconfirmed'
) AS src
JOIN tax_rate_sets s ON s.code = 'RW-2026.1';

-- RW-2026.1 as a whole is not fully verified, because WHT/penalty/CIT-concession
-- rows within it are not.
UPDATE tax_rate_sets
   SET verified = FALSE, verified_on = '2026-07-01',
       source_note = CONCAT(source_note, ' | Phase 3: WHT, penalty and CIT SME/SEZ/microfinance rows are UNVERIFIED')
 WHERE code = 'RW-2026.1';

-- ── Kenya / Uganda / Tanzania — comparison only, nothing verified ───────────
-- Every figure below is lifted from CountryCompareTable.tsx and nothing else.
-- PAYE band THRESHOLDS were never in that code, only marginal rates, so no
-- paye_band rows are seeded — a liability cannot be computed for these.
INSERT INTO tax_rate_sets (code, country, effective_from, effective_to, is_active, verified, verified_on, source_note) VALUES
  ('KE-2026.1', 'Kenya',    '2026-01-01', NULL, TRUE, FALSE, NULL, 'UNVERIFIED — headline rates from CountryCompareTable.tsx, comparison display only'),
  ('UG-2026.1', 'Uganda',   '2026-01-01', NULL, TRUE, FALSE, NULL, 'UNVERIFIED — headline rates from CountryCompareTable.tsx, comparison display only'),
  ('TZ-2026.1', 'Tanzania', '2026-01-01', NULL, TRUE, FALSE, NULL, 'UNVERIFIED — headline rates from CountryCompareTable.tsx, comparison display only')
ON DUPLICATE KEY UPDATE source_note = VALUES(source_note), verified = VALUES(verified);

INSERT INTO tax_rates
  (rate_set_id, rate_type, rate_percent, int_value, payer, label, sort_order, verified, verified_on, source_note)
SELECT s.id, src.rate_type, src.rate_percent, src.int_value, src.payer, src.label, src.sort_order,
       FALSE, NULL, 'UNVERIFIED — CountryCompareTable.tsx headline rate'
FROM (
  SELECT 'KE-2026.1' AS code, 'cit_standard'    AS rate_type, 30.000 AS rate_percent, NULL AS int_value, 'entity' AS payer, 'CIT standard 30%'          AS label, 20 AS sort_order
  UNION ALL SELECT 'KE-2026.1', 'vat_standard',   16.000, NULL, 'entity',   'VAT standard 16%',              30
  UNION ALL SELECT 'KE-2026.1', 'paye_top_rate',  30.000, NULL, 'employee', 'PAYE top marginal rate 30%',     1
  UNION ALL SELECT 'KE-2026.1', 'wht_dividends',   5.000, NULL, 'entity',   'WHT dividends 5%',              51
  UNION ALL SELECT 'KE-2026.1', 'wht_services',    5.000, NULL, 'entity',   'WHT services 5% (base rate)',   50
  UNION ALL SELECT 'KE-2026.1', 'wht_interest',   15.000, NULL, 'entity',   'WHT interest 15%',              52

  UNION ALL SELECT 'UG-2026.1', 'cit_standard',   30.000, NULL, 'entity',   'CIT standard 30%',              20
  UNION ALL SELECT 'UG-2026.1', 'vat_standard',   18.000, NULL, 'entity',   'VAT standard 18%',              30
  UNION ALL SELECT 'UG-2026.1', 'paye_top_rate',  40.000, NULL, 'employee', 'PAYE top marginal rate 40%',     1
  UNION ALL SELECT 'UG-2026.1', 'wht_dividends',  15.000, NULL, 'entity',   'WHT dividends 15%',             51
  UNION ALL SELECT 'UG-2026.1', 'wht_services',    6.000, NULL, 'entity',   'WHT services 6% (base rate)',   50
  UNION ALL SELECT 'UG-2026.1', 'wht_interest',   15.000, NULL, 'entity',   'WHT interest 15%',              52

  UNION ALL SELECT 'TZ-2026.1', 'cit_standard',   30.000, NULL, 'entity',   'CIT standard 30%',              20
  UNION ALL SELECT 'TZ-2026.1', 'vat_standard',   18.000, NULL, 'entity',   'VAT standard 18%',              30
  UNION ALL SELECT 'TZ-2026.1', 'paye_top_rate',  30.000, NULL, 'employee', 'PAYE top marginal rate 30%',     1
  UNION ALL SELECT 'TZ-2026.1', 'wht_dividends',  10.000, NULL, 'entity',   'WHT dividends 10%',             51
  UNION ALL SELECT 'TZ-2026.1', 'wht_services',    5.000, NULL, 'entity',   'WHT services 5% (base rate)',   50
  UNION ALL SELECT 'TZ-2026.1', 'wht_interest',   10.000, NULL, 'entity',   'WHT interest 10%',              52
) AS src
JOIN tax_rate_sets s ON s.code = src.code;
