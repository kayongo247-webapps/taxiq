-- 007_billing.sql
-- MONEY RULES (CLAUDE.md): integer RWF only, never FLOAT, never DECIMAL for currency.
-- The mock ships price_per_seat_usd:19 and amount_usd:380.00 (float USD) — a
-- per-seat USD model that does not exist in this product. All USD is dropped
-- here; the billing UI must be rewritten, not remapped. See DEFECTS.md D11.
--
-- Payment state comes from the provider webhook only. `paid` is never accepted
-- from a client. payment_events enforces webhook idempotency.

CREATE TABLE subscriptions (
  id                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id              BIGINT UNSIGNED NULL COMMENT 'Individual subscriber',
  firm_id              BIGINT UNSIGNED NULL COMMENT 'Firm subscriber',
  plan_code            VARCHAR(32)  NOT NULL COMMENT 'candidate | professional | firm_*',
  plan_name            VARCHAR(80)  NOT NULL,
  price_rwf            INT UNSIGNED NOT NULL COMMENT 'Integer RWF for the whole period',
  billing_period       ENUM('monthly','annual') NOT NULL,
  status               ENUM('active','cancelled','past_due','trialing') NOT NULL DEFAULT 'trialing',
  seats_total          SMALLINT UNSIGNED NULL COMMENT 'Firm plans only; NULL for individuals',
  current_period_start DATE NOT NULL,
  current_period_end   DATE NOT NULL,
  started_at           DATE NOT NULL,
  cancelled_at         TIMESTAMP NULL,
  created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sub_user (user_id),
  KEY idx_sub_firm (firm_id),
  KEY idx_sub_status (status),
  CONSTRAINT fk_sub_user FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE,
  CONSTRAINT fk_sub_firm FOREIGN KEY (firm_id) REFERENCES firms (id)     ON DELETE CASCADE,
  -- Exactly one owner. Preserves real FKs instead of a polymorphic owner_type/owner_id pair.
  CONSTRAINT chk_sub_one_owner CHECK ((user_id IS NOT NULL) XOR (firm_id IS NOT NULL)),
  CONSTRAINT chk_sub_period    CHECK (current_period_end > current_period_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE invoices (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  invoice_number  VARCHAR(32)  NOT NULL COMMENT 'Business identifier e.g. INV-2026-07',
  user_id         BIGINT UNSIGNED NULL,
  firm_id         BIGINT UNSIGNED NULL,
  subscription_id BIGINT UNSIGNED NULL,
  invoice_date    DATE NOT NULL,
  amount_rwf      INT UNSIGNED NOT NULL COMMENT 'Integer RWF. Never FLOAT, never USD',
  status          ENUM('paid','pending','failed') NOT NULL DEFAULT 'pending',
  description     VARCHAR(255) NOT NULL,
  seats           SMALLINT UNSIGNED NULL,
  pdf_url         VARCHAR(512) NULL COMMENT 'NULL until generated. Phase 7 regenerates on demand',
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_invoice_number (invoice_number),
  KEY idx_invoice_user (user_id),
  KEY idx_invoice_firm (firm_id),
  KEY idx_invoice_subscription (subscription_id),
  KEY idx_invoice_status_date (status, invoice_date),
  CONSTRAINT fk_invoice_user FOREIGN KEY (user_id)         REFERENCES app_users (id)     ON DELETE SET NULL,
  CONSTRAINT fk_invoice_firm FOREIGN KEY (firm_id)         REFERENCES firms (id)         ON DELETE SET NULL,
  CONSTRAINT fk_invoice_sub  FOREIGN KEY (subscription_id) REFERENCES subscriptions (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Mobile money, not cards. DATA-CONTRACT.md is correct and the mock's Visa
-- last_four:'4242' model is deleted. No PAN, no expiry, no cardholder name.
CREATE TABLE payment_methods (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      BIGINT UNSIGNED NULL,
  firm_id      BIGINT UNSIGNED NULL,
  provider     ENUM('mtn','airtel') NOT NULL,
  masked_phone VARCHAR(24) NOT NULL COMMENT 'e.g. +250 78* *** 456 — never the full number',
  account_name VARCHAR(160) NULL,
  is_default   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pm_user (user_id),
  KEY idx_pm_firm (firm_id),
  CONSTRAINT fk_pm_user FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE,
  CONSTRAINT fk_pm_firm FOREIGN KEY (firm_id) REFERENCES firms (id)     ON DELETE CASCADE,
  CONSTRAINT chk_pm_one_owner CHECK ((user_id IS NOT NULL) XOR (firm_id IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Webhook idempotency. UNIQUE(provider, provider_event_id) makes a replayed
-- webhook a no-op instead of a double credit. CLAUDE.md requires this.
CREATE TABLE payment_events (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  provider          ENUM('mtn','airtel') NOT NULL,
  provider_event_id VARCHAR(128) NOT NULL,
  event_type        VARCHAR(64)  NOT NULL,
  invoice_id        BIGINT UNSIGNED NULL,
  amount_rwf        INT UNSIGNED NULL,
  payload           JSON NULL,
  processed_at      TIMESTAMP NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payment_event (provider, provider_event_id),
  KEY idx_pe_invoice (invoice_id),
  CONSTRAINT fk_pe_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
