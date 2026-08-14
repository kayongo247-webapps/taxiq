-- 009_engagement.sql
-- tool_usage, calculator_history, events, activity_feed.
-- Denormalised display fields in the mock (tool_name, tool_category, paper_name)
-- are dropped in favour of joins — Phase 1 decision. avatar_initials is the one
-- exception and lives on user_profiles.

CREATE TABLE tool_usage (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      BIGINT UNSIGNED NOT NULL,
  tool_id      INT UNSIGNED NOT NULL,
  use_count    INT UNSIGNED NOT NULL DEFAULT 1,
  last_used_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usage_user_tool (user_id, tool_id),
  KEY idx_usage_user_last (user_id, last_used_at),
  KEY idx_usage_tool (tool_id),
  CONSTRAINT fk_usage_user FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE,
  CONSTRAINT fk_usage_tool FOREIGN KEY (tool_id) REFERENCES tools (id)     ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- rate_set_id is what makes a stored calculation auditable after rates change.
CREATE TABLE calculator_history (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id         BIGINT UNSIGNED NOT NULL,
  tool_id         INT UNSIGNED NOT NULL,
  rate_set_id     INT UNSIGNED NULL COMMENT 'Rate version used — pin the calculation to RW-2026.1 etc.',
  inputs_summary  VARCHAR(255) NOT NULL,
  result_summary  VARCHAR(255) NOT NULL,
  inputs_json     JSON NULL COMMENT 'Structured inputs — lets Phase 7 regenerate a PDF without storing one',
  country         ENUM('Rwanda','Kenya','Uganda','Tanzania','Multi') NOT NULL DEFAULT 'Rwanda',
  calculated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_calc_user_created (user_id, created_at),
  KEY idx_calc_tool (tool_id),
  KEY idx_calc_rate_set (rate_set_id),
  CONSTRAINT fk_calc_user     FOREIGN KEY (user_id)     REFERENCES app_users (id)     ON DELETE CASCADE,
  CONSTRAINT fk_calc_tool     FOREIGN KEY (tool_id)     REFERENCES tools (id)         ON DELETE RESTRICT,
  CONSTRAINT fk_calc_rate_set FOREIGN KEY (rate_set_id) REFERENCES tax_rate_sets (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- MockEvent. Global calendar, not per-user.
CREATE TABLE events (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(200) NOT NULL,
  event_date  DATE NOT NULL,
  cpd_hours   DECIMAL(4,1) NOT NULL DEFAULT 0,
  event_type  ENUM('CPD','Deadline','Exam','Workshop') NOT NULL,
  is_urgent   BOOLEAN NOT NULL DEFAULT FALSE,
  country     ENUM('Rwanda','Kenya','Uganda','Tanzania') NULL COMMENT 'NULL = applies to all',
  description TEXT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_event_date (event_date),
  KEY idx_event_type_date (event_type, event_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE activity_feed (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       BIGINT UNSIGNED NOT NULL,
  activity_type ENUM('quiz','tool','study','achievement','paper') NOT NULL,
  title         VARCHAR(200) NOT NULL,
  detail        VARCHAR(255) NULL,
  occurred_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_activity_user_occurred (user_id, occurred_at),
  KEY idx_activity_type (activity_type),
  CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
