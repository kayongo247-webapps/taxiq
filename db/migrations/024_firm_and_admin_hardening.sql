-- 024_firm_and_admin_hardening.sql
--
-- Phase 8. Firm tenancy + Super Admin surfaces. Most of the firm/admin schema
-- already existed (firms, firm_members, firm_invites, firm_tool_access,
-- firm_analytics_monthly, question_reviews, super_admin_audit_events,
-- admin_kpi_snapshots, admin_top_tools, platform_config) — evidently built in
-- Phase 2 ahead of the screens that would use it, and nothing had queried any
-- of it until now. This migration adds exactly what is missing to build (a)-(g)
-- of the brief on top of that schema, and seeds the two-firm dataset the
-- tenancy test needs.


-- ─── 1. Two-tier admin permission ───────────────────────────────────────────
--
-- Rule (g): /admin-insights is read-only, /super-admin is mutating, and they
-- need SEPARATE permissions. Today there is only `is_admin`, which both screens
-- currently gate on — so anyone who can view analytics can also mutate content,
-- config, tools and other users' roles. That is the wrong shape for the
-- "require re-authentication for destructive actions" rule to attach to, since
-- there is no boundary marking which actions are destructive versus which
-- accounts should never reach them at all.
--
-- is_super_admin implies is_admin in application logic (requireSuperAdmin also
-- satisfies requireAdmin), not via a CHECK, so a super admin never loses
-- insights access if is_admin is toggled independently by mistake.
ALTER TABLE app_users
  ADD COLUMN is_super_admin TINYINT(1) NOT NULL DEFAULT 0
    COMMENT 'Grants /super-admin mutations. is_admin alone is read-only (/admin-insights)'
    AFTER is_admin;

-- The one seeded admin becomes the one seeded super admin. Demo accounts only;
-- see db/scripts/seed-demo-users.mjs for how their passwords are issued.
UPDATE app_users SET is_super_admin = TRUE WHERE is_admin = TRUE;


-- ─── 2. Step-up re-authentication for destructive admin actions ────────────
--
-- Rule (g). Tied to the SESSION (not a standalone timer), so elevation cannot
-- outlive the token it was granted to, and a stolen-but-still-valid session
-- cookie is not automatically elevated — the attacker would still need the
-- password. A route requiring elevation checks this column is within the last
-- N minutes (see lib/auth/superAdmin.ts); nothing here time-limits it further
-- than that application check, since "how recent is recent enough" is a policy
-- decision, not a schema one.
ALTER TABLE sessions
  ADD COLUMN admin_elevated_at TIMESTAMP NULL
    COMMENT 'Set by POST /api/admin/reauth after a fresh password check. NULL = not elevated';


-- ─── 3. Question review workflow: add the missing middle state ─────────────
--
-- question_bank.status was draft|published|retired (Phase 6). The brief asks
-- for draft → reviewed → published specifically, which needs an explicit
-- reviewed state distinguishable from draft — otherwise "has this been looked
-- at yet" is only answerable by joining question_reviews and hoping nothing
-- was reviewed twice with conflicting decisions.
ALTER TABLE question_bank
  MODIFY COLUMN status ENUM('draft','reviewed','published','retired') NOT NULL DEFAULT 'draft';


