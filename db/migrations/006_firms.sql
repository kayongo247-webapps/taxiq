-- 006_firms.sql
-- `firms` is NEW (defect D19): seven mock interfaces declare firm_id → firms.id
-- but no MockFirm exists and DATA-CONTRACT.md never mapped it.
-- FIRM_TOTAL_SEATS (= 20) belongs here as seats_total, not in global config.

CREATE TABLE firms (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name             VARCHAR(160) NOT NULL,
  country          ENUM('Rwanda','Kenya','Uganda','Tanzania') NOT NULL DEFAULT 'Rwanda',
  seats_total      SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  billing_owner_id BIGINT UNSIGNED NULL COMMENT 'app_users.id who owns billing',
  billing_email    VARCHAR(190) NULL,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_firm_billing_owner (billing_owner_id),
  CONSTRAINT fk_firm_billing_owner FOREIGN KEY (billing_owner_id) REFERENCES app_users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- MockFirmMember. user_id is NULL until an invite is accepted (mock fm-004).
-- cpd_hours / tools_used / quiz_score in the mock are DERIVED — not stored here.
CREATE TABLE firm_members (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  firm_id        BIGINT UNSIGNED NOT NULL,
  user_id        BIGINT UNSIGNED NULL,
  invited_email  VARCHAR(190) NOT NULL COMMENT 'Identity before the account exists',
  display_name   VARCHAR(160) NULL,
  role           ENUM('Admin','Manager','Member','Viewer') NOT NULL DEFAULT 'Member',
  status         ENUM('Active','Pending','Inactive') NOT NULL DEFAULT 'Pending',
  last_active_at TIMESTAMP NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_member_firm_email (firm_id, invited_email),
  KEY idx_member_firm (firm_id),
  KEY idx_member_user (user_id),
  KEY idx_member_firm_status (firm_id, status),
  CONSTRAINT fk_member_firm FOREIGN KEY (firm_id) REFERENCES firms (id)     ON DELETE CASCADE,
  CONSTRAINT fk_member_user FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- MockInvite. invite_token is stored HASHED — a raw token in the DB is a
-- credential at rest. sent_by_name in the mock is denormalised; join instead.
CREATE TABLE firm_invites (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  firm_id           BIGINT UNSIGNED NOT NULL,
  email             VARCHAR(190) NOT NULL,
  role              ENUM('Admin','Manager','Member','Viewer') NOT NULL DEFAULT 'Member',
  status            ENUM('Pending','Accepted','Expired','Revoked') NOT NULL DEFAULT 'Pending',
  invite_token_hash CHAR(64) NOT NULL COMMENT 'SHA-256 of the token; raw token never stored',
  sent_by_user_id   BIGINT UNSIGNED NULL,
  sent_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at        TIMESTAMP NOT NULL,
  accepted_at       TIMESTAMP NULL,
  resend_count      SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_invite_token (invite_token_hash),
  KEY idx_invite_firm (firm_id),
  KEY idx_invite_sender (sent_by_user_id),
  KEY idx_invite_firm_status (firm_id, status),
  KEY idx_invite_email (email),
  CONSTRAINT fk_invite_firm   FOREIGN KEY (firm_id)         REFERENCES firms (id)     ON DELETE CASCADE,
  CONSTRAINT fk_invite_sender FOREIGN KEY (sent_by_user_id) REFERENCES app_users (id) ON DELETE SET NULL,
  CONSTRAINT chk_invite_expiry CHECK (expires_at > sent_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
