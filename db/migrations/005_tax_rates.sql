-- 005_tax_rates.sql
-- Versioned tax rates. CLAUDE.md: every rate lives here at version RW-2026.1 and
-- is NEVER hardcoded in a component. Audit HIGH 4 found B had these tables but
-- never wired them, leaving CIT hardcoded at a stale 30%.
--
-- Percentages are DECIMAL (they are ratios, not money).
-- Band thresholds are INT RWF (they ARE money — integer only, per CLAUDE.md).

CREATE TABLE tax_rate_sets (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code           VARCHAR(24)  NOT NULL COMMENT 'e.g. RW-2026.1',
  country        ENUM('Rwanda','Kenya','Uganda','Tanzania') NOT NULL,
  effective_from DATE         NOT NULL,
  effective_to   DATE         NULL COMMENT 'NULL = currently in force',
  is_active      BOOLEAN      NOT NULL DEFAULT FALSE,
  source_note    VARCHAR(255) NULL COMMENT 'Legal citation, e.g. Law No. 051/2023',
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_rate_set_code (code),
  KEY idx_rate_set_country_active (country, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE tax_rates (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  rate_set_id    INT UNSIGNED NOT NULL,
  rate_type      VARCHAR(48)  NOT NULL COMMENT 'paye_band | cit_standard | vat_standard | rssb_* | wht_* ...',
  band_min_rwf   INT UNSIGNED NULL COMMENT 'Inclusive lower bound, integer RWF',
  band_max_rwf   INT UNSIGNED NULL COMMENT 'Inclusive upper bound; NULL = no ceiling',
  rate_percent   DECIMAL(6,3) NULL COMMENT 'e.g. 28.000 = 28%',
  fixed_amount_rwf INT UNSIGNED NULL COMMENT 'For flat/lump-sum regimes',
  payer          ENUM('employee','employer','entity','individual') NULL,
  label          VARCHAR(120) NOT NULL,
  sort_order     SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_rate_set (rate_set_id),
  KEY idx_rate_set_type (rate_set_id, rate_type),
  CONSTRAINT fk_rate_set FOREIGN KEY (rate_set_id) REFERENCES tax_rate_sets (id) ON DELETE CASCADE,
  CONSTRAINT chk_rate_band CHECK (band_min_rwf IS NULL OR band_max_rwf IS NULL OR band_max_rwf >= band_min_rwf),
  CONSTRAINT chk_rate_value CHECK (rate_percent IS NOT NULL OR fixed_amount_rwf IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
