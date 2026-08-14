-- 015_scenarios_journal_cases.sql
-- Item types that are not 4-option MCQs and therefore could not live in
-- question_bank. taxiq_pilot_seed.sql excluded three real, reviewed items for
-- exactly this reason:
--   ETH-SCN-0024, ETH-SCN-0025 (branching ethics scenarios)
--   SIM-CASE-0026            (double-entry journal case)
--
-- SECURITY (CLAUDE.md): scenario_decision_options.is_best and
-- journal_case_entries.dr_rwf/cr_rwf are ANSWER KEYS. Same rule as
-- question_options.is_correct — never selected for an unauthenticated request,
-- never in a static bundle, never in localStorage/IndexedDB/SW cache.
--
-- Difficulty here is the source JSON's 1–5 integer scale. question_bank uses a
-- 3-value ENUM ('easy','standard','hard') because that is what the pilot SQL
-- emits. The two scales are not reconciled — noted, not silently merged.

CREATE TABLE scenarios (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code             VARCHAR(32)  NOT NULL COMMENT 'e.g. ETH-SCN-0024',
  bank             VARCHAR(24)  NOT NULL COMMENT 'e.g. QB-ETHICS',
  paper_area_id    INT UNSIGNED NULL COMMENT 'NULL: ethics scenarios are not tied to one paper',
  syllabus_area    VARCHAR(64)  NOT NULL COMMENT 'e.g. ETH-INTEGRITY',
  level            ENUM('foundation','intermediate','advanced') NOT NULL,
  difficulty       TINYINT UNSIGNED NOT NULL DEFAULT 3,
  title            VARCHAR(200) NULL,
  stem             TEXT         NOT NULL,
  iesba_principles JSON         NULL COMMENT 'Integrity, objectivity, confidentiality, ...',
  feeds            JSON         NULL COMMENT 'Which surfaces consume this item',
  rates_version    VARCHAR(16)  NULL,
  source_ref       VARCHAR(255) NULL,
  confidence       ENUM('verified','needs_expert_review') NOT NULL DEFAULT 'needs_expert_review',
  status           ENUM('draft','published','retired') NOT NULL DEFAULT 'draft',
  verified_at      DATE         NULL,
  version          INT UNSIGNED NOT NULL DEFAULT 1,
  created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_scenario_code (code),
  KEY idx_scenario_status (status),
  KEY idx_scenario_area (syllabus_area),
  KEY idx_scenario_paper_area (paper_area_id),
  KEY idx_scenario_confidence (confidence),
  CONSTRAINT fk_scenario_paper_area FOREIGN KEY (paper_area_id) REFERENCES paper_areas (id) ON DELETE SET NULL,
  CONSTRAINT chk_scenario_difficulty CHECK (difficulty BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE scenario_decision_points (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  scenario_id INT UNSIGNED NOT NULL,
  sort_order  TINYINT UNSIGNED NOT NULL,
  prompt      TEXT NOT NULL,
  debrief     TEXT NULL COMMENT 'Shown after answering — explains the principle',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_dp_per_scenario (scenario_id, sort_order),
  CONSTRAINT fk_dp_scenario FOREIGN KEY (scenario_id) REFERENCES scenarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE scenario_decision_options (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  decision_point_id  INT UNSIGNED NOT NULL,
  option_index       TINYINT UNSIGNED NOT NULL COMMENT '0-based, matches source JSON `best`',
  option_text        TEXT NOT NULL,
  is_best            BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'ANSWER KEY — server-side only',
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_option_per_dp (decision_point_id, option_index),
  KEY idx_sdo_dp (decision_point_id),
  CONSTRAINT fk_sdo_dp FOREIGN KEY (decision_point_id) REFERENCES scenario_decision_points (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ── Journal cases ──────────────────────────────────────────────────────────
--
-- NAMING: the source JSON calls its totals `expected_trial_balance`, but the
-- figure it carries (9,980,000) is the sum of JOURNAL POSTINGS, not a trial
-- balance. The netted trial balance for SIM-CASE-0026 is 7,180,000, because
-- account 1002 nets to DR 3,200,000 after two credits. Both are internally
-- balanced, so neither is arithmetically wrong — but grading a student's trial
-- balance against 9,980,000 would mark a correct answer wrong. The column is
-- therefore named for what it actually holds. The real trial balance is always
-- derivable from journal_case_entries and is deliberately not stored.

CREATE TABLE journal_cases (
  id                          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code                        VARCHAR(32)  NOT NULL COMMENT 'e.g. SIM-CASE-0026',
  bank                        VARCHAR(24)  NOT NULL COMMENT 'e.g. SIM',
  syllabus_area               VARCHAR(64)  NOT NULL,
  level                       ENUM('foundation','intermediate','advanced') NOT NULL,
  difficulty                  TINYINT UNSIGNED NOT NULL DEFAULT 3,
  title                       VARCHAR(200) NOT NULL,
  brief                       TEXT NOT NULL,
  expected_journal_total_dr_rwf INT UNSIGNED NULL COMMENT 'Sum of DR postings as stated by source. NOT the trial balance',
  expected_journal_total_cr_rwf INT UNSIGNED NULL,
  learning_points             JSON NULL,
  feeds                       JSON NULL,
  rates_version               VARCHAR(16)  NULL,
  source_ref                  VARCHAR(255) NULL,
  confidence                  ENUM('verified','needs_expert_review') NOT NULL DEFAULT 'needs_expert_review',
  status                      ENUM('draft','published','retired') NOT NULL DEFAULT 'draft',
  verified_at                 DATE NULL,
  version                     INT UNSIGNED NOT NULL DEFAULT 1,
  created_at                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_journal_case_code (code),
  KEY idx_jc_status (status),
  KEY idx_jc_area (syllabus_area),
  CONSTRAINT chk_jc_difficulty CHECK (difficulty BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE journal_case_transactions (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  case_id     INT UNSIGNED NOT NULL,
  sort_order  TINYINT UNSIGNED NOT NULL,
  txn_date    DATE NOT NULL,
  description VARCHAR(255) NOT NULL,
  amount_rwf  INT UNSIGNED NOT NULL COMMENT 'Integer RWF',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_txn_per_case (case_id, sort_order),
  KEY idx_jct_case (case_id),
  CONSTRAINT fk_jct_case FOREIGN KEY (case_id) REFERENCES journal_cases (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- account_code is a PLAIN STRING with no FK. The 1001–5600 chart of accounts is
-- not in this repo, and inventing account names would be worse than a missing
-- join. Add chart_of_accounts + the FK in a later migration once the CoA lands.
CREATE TABLE journal_case_entries (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  transaction_id INT UNSIGNED NOT NULL,
  sort_order     TINYINT UNSIGNED NOT NULL,
  account_code   VARCHAR(16) NOT NULL COMMENT 'e.g. 1002. No FK until the CoA is imported',
  dr_rwf         INT UNSIGNED NULL COMMENT 'Integer RWF. Exactly one of dr/cr is set',
  cr_rwf         INT UNSIGNED NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_entry_per_txn (transaction_id, sort_order),
  KEY idx_jce_txn (transaction_id),
  KEY idx_jce_account (account_code),
  CONSTRAINT fk_jce_txn FOREIGN KEY (transaction_id) REFERENCES journal_case_transactions (id) ON DELETE CASCADE,
  -- A posting is a debit or a credit, never both, never neither, never zero.
  CONSTRAINT chk_jce_side CHECK (
    ((dr_rwf IS NOT NULL AND dr_rwf > 0) AND cr_rwf IS NULL) OR
    ((cr_rwf IS NOT NULL AND cr_rwf > 0) AND dr_rwf IS NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
