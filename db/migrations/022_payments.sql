-- 022_payments.sql
--
-- Phase 7. Mobile-money payments (MTN MoMo / Airtel Money via an aggregator),
-- per-tool entitlement, and purchased-document records.
--
-- Four things happen here, each explained where it occurs:
--   1. NEW `payments` table — the payment INTENT row, per the Phase 7 spec.
--   2. `payment_events` reworked — it stays the raw webhook log, but its
--      provider ENUM('mtn','airtel') cannot hold an aggregator name.
--   3. NEW `documents` table — stores INPUTS, never the rendered artefact.
--   4. Repricing tool-tax-filing-pack from 4,000 to 3,000 RWF (defect D12).
--
-- See docs/PAYMENTS.md for the provider decision and the integration contract
-- these shapes are derived from.


-- ─── 1. payments — the intent row ───────────────────────────────────────────
--
-- WHY A NEW TABLE RATHER THAN EXTENDING payment_events (Phase 2):
-- `payment_events` records "a webhook arrived". `payments` records "a user is
-- trying to buy something". Those have different lifecycles — one intent can
-- receive zero, one, or several events — so collapsing them would either lose
-- the intent when no callback ever arrives (the deploy-race case) or duplicate
-- the intent per event. They stay separate, joined on (provider, provider_ref).
--
-- provider_ref IS NULLABLE, and that is load-bearing. The aggregator's cashin
-- call accepts no metadata field, so the only join key is the `ref` it returns.
-- The row must therefore exist BEFORE the ref is known: we insert pending with
-- provider_ref = NULL, call the provider, then write the ref back. A crash in
-- between leaves a NULL-ref pending row that the expiry sweep collects, rather
-- than an orphaned charge we cannot attribute.
CREATE TABLE payments (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id         BIGINT UNSIGNED NOT NULL,
  kind            ENUM('pack','subscription') NOT NULL,
  tool_code       VARCHAR(64) NULL
    COMMENT 'Set for kind=pack. NULL for subscription. Not an FK: tools.code is the business key and a tool may be retired without orphaning payment history',
  plan_code       VARCHAR(32) NULL
    COMMENT 'Set for kind=subscription (candidate | professional | firm_*). NULL for pack',
  amount_rwf      INT UNSIGNED NOT NULL
    COMMENT 'Integer RWF. Read server-side from tools.price_rwf or the plan table at initiation — NEVER from the client',
  provider        VARCHAR(32) NOT NULL
    COMMENT 'Aggregator name, e.g. paypack | sandbox. NOT the telco — see channel',
  provider_ref    VARCHAR(128) NULL
    COMMENT 'Aggregator transaction ref. NULL between row insert and the cashin response; see the comment above this table',
  channel         ENUM('mtn','airtel') NULL
    COMMENT 'Which telco actually settled it. Requested at initiation, confirmed by the webhook payload',
  phone           VARCHAR(20) NOT NULL COMMENT 'E.164 without +, e.g. 250788123456',
  status          ENUM('pending','success','failed','expired') NOT NULL DEFAULT 'pending',
  idempotency_key VARCHAR(32) NOT NULL
    COMMENT 'Max 32 chars: the aggregator caps its Idempotency-Key header at 32. Same value is sent upstream and stored here',
  failure_reason  VARCHAR(255) NULL COMMENT 'Plain text for the user-facing failure state',
  raw_webhook     JSON NULL COMMENT 'Last webhook payload that settled this row',
  settled_at      TIMESTAMP NULL COMMENT 'When status left pending',
  expires_at      TIMESTAMP NOT NULL
    COMMENT 'A mobile-money prompt the user never approves must not stay pending forever',
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),

  -- The idempotency spine. A duplicate callback for the same (provider, ref)
  -- cannot create a second payment row; the webhook handler reads this row and
  -- recognises an already-settled payment instead of granting twice.
  -- MySQL treats NULLs as distinct in a UNIQUE index, so the many concurrent
  -- pending rows that briefly have provider_ref = NULL do not collide.
  UNIQUE KEY uq_payment_provider_ref (provider, provider_ref),

  -- One in-flight intent per user per idempotency key. Makes a double-submitted
  -- checkout form a no-op rather than two charges.
  UNIQUE KEY uq_payment_idem (user_id, idempotency_key),

  KEY idx_pay_user_status (user_id, status),
  KEY idx_pay_status_expires (status, expires_at)
    COMMENT 'Drives the expiry sweep',
  KEY idx_pay_tool (tool_code),

  CONSTRAINT fk_pay_user FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE,

  -- A pack payment must name a tool; a subscription must name a plan. Enforced
  -- in the database so no code path can write a payment that grants nothing.
  CONSTRAINT chk_pay_target CHECK (
    (kind = 'pack'         AND tool_code IS NOT NULL AND plan_code IS NULL) OR
    (kind = 'subscription' AND plan_code IS NOT NULL AND tool_code IS NULL)
  ),
  CONSTRAINT chk_pay_amount CHECK (amount_rwf > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;


-- ─── 2. payment_events — keep as the raw log, fix the provider column ───────
--
-- Phase 2 built this with UNIQUE (provider, provider_event_id) — already the
-- right replay-protection shape, so it is kept, not replaced. Two problems:
--
--   (a) provider was ENUM('mtn','airtel'), which models a DIRECT telco
--       integration. We are going through an aggregator that fronts both, so
--       the aggregator name does not fit the enum. Widened to VARCHAR, with the
--       telco moved to its own `channel` column.
--   (b) it linked only to invoices. A callback needs to resolve to the payment
--       intent, so payment_id and provider_ref are added.
ALTER TABLE payment_events
  MODIFY COLUMN provider VARCHAR(32) NOT NULL
    COMMENT 'Aggregator name (paypack | sandbox), not the telco',
  ADD COLUMN channel ENUM('mtn','airtel') NULL
    COMMENT 'Telco reported in the payload' AFTER provider,
  ADD COLUMN payment_id BIGINT UNSIGNED NULL
    COMMENT 'NULL when the callback arrived before we had committed the ref — see provider_ref' AFTER invoice_id,
  ADD COLUMN provider_ref VARCHAR(128) NULL
    COMMENT 'Lets an unmatched event be reconciled to its payment later, which is what makes arrival order irrelevant' AFTER payment_id,
  ADD COLUMN signature_verified BOOLEAN NOT NULL DEFAULT FALSE
    COMMENT 'FALSE means the HMAC did not match. Stored rather than discarded so a forgery attempt is auditable, but such a row NEVER settles a payment',
  ADD KEY idx_pe_payment (payment_id),
  ADD KEY idx_pe_ref_unprocessed (provider_ref, processed_at)
    COMMENT 'Drives the reconciliation sweep for events that arrived before their payment row',
  ADD CONSTRAINT fk_pe_payment FOREIGN KEY (payment_id) REFERENCES payments (id) ON DELETE SET NULL;


-- ─── 3. documents — inputs, never the artefact ──────────────────────────────
--
-- STORAGE DECISION (Phase 1 gate): docs/ARCHITECTURE.md records filesystem
-- persistence across a Hostinger redeploy as UNVERIFIED, and recommends
-- regenerating on demand from stored inputs rather than persisting the file.
-- Confirmed with the user 2026-08-05. So there is no path column and no BLOB
-- here: `input_json` plus `rate_set_version` is everything needed to re-render
-- the identical document at any later date.
--
-- rate_set_version is what makes a reissue honest: a pack bought under
-- RW-2026.1 re-renders with RW-2026.1 figures even after the rates change, so
-- the customer's document never silently mutates under them.
CREATE TABLE documents (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id           BIGINT UNSIGNED NOT NULL,
  payment_id        BIGINT UNSIGNED NULL
    COMMENT 'NULL only for an admin/manual grant. A purchased pack always has one',
  tool_code         VARCHAR(64) NOT NULL COMMENT 'Tool the pack came from',
  kind              VARCHAR(40) NOT NULL COMMENT 'Document type, e.g. filing-pack | tax-clearance',
  title             VARCHAR(160) NOT NULL COMMENT 'What the user sees in My Documents',
  input_json        JSON NOT NULL
    COMMENT 'The inputs the document is rendered from. This IS the document, in the sense that it is the only stored representation',
  rate_set_version  VARCHAR(16) NOT NULL COMMENT 'e.g. RW-2026.1. Pins the figures at purchase time',
  amount_rwf        INT UNSIGNED NOT NULL COMMENT 'What was paid, denormalised so My Documents needs no join to show it',
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_doc_user_created (user_id, created_at),
  KEY idx_doc_payment (payment_id),
  CONSTRAINT fk_doc_user    FOREIGN KEY (user_id)    REFERENCES app_users (id) ON DELETE CASCADE,
  CONSTRAINT fk_doc_payment FOREIGN KEY (payment_id) REFERENCES payments (id)  ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;


-- ─── 4. Reprice tool-tax-filing-pack: 4,000 → 3,000 RWF ─────────────────────
--
-- CLAUDE.md's money rules fix the pack ladder at 1,000 / 2,000 / 2,500 / 3,000.
-- This row shipped at 4,000, off the ladder — logged as defect D12 in Phase 1
-- and still unfixed. It matters now because the webhook verifies the paid
-- amount against the allowed price, and that check cannot be built on a ladder
-- a live row violates.
--
-- Repricing the row rather than amending CLAUDE.md: the constitution is the
-- authority, Phase 1 already classified this as a mistake rather than an
-- intended fifth rung, and amending the money rules to match a probably
-- accidental value would invert that relationship. Confirmed with the user
-- 2026-08-05.
UPDATE tools SET price_rwf = 3000
 WHERE code = 'tool-tax-filing-pack' AND price_rwf = 4000;

-- Then make the ladder structural, so it cannot drift again.
--
-- A CHECK is better than a one-off assertion in this migration: it enforces the
-- rule on every future INSERT and UPDATE, not just today. If a pack tool is ever
-- repriced off the ladder, the write fails at the database rather than surfacing
-- later as a payment whose amount can never match an allowed price.
--
-- `gate_type <> 'pack'` short-circuits for free/premium/firm tools, which
-- legitimately carry price_rwf = NULL. Verified before writing this: all 8 pack
-- rows have a non-NULL price and, after the UPDATE above, all are on the ladder —
-- so this ALTER validates cleanly rather than failing on legacy data.
ALTER TABLE tools
  ADD CONSTRAINT chk_tool_pack_ladder CHECK (
    gate_type <> 'pack' OR price_rwf IN (1000, 2000, 2500, 3000)
  );
