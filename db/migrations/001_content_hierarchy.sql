-- 001_content_hierarchy.sql
-- Professional bodies → exam levels → paper areas.
--
-- COLUMN CONTRACT: the names and shape of these three tables are dictated by
-- docs/taxiq_pilot_seed.sql, which resolves paper_area_id via:
--   FROM paper_areas pa
--   JOIN professional_bodies pb ON pb.id = pa.body_id
--   JOIN exam_levels el ON el.id = pa.level_id
--   WHERE pb.code = ? AND el.code = ? AND pa.code = ?
-- Do not rename id/code/body_id/level_id — the 785-question seed resolves the
-- same way and must import unmodified.

CREATE TABLE professional_bodies (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code        VARCHAR(16)  NOT NULL,
  name        VARCHAR(160) NOT NULL,
  country     ENUM('Rwanda','Kenya','Uganda','Tanzania') NOT NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_body_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE exam_levels (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code        VARCHAR(32)  NOT NULL,
  name        VARCHAR(80)  NOT NULL,
  sort_order  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_level_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE paper_areas (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  body_id     INT UNSIGNED NOT NULL,
  level_id    INT UNSIGNED NOT NULL,
  code        VARCHAR(80)  NOT NULL,
  paper_code  VARCHAR(16)  NULL COMMENT 'Display code e.g. F2.4 — MockPaperProgress.paper_code',
  name        VARCHAR(160) NOT NULL,
  sort_order  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_paper_area_code (code),
  KEY idx_paper_area_body (body_id),
  KEY idx_paper_area_level (level_id),
  KEY idx_paper_area_paper_code (paper_code),
  CONSTRAINT fk_paper_area_body  FOREIGN KEY (body_id)  REFERENCES professional_bodies (id) ON DELETE RESTRICT,
  CONSTRAINT fk_paper_area_level FOREIGN KEY (level_id) REFERENCES exam_levels (id)         ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
