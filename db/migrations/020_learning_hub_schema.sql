-- 020_learning_hub_schema.sql
--
-- Phase 6. Schema for the real exam-prep hub: the 18-paper ICPAR curriculum,
-- prerequisite chains, a study-materials catalog, and a badges system that
-- previously existed only as UI counters nothing ever wrote to.
--
-- NAMING DECISION: the brief asks for a "papers" table. paper_areas (migration
-- 001) already IS that table — body/level/code/name/sort_order, with 785+
-- question FKs and the whole Phase 2 reconciliation resting on it. Adding a
-- second "papers" table would either duplicate it or require a sync job that
-- can drift. Extending paper_areas in place avoids both. Noted here since it
-- is a deliberate departure from the brief's literal table name, not an
-- oversight.

ALTER TABLE paper_areas
  ADD COLUMN sub_level   VARCHAR(40) NULL
    COMMENT 'UI grouping only, e.g. "Foundation Level 1" vs "Foundation Level 2". exam_levels stays 3 rows (foundation/intermediate/advanced) — this does not add a 4th real level'
    AFTER level_id,
  ADD COLUMN fee_rwf     INT UNSIGNED NULL COMMENT 'Integer RWF exam entry fee' AFTER sub_level,
  ADD COLUMN study_hours SMALLINT UNSIGNED NULL COMMENT 'Recommended study hours' AFTER fee_rwf,
  ADD COLUMN difficulty  ENUM('Easy','Medium','Hard','Very Hard') NULL AFTER study_hours,
  ADD COLUMN exam_tip    TEXT NULL AFTER difficulty,
  ADD COLUMN topics      JSON NULL COMMENT 'Ordered array of topic strings for the syllabus breakdown and generated study materials' AFTER exam_tip;

-- Prerequisite graph. Self-referencing many-to-many: a paper may require
-- several others passed; PaperMapper reads this to decide "Locked" vs
-- "Not Started".
CREATE TABLE paper_area_prerequisites (
  paper_area_id   INT UNSIGNED NOT NULL,
  prerequisite_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (paper_area_id, prerequisite_id),
  KEY idx_prereq_reverse (prerequisite_id),
  CONSTRAINT fk_prereq_paper FOREIGN KEY (paper_area_id)   REFERENCES paper_areas (id) ON DELETE CASCADE,
  CONSTRAINT fk_prereq_req   FOREIGN KEY (prerequisite_id) REFERENCES paper_areas (id) ON DELETE CASCADE,
  CONSTRAINT chk_prereq_not_self CHECK (paper_area_id <> prerequisite_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Catalog of DOWNLOADABLE MATERIAL TYPES, not per-paper content.
--
-- The mock (studyMaterialsData.ts) pre-rendered 18 papers × 4 countries × 3
-- types = 216 text blobs from template functions at import time. Storing 216
-- rows of near-duplicate generated text is worse than generating on request:
-- it drifts from paper_areas.topics the moment either is edited, and every
-- country variant is 90% identical boilerplate. This table instead holds the
-- 3 material TYPE DEFINITIONS; the Route Handler generates the actual text
-- per (paper, country) from paper_areas.topics + exam_tip + live tax_rate_sets
-- data, so a formula sheet always reflects the CURRENT verified rates instead
-- of a rate baked in at seed time. An admin adding a row here (e.g. a 4th
-- "Case Study Bank" type) makes it available for every paper immediately.
CREATE TABLE study_materials (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  material_type VARCHAR(32) NOT NULL COMMENT 'e.g. revision-guide, formula-sheet, practice-questions',
  label       VARCHAR(80)  NOT NULL,
  description_template VARCHAR(255) NOT NULL COMMENT 'May reference {code} and {country}',
  icon_emoji  VARCHAR(8)   NULL,
  sort_order  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_material_type (material_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Badges. A small, honest catalog computed from data this app actually
-- records — NOT a reconstruction of the old build's "37 badges chasing 30
-- questions" (docs/taxiq_bank_architecture.md). That number described a
-- content bank ~30x larger than what exists here; copying its badge COUNT
-- without copying its content bank would be exactly the kind of confident,
-- fabricated completeness this project has been trying to eliminate. Six
-- badges, each tied to a real, server-checkable criterion; more can be added
-- by inserting a row plus a case in lib/data/badges.ts's evaluator.
CREATE TABLE badges (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code        VARCHAR(40)  NOT NULL COMMENT 'Matches a case in the server-side evaluator',
  name        VARCHAR(80)  NOT NULL,
  description VARCHAR(255) NOT NULL,
  icon_emoji  VARCHAR(8)   NOT NULL,
  sort_order  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_badge_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE user_badges (
  user_id    BIGINT UNSIGNED NOT NULL,
  badge_id   INT UNSIGNED NOT NULL,
  awarded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, badge_id),
  KEY idx_user_badge_badge (badge_id),
  CONSTRAINT fk_user_badge_user  FOREIGN KEY (user_id)  REFERENCES app_users (id) ON DELETE CASCADE,
  CONSTRAINT fk_user_badge_badge FOREIGN KEY (badge_id) REFERENCES badges (id)    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO study_materials (material_type, label, description_template, icon_emoji, sort_order) VALUES
  ('revision-guide',     'Revision Guide',      'Comprehensive topic-by-topic revision notes for {code} — {country} syllabus', '📘', 1),
  ('formula-sheet',      'Formula Sheet',       'Key formulas, tax rates, and quick-reference data for {country}',            '📐', 2),
  ('practice-questions', 'Practice Questions',  'Exam-style questions with marking guidance — {country} context',             '✍️', 3);

INSERT INTO badges (code, name, description, icon_emoji, sort_order) VALUES
  ('first_attempt',   'First Steps',      'Completed your first practice attempt',              '🎯', 1),
  ('five_attempts',   'Building Momentum','Completed 5 practice attempts',                       '🔥', 2),
  ('first_pass',      'Cleared the Bar',  'Passed a paper for the first time',                   '✅', 3),
  ('perfect_score',   'Clean Sweep',      'Scored 100% on an attempt',                           '💯', 4),
  ('three_papers',    'Multi-Paper',      'Attempted 3 different papers',                        '📚', 5),
  ('early_bird',      'Early Bird',       'Practiced before 7am local time',                     '🌅', 6);
