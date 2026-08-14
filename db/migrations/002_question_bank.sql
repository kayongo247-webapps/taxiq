-- 002_question_bank.sql
-- The question bank and its options.
--
-- COLUMN CONTRACT — do not rename. docs/taxiq_pilot_seed.sql inserts exactly:
--   question_bank   (paper_area_id, question_text, explanation_text, topic,
--                    difficulty, status, source_type, source_note, version, reviewed_at)
--   question_options(question_id, option_label, option_text, is_correct, display_order)
-- and relies on LAST_INSERT_ID(), so question_bank.id must be AUTO_INCREMENT.
-- taxiq_cpa_question_seed.sql (785 questions) uses the same shape.
--
-- SECURITY (CLAUDE.md): question_options.is_correct must never be selected for an
-- unauthenticated request. Enforce in the query layer — there is no column-level
-- grant that survives an ORM. See docs/DEFECTS.md D9.

CREATE TABLE question_bank (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  paper_area_id    INT UNSIGNED NOT NULL,
  question_text    TEXT         NOT NULL,
  explanation_text TEXT         NULL,
  topic            VARCHAR(64)  NULL COMMENT 'Syllabus area e.g. RW-PAYE',
  difficulty       ENUM('easy','standard','hard') NOT NULL DEFAULT 'standard',
  status           ENUM('draft','published','retired') NOT NULL DEFAULT 'draft',
  source_type      ENUM('original','adapted','past_paper') NOT NULL DEFAULT 'original',
  source_note      VARCHAR(255) NULL,
  rates_version    VARCHAR(16)  NULL COMMENT 'e.g. RW-2026.1 — flags rate-sensitive items when law changes',
  version          INT UNSIGNED NOT NULL DEFAULT 1,
  reviewed_at      TIMESTAMP    NULL,
  created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_qb_paper_area (paper_area_id),
  KEY idx_qb_status (status),
  KEY idx_qb_topic (topic),
  KEY idx_qb_rates_version (rates_version),
  KEY idx_qb_area_status (paper_area_id, status),
  FULLTEXT KEY ft_qb_search (question_text, explanation_text),
  CONSTRAINT fk_qb_paper_area FOREIGN KEY (paper_area_id) REFERENCES paper_areas (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE question_options (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  question_id   INT UNSIGNED NOT NULL,
  option_label  CHAR(1)      NOT NULL COMMENT 'A/B/C/D',
  option_text   TEXT         NOT NULL,
  is_correct    BOOLEAN      NOT NULL DEFAULT FALSE,
  display_order TINYINT UNSIGNED NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_option_per_question (question_id, option_label),
  KEY idx_opt_question (question_id),
  CONSTRAINT fk_opt_question FOREIGN KEY (question_id) REFERENCES question_bank (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Review workflow (audit found these already had a home in B's schema).
CREATE TABLE question_reviews (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  question_id INT UNSIGNED NOT NULL,
  reviewer_id BIGINT UNSIGNED NULL,
  decision    ENUM('approved','rejected','needs_changes') NOT NULL,
  notes       TEXT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_qrev_question (question_id),
  KEY idx_qrev_reviewer (reviewer_id),
  CONSTRAINT fk_qrev_question FOREIGN KEY (question_id) REFERENCES question_bank (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