-- ─── 4. Question revision history, for the diff view ───────────────────────
--
-- Nothing previously captured a BEFORE image of a question on edit. Written by
-- the admin question-edit endpoint immediately before applying a change — one
-- row per edit, holding the state that is about to be overwritten. The diff
-- view is then "this revision" vs "the live row" (most recent edit) or
-- "revision N" vs "revision N+1" (historical). Options are stored as a JSON
-- snapshot rather than a normalised child table: they are read-only history,
-- never queried by anything except the diff renderer, so the flexibility of a
-- second relational table buys nothing here.
CREATE TABLE question_bank_revisions (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  question_id       INT UNSIGNED NOT NULL,
  version           INT UNSIGNED NOT NULL COMMENT 'Copied from question_bank.version at the moment of this snapshot',
  question_text     TEXT NOT NULL,
  explanation_text  TEXT NULL,
  topic             VARCHAR(64) NULL,
  difficulty        ENUM('easy','standard','hard') NOT NULL,
  status            ENUM('draft','reviewed','published','retired') NOT NULL,
  options_snapshot  JSON NOT NULL COMMENT 'Array of {label,text,isCorrect} at snapshot time',
  edited_by         BIGINT UNSIGNED NULL,
  edited_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_qbr_question (question_id, version),
  CONSTRAINT fk_qbr_question FOREIGN KEY (question_id) REFERENCES question_bank (id) ON DELETE CASCADE,
  CONSTRAINT fk_qbr_editor FOREIGN KEY (edited_by) REFERENCES app_users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;


-- ─── 5. Two-firm seed data, for the tenancy test the brief asks for ─────────
--
-- Firm A: demo.firm@taxiq.africa (user 3, already exists) becomes its Admin.
-- Firm B is a fresh firm with a fresh Admin — CLAUDE.md's example names, never
-- John Doe/Acme. Both get a handful of members in different states, an invite
-- each, and firm-tool-access rows, so cross-firm reads in the tenancy test have
-- real, non-empty data to fail to leak.
INSERT INTO firms (name, country, seats_total, billing_owner_id, billing_email, is_active)
VALUES ('Nyarugenge Supplies Ltd', 'Rwanda', 10, 3, 'billing@nyarugenge-supplies.rw', TRUE);
SET @firm_a = LAST_INSERT_ID();

INSERT INTO app_users (email, password_hash, full_name, role, is_admin, is_super_admin, is_demo, is_active)
VALUES ('mugisha.admin@gasabo-foods.rw', '$scrypt$not-a-real-login$', 'Mugisha Habimana', 'firm', FALSE, FALSE, TRUE, TRUE);
SET @firm_b_admin = LAST_INSERT_ID();

INSERT INTO firms (name, country, seats_total, billing_owner_id, billing_email, is_active)
VALUES ('Gasabo Foods', 'Rwanda', 5, @firm_b_admin, 'billing@gasabo-foods.rw', TRUE);
SET @firm_b = LAST_INSERT_ID();

-- Firm A membership: demo.firm (user 3) as Admin; demo.student (user 1) added
-- as a Member so Firm A has more than one row to cross-firm-probe.
INSERT INTO firm_members (firm_id, user_id, invited_email, display_name, role, status, last_active_at)
VALUES
  (@firm_a, 3, 'demo.firm@taxiq.africa', 'Aline Uwase', 'Admin', 'Active', NOW()),
  (@firm_a, 1, 'demo.student@taxiq.africa', 'Uwase Keza', 'Member', 'Active', NOW() - INTERVAL 2 DAY);

INSERT INTO firm_members (firm_id, user_id, invited_email, display_name, role, status)
VALUES (@firm_b, @firm_b_admin, 'mugisha.admin@gasabo-foods.rw', 'Mugisha Habimana', 'Admin', 'Active');

-- One pending invite per firm, so InviteTracker has a real row per tenant.
INSERT INTO firm_invites (firm_id, email, role, status, invite_token_hash, sent_by_user_id, expires_at)
VALUES
  (@firm_a, 'pending.a@nyarugenge-supplies.rw', 'Member', 'Pending',
   SHA2(CONCAT('seed-invite-a-', @firm_a), 256), 3, NOW() + INTERVAL 7 DAY),
  (@firm_b, 'pending.b@gasabo-foods.rw', 'Viewer', 'Pending',
   SHA2(CONCAT('seed-invite-b-', @firm_b), 256), @firm_b_admin, NOW() + INTERVAL 7 DAY);

-- Firm-tool access: both firms get the same 8 firm-gated tools enabled for
-- Admin; Firm A additionally opens them to Member. This is what makes the
-- fixed firm gate (lib/auth/entitlements.ts) meaningfully different per firm —
-- without per-firm rows here, every firm-role user would trivially see the
-- same fixture, which would not exercise tenancy at all.
INSERT INTO firm_tool_access (firm_id, tool_id, role)
SELECT @firm_a, id, 'Admin' FROM tools WHERE gate_type = 'firm';
INSERT INTO firm_tool_access (firm_id, tool_id, role)
SELECT @firm_a, id, 'Member' FROM tools WHERE gate_type = 'firm';
INSERT INTO firm_tool_access (firm_id, tool_id, role)
SELECT @firm_b, id, 'Admin' FROM tools WHERE gate_type = 'firm';
