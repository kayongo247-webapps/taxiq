-- 003_users.sql
-- app_users is the canonical user table (Phase 1: B's name wins over mock `users`).
-- user_profiles is 1-to-1 and holds the display/membership fields.

CREATE TABLE app_users (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email             VARCHAR(190) NOT NULL,
  password_hash     VARCHAR(255) NOT NULL,
  full_name         VARCHAR(160) NOT NULL,
  role              ENUM('free','student','practitioner','firm','admin') NOT NULL DEFAULT 'free',
  points_total      INT UNSIGNED NOT NULL DEFAULT 0,
  token_version     INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Bump to revoke outstanding JWTs (audit MEDIUM)',
  is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
  last_login_at     TIMESTAMP    NULL,
  created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_email (email),
  KEY idx_user_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- MockUserProfile. 1-to-1 with app_users; PK is also the FK.
CREATE TABLE user_profiles (
  user_id         BIGINT UNSIGNED NOT NULL,
  phone           VARCHAR(32)  NULL,
  job_title       VARCHAR(120) NULL,
  organization    VARCHAR(160) NULL,
  membership_id   VARCHAR(64)  NULL COMMENT 'e.g. ICPAR-TC-2024-0081',
  timezone        VARCHAR(64)  NOT NULL DEFAULT 'Africa/Kigali',
  bio             TEXT         NULL,
  avatar_initials CHAR(2)      NULL,
  country         ENUM('Rwanda','Kenya','Uganda','Tanzania') NULL,
  exam_body       ENUM('ICPAR','ICPAK','ICPAU','NBAA')       NULL,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  KEY idx_profile_membership (membership_id),
  CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- MockNotificationPreferences. 1-to-1 with app_users.
CREATE TABLE user_notification_preferences (
  user_id             BIGINT UNSIGNED NOT NULL,
  team_updates        BOOLEAN NOT NULL DEFAULT TRUE,
  cpd_deadlines       BOOLEAN NOT NULL DEFAULT TRUE,
  tool_access_changes BOOLEAN NOT NULL DEFAULT TRUE,
  weekly_report       BOOLEAN NOT NULL DEFAULT TRUE,
  member_joins        BOOLEAN NOT NULL DEFAULT FALSE,
  system_alerts       BOOLEAN NOT NULL DEFAULT TRUE,
  exam_reminders      BOOLEAN NOT NULL DEFAULT TRUE,
  new_tools           BOOLEAN NOT NULL DEFAULT TRUE,
  membership_renewal  BOOLEAN NOT NULL DEFAULT TRUE,
  tax_updates         BOOLEAN NOT NULL DEFAULT TRUE,
  email_digest        ENUM('daily','weekly','never') NOT NULL DEFAULT 'weekly',
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_notifprefs_user FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Deferred FK from 002 (question_reviews.reviewer_id) now that app_users exists.
ALTER TABLE question_reviews
  ADD CONSTRAINT fk_qrev_reviewer FOREIGN KEY (reviewer_id) REFERENCES app_users (id) ON DELETE SET NULL;
