-- 004_attempts_progress.sql
-- Phase 1 reconciliation: MockQuizSession → attempts (+ attempt_answers);
-- MockPaperProgress → user_progress. No parallel quiz_sessions table.
--
-- MockQuizSession.score_pct / passed / questions_answered are DERIVED from
-- attempt_answers, not stored as independent truth. pass_rate_benchmark comes
-- from platform_config (011), not a per-row copy.

CREATE TABLE attempts (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id           BIGINT UNSIGNED NOT NULL,
  paper_area_id     INT UNSIGNED NOT NULL,
  started_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  submitted_at      TIMESTAMP NULL,
  questions_total   SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  questions_correct SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  score_pct         DECIMAL(5,2) NULL COMMENT 'Percent 0.00–100.00. Not money — DECIMAL is correct here',
  passed            BOOLEAN NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_attempt_user_created (user_id, created_at),
  KEY idx_attempt_paper_area (paper_area_id),
  KEY idx_attempt_user_paper (user_id, paper_area_id),
  CONSTRAINT fk_attempt_user       FOREIGN KEY (user_id)       REFERENCES app_users (id)   ON DELETE CASCADE,
  CONSTRAINT fk_attempt_paper_area FOREIGN KEY (paper_area_id) REFERENCES paper_areas (id) ON DELETE RESTRICT,
  CONSTRAINT chk_attempt_score CHECK (score_pct IS NULL OR (score_pct >= 0 AND score_pct <= 100))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- One row per answered question. UNIQUE(attempt_id, question_id) is the
-- structural fix for audit HIGH 3 (replay farming) — duplicates cannot be stored.
CREATE TABLE attempt_answers (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  attempt_id         BIGINT UNSIGNED NOT NULL,
  question_id        INT UNSIGNED NOT NULL,
  selected_option_id INT UNSIGNED NULL COMMENT 'NULL = skipped',
  is_correct         BOOLEAN NOT NULL DEFAULT FALSE,
  answered_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_answer_per_attempt (attempt_id, question_id),
  KEY idx_answer_question (question_id),
  KEY idx_answer_option (selected_option_id),
  CONSTRAINT fk_answer_attempt  FOREIGN KEY (attempt_id)         REFERENCES attempts (id)         ON DELETE CASCADE,
  CONSTRAINT fk_answer_question FOREIGN KEY (question_id)        REFERENCES question_bank (id)    ON DELETE RESTRICT,
  CONSTRAINT fk_answer_option   FOREIGN KEY (selected_option_id) REFERENCES question_options (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- MockPaperProgress → user_progress. One row per user per paper area.
CREATE TABLE user_progress (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       BIGINT UNSIGNED NOT NULL,
  paper_area_id INT UNSIGNED NOT NULL,
  status        ENUM('not-started','in-progress','passed') NOT NULL DEFAULT 'not-started',
  score_pct     DECIMAL(5,2) NULL,
  sitting_date  DATE NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_progress_user_paper (user_id, paper_area_id),
  KEY idx_progress_user_updated (user_id, updated_at),
  CONSTRAINT fk_progress_user       FOREIGN KEY (user_id)       REFERENCES app_users (id)   ON DELETE CASCADE,
  CONSTRAINT fk_progress_paper_area FOREIGN KEY (paper_area_id) REFERENCES paper_areas (id) ON DELETE RESTRICT,
  CONSTRAINT chk_progress_score CHECK (score_pct IS NULL OR (score_pct >= 0 AND score_pct <= 100))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- MockCpdRecord. is_at_risk is GENERATED, never stored (Phase 1 note).
CREATE TABLE cpd_records (
  id                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id              BIGINT UNSIGNED NOT NULL,
  year                 SMALLINT UNSIGNED NOT NULL,
  hours_completed      DECIMAL(5,1) NOT NULL DEFAULT 0,
  hours_required       DECIMAL(5,1) NOT NULL DEFAULT 40,
  structured_hours     DECIMAL(5,1) NOT NULL DEFAULT 0,
  structured_hours_min DECIMAL(5,1) NOT NULL DEFAULT 20,
  unstructured_hours   DECIMAL(5,1) NOT NULL DEFAULT 0,
  is_at_risk           BOOLEAN GENERATED ALWAYS AS (hours_completed < hours_required * 0.5) VIRTUAL,
  created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cpd_user_year (user_id, year),
  KEY idx_cpd_year (year),
  CONSTRAINT fk_cpd_user FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
