-- 010_analytics.sql
-- Aggregate snapshots written by a scheduled job, not by request handlers.

CREATE TABLE admin_kpi_snapshots (
  id                       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  period_label             VARCHAR(32) NOT NULL COMMENT 'e.g. July 2026',
  period_start             DATE NOT NULL,
  period_end               DATE NOT NULL,
  active_users             INT UNSIGNED NOT NULL DEFAULT 0,
  tool_sessions            INT UNSIGNED NOT NULL DEFAULT 0,
  quiz_attempts            INT UNSIGNED NOT NULL DEFAULT 0,
  calculator_runs          INT UNSIGNED NOT NULL DEFAULT 0,
  user_retention_pct       DECIMAL(5,2) NOT NULL DEFAULT 0,
  active_users_delta_pct   DECIMAL(6,2) NOT NULL DEFAULT 0 COMMENT 'Signed: -3.00 = -3%',
  tool_sessions_delta_pct  DECIMAL(6,2) NOT NULL DEFAULT 0,
  quiz_attempts_delta_pct  DECIMAL(6,2) NOT NULL DEFAULT 0,
  calculator_runs_delta_pct DECIMAL(6,2) NOT NULL DEFAULT 0,
  retention_delta_pct      DECIMAL(6,2) NOT NULL DEFAULT 0,
  created_at               TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_kpi_period (period_start, period_end),
  KEY idx_kpi_period_start (period_start),
  CONSTRAINT chk_kpi_period CHECK (period_end >= period_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- MockTopTool. Keys on tool_id and carries NO category of its own: the mock's
-- 6-value ToolCategory shares no value with the 9 real categories (DEFECTS.md D17).
CREATE TABLE admin_top_tools (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  period_label VARCHAR(32) NOT NULL,
  period_start DATE NOT NULL,
  rank_position SMALLINT UNSIGNED NOT NULL COMMENT '`rank` is reserved in MySQL 8',
  tool_id      INT UNSIGNED NOT NULL,
  sessions     INT UNSIGNED NOT NULL DEFAULT 0,
  growth_pct   DECIMAL(6,2) NOT NULL DEFAULT 0,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_top_tool_period_rank (period_start, rank_position),
  KEY idx_top_tool_tool (tool_id),
  CONSTRAINT fk_top_tool_tool FOREIGN KEY (tool_id) REFERENCES tools (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- MockFirmAnalyticsMonth — the 19th interface, missing from the TABLE MAP (D20).
CREATE TABLE firm_analytics_monthly (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  firm_id          BIGINT UNSIGNED NOT NULL,
  month_start      DATE NOT NULL,
  tool_uses        INT UNSIGNED NOT NULL DEFAULT 0,
  quiz_attempts    INT UNSIGNED NOT NULL DEFAULT 0,
  cpd_hours_logged DECIMAL(6,1) NOT NULL DEFAULT 0,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_firm_month (firm_id, month_start),
  KEY idx_fam_month (month_start),
  CONSTRAINT fk_fam_firm FOREIGN KEY (firm_id) REFERENCES firms (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE super_admin_audit_events (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_id    BIGINT UNSIGNED NULL,
  action      VARCHAR(64)  NOT NULL,
  entity_type VARCHAR(64)  NULL,
  entity_id   VARCHAR(64)  NULL,
  detail      JSON NULL,
  ip_address  VARBINARY(16) NULL COMMENT 'INET6_ATON form',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_actor_created (actor_id, created_at),
  KEY idx_audit_action (action),
  KEY idx_audit_entity (entity_type, entity_id),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES app_users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
