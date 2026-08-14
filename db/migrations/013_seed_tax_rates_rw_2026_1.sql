-- 013_seed_tax_rates_rw_2026_1.sql
-- RW-2026.1. Every figure here is from the verified block in CLAUDE.md.
-- This is the fix for audit HIGH 4 (tables existed, were never populated, so
-- rates stayed hardcoded and stale at CIT 30%).
--
-- Thresholds are integer RWF. Rates are DECIMAL percent (ratios, not money).

INSERT INTO tax_rate_sets (code, country, effective_from, effective_to, is_active, source_note) VALUES
  ('RW-2026.1', 'Rwanda', '2026-01-01', NULL, TRUE,
   'RRA verified Jul 2026. CIT per Law No. 051/2023; PAYE per 2023 reform; RSSB per 2025 reform')
ON DUPLICATE KEY UPDATE
  effective_from = VALUES(effective_from),
  is_active      = VALUES(is_active),
  source_note    = VALUES(source_note);

DELETE tr FROM tax_rates tr
  JOIN tax_rate_sets trs ON trs.id = tr.rate_set_id
 WHERE trs.code = 'RW-2026.1';

INSERT INTO tax_rates
  (rate_set_id, rate_type, band_min_rwf, band_max_rwf, rate_percent, fixed_amount_rwf, payer, label, sort_order)
SELECT trs.id, src.* FROM (
  -- PAYE monthly bands. The pre-2023 0/20/30 at 30k/100k structure must never appear.
  SELECT 'paye_band' AS rate_type,      0 AS band_min_rwf,   60000 AS band_max_rwf,  0.000 AS rate_percent, NULL AS fixed_amount_rwf, 'employee' AS payer, 'PAYE 0% up to 60,000'            AS label, 1 AS sort_order
  UNION ALL SELECT 'paye_band',     60001,  100000, 10.000, NULL, 'employee', 'PAYE 10% on 60,001–100,000',  2
  UNION ALL SELECT 'paye_band',    100001,  200000, 20.000, NULL, 'employee', 'PAYE 20% on 100,001–200,000', 3
  UNION ALL SELECT 'paye_band',    200001,    NULL, 30.000, NULL, 'employee', 'PAYE 30% above 200,000',      4

  -- RSSB 2026. Base includes transport allowance since the 2025 reform.
  UNION ALL SELECT 'rssb_pension',            NULL, NULL,  6.000, NULL, 'employee', 'RSSB pension employee 6%',        10
  UNION ALL SELECT 'rssb_pension',            NULL, NULL,  6.000, NULL, 'employer', 'RSSB pension employer 6%',        11
  UNION ALL SELECT 'rssb_maternity',          NULL, NULL,  0.300, NULL, 'employee', 'RSSB maternity employee 0.3%',    12
  UNION ALL SELECT 'rssb_maternity',          NULL, NULL,  0.300, NULL, 'employer', 'RSSB maternity employer 0.3%',    13
  UNION ALL SELECT 'rssb_occupational_hazard',NULL, NULL,  2.000, NULL, 'employer', 'RSSB occupational hazard 2% (employer only)', 14

  -- CIT. Standard is 28% since Law No. 051/2023 — never 30%.
  UNION ALL SELECT 'cit_standard',            NULL, NULL, 28.000, NULL, 'entity', 'CIT standard 28%',                             20
  UNION ALL SELECT 'cit_newly_listed_40pct',  NULL, NULL, 20.000, NULL, 'entity', 'CIT 20% — newly listed, >=40% public, 5 years',21
  UNION ALL SELECT 'cit_newly_listed_30pct',  NULL, NULL, 25.000, NULL, 'entity', 'CIT 25% — newly listed, >=30% public, 5 years',22

  -- VAT.
  UNION ALL SELECT 'vat_standard',            NULL, NULL, 18.000, NULL, 'entity', 'VAT standard 18%',                     30
  UNION ALL SELECT 'vat_registration_threshold', NULL, NULL, NULL, 20000000, 'entity', 'VAT registration threshold RWF 20,000,000/yr', 31

  -- Small business regimes.
  UNION ALL SELECT 'smallbiz_lump_sum',   12000000, 20000000, 3.000, NULL, 'entity', 'Small business 3% lump sum on turnover RWF 12M–20M', 40
) AS src
JOIN tax_rate_sets trs ON trs.code = 'RW-2026.1';
