-- 011_platform_config.sql
-- The derived constants block at the bottom of mockData.ts.
-- FIRM_TOTAL_SEATS is deliberately NOT here — it is per-firm and lives on
-- firms.seats_total (Phase 1 decision).

CREATE TABLE platform_config (
  config_key   VARCHAR(64)  NOT NULL,
  config_value VARCHAR(255) NOT NULL,
  value_type   ENUM('int','decimal','string','date','bool') NOT NULL DEFAULT 'string',
  description  VARCHAR(255) NULL,
  updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (config_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO platform_config (config_key, config_value, value_type, description) VALUES
  ('ICPAR_PASS_RATE_BENCHMARK', '58',                   'int',  'ICPAR pass rate benchmark, percent'),
  ('CPD_ANNUAL_REQUIRED',       '40',                   'int',  'Annual CPD hours required'),
  ('CPD_STRUCTURED_MIN',        '20',                   'int',  'Minimum structured CPD hours'),
  ('ICPAR_DEC_EXAM_DATE',       '2026-12-07T08:00:00Z', 'date', 'December 2026 ICPAR sitting'),
  ('ACTIVE_RATE_SET',           'RW-2026.1',            'string','Rate set version used by calculators')
ON DUPLICATE KEY UPDATE
  config_value = VALUES(config_value),
  value_type   = VALUES(value_type),
  description  = VALUES(description);
