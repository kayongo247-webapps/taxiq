-- 018_auth.sql
--
-- Phase 4. Server-enforced authentication and authorization.
--
-- Design notes:
--   • sessions store the SHA-256 of an opaque token, never the token itself, so
--     a database dump yields no usable sessions.
--   • is_admin is a FLAG, separate from role. The brief is explicit that
--     /super-admin and /admin-insights must not be reachable by merely holding
--     the firm tier. Keeping them orthogonal also means an admin can hold any
--     billing tier without distorting entitlement checks.
--   • persona lives on user_profiles and is a self-declared PREFERENCE. It
--     drives the catalog filter and grants nothing. Role is the entitlement and
--     only payment or an admin may raise it.

ALTER TABLE app_users
  ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT FALSE
    COMMENT 'Grants /admin-insights and /super-admin. Orthogonal to role'
    AFTER role,
  ADD COLUMN is_demo BOOLEAN NOT NULL DEFAULT FALSE
    COMMENT 'Seeded demo account — safe to delete, never a real customer'
    AFTER is_admin,
  ADD COLUMN password_changed_at TIMESTAMP NULL AFTER password_hash,
  ADD KEY idx_user_is_admin (is_admin);

ALTER TABLE user_profiles
  ADD COLUMN persona ENUM('Student','Practitioner','Firm') NULL
    COMMENT 'Self-declared at signup. Drives the catalog filter. Grants NOTHING'
    AFTER exam_body;

CREATE TABLE sessions (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  token_hash   CHAR(64)     NOT NULL COMMENT 'SHA-256 of the opaque cookie token',
  user_id      BIGINT UNSIGNED NOT NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TIMESTAMP    NULL,
  expires_at   TIMESTAMP    NOT NULL,
  revoked_at   TIMESTAMP    NULL COMMENT 'Set on logout, password change, or admin revoke',
  ip_address   VARCHAR(45)  NULL,
  user_agent   VARCHAR(255) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_session_token (token_hash),
  KEY idx_session_user (user_id),
  KEY idx_session_expiry (expires_at),
  CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Rate-limiter state and auth audit log in one table: a failed-attempt log IS
-- the limiter's state. In MySQL rather than memory because on this host a
-- redeploy is how you ship, and an in-process counter would reset with it.
CREATE TABLE auth_attempts (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  action     ENUM('login','signup','password_reset_request','password_reset_confirm') NOT NULL,
  email      VARCHAR(190) NULL,
  ip_address VARCHAR(45)  NULL,
  success    BOOLEAN      NOT NULL DEFAULT FALSE,
  reason     VARCHAR(120) NULL COMMENT 'Server-side only. Never returned to the client',
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_attempt_email_window (action, email, success, created_at),
  KEY idx_attempt_ip_window (ip_address, success, created_at),
  KEY idx_attempt_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE password_reset_tokens (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  token_hash CHAR(64)     NOT NULL COMMENT 'SHA-256 of the emailed token',
  user_id    BIGINT UNSIGNED NOT NULL,
  expires_at TIMESTAMP    NOT NULL,
  used_at    TIMESTAMP    NULL COMMENT 'Single use — set on redemption',
  ip_address VARCHAR(45)  NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reset_token (token_hash),
  KEY idx_reset_user (user_id),
  KEY idx_reset_expiry (expires_at),
  CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
