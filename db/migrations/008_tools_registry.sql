-- 008_tools_registry.sql
-- The tool catalog becomes CONFIG, not code. src/data/tools.ts stops being the
-- runtime source of truth once Phase 5 reads from here.
--
-- ICON NOTE: tools.ts ships EMOJI (49 distinct across 56 tools), but icon_name is
-- specified to hold a Lucide component name. Those are different things, so they
-- get different columns: icon_emoji holds today's truth, icon_name stays NULL
-- until Phase 9 supplies real Lucide names. Nothing is guessed.
--
-- HREF NOTE: 30 of 56 tools have no href in tools.ts, and the 26 that do collapse
-- onto 3 routes. href is therefore nullable and NOT unique. Per-tool attribution
-- cannot come from routing — see tool_usage in 009 and DEFECTS.md D18.

CREATE TABLE tools (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code          VARCHAR(64)  NOT NULL COMMENT 'Stable key from tools.ts id, e.g. tool-paye-calculator',
  name          VARCHAR(120) NOT NULL,
  description   TEXT         NULL,
  category      ENUM('Getting Started','Calculate','Learn','Exam Prep','Analyze',
                     'Plan & Calendar','CPD & License','Firm Compliance','Reference') NOT NULL,
  gate_type     ENUM('free','pack','firm','premium') NOT NULL DEFAULT 'free',
  price_rwf     INT UNSIGNED NULL COMMENT 'Integer RWF. Set only when gate_type = pack',
  time_estimate VARCHAR(32)  NULL COMMENT 'Display string e.g. ~20 min',
  last_verified VARCHAR(32)  NULL COMMENT 'e.g. Jul 2026',
  icon_name     VARCHAR(48)  NULL COMMENT 'Lucide icon name — populated in Phase 9',
  icon_emoji    VARCHAR(16)  NULL COMMENT 'Current emoji from tools.ts; retired in Phase 9',
  href          VARCHAR(160) NULL COMMENT 'Nullable: 30 of 56 tools have no route yet',
  is_new        BOOLEAN      NOT NULL DEFAULT FALSE,
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  sort_order    SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tool_code (code),
  KEY idx_tool_category (category),
  KEY idx_tool_gate (gate_type),
  KEY idx_tool_sort (sort_order),
  -- A pack tool must be priced; a non-pack tool must not be.
  CONSTRAINT chk_tool_price CHECK (
    (gate_type = 'pack'  AND price_rwf IS NOT NULL) OR
    (gate_type <> 'pack' AND price_rwf IS NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- tools.ts `persona` is an array. Normalised rather than a SET so "all Student
-- tools" is an indexed join.
CREATE TABLE tool_personas (
  tool_id INT UNSIGNED NOT NULL,
  persona ENUM('Student','Practitioner','Firm') NOT NULL,
  PRIMARY KEY (tool_id, persona),
  KEY idx_tool_persona (persona),
  CONSTRAINT fk_tool_persona_tool FOREIGN KEY (tool_id) REFERENCES tools (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Server-side entitlement. This is what makes gate_type enforceable instead of a
-- localStorage claim (DEFECTS.md D15). Without it the 8 pack / 8 firm / 5 premium
-- tools cannot be sold.
CREATE TABLE tool_entitlements (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     BIGINT UNSIGNED NOT NULL,
  tool_id     INT UNSIGNED NOT NULL,
  source      ENUM('pack_purchase','subscription','firm_grant','manual') NOT NULL,
  invoice_id  BIGINT UNSIGNED NULL COMMENT 'Set for pack_purchase — proof of payment',
  granted_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at  TIMESTAMP NULL COMMENT 'NULL = perpetual (packs are one-off purchases)',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_entitlement (user_id, tool_id, source),
  KEY idx_ent_user (user_id),
  KEY idx_ent_tool (tool_id),
  KEY idx_ent_invoice (invoice_id),
  CONSTRAINT fk_ent_user    FOREIGN KEY (user_id)    REFERENCES app_users (id) ON DELETE CASCADE,
  CONSTRAINT fk_ent_tool    FOREIGN KEY (tool_id)    REFERENCES tools (id)     ON DELETE CASCADE,
  CONSTRAINT fk_ent_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id)  ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- MockFirmToolAccess. enabled_for_roles is an array → one row per role.
-- The mock's tool_category is dropped: its 6-value taxonomy shares no value with
-- the 9 real categories. Join to tools.category instead (DEFECTS.md D17).
CREATE TABLE firm_tool_access (
  firm_id    BIGINT UNSIGNED NOT NULL,
  tool_id    INT UNSIGNED NOT NULL,
  role       ENUM('Admin','Manager','Member','Viewer') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (firm_id, tool_id, role),
  KEY idx_fta_tool (tool_id),
  CONSTRAINT fk_fta_firm FOREIGN KEY (firm_id) REFERENCES firms (id) ON DELETE CASCADE,
  CONSTRAINT fk_fta_tool FOREIGN KEY (tool_id) REFERENCES tools (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
