-- ============================================================================
-- TaxIQ Africa — canonical MySQL schema
--
-- GENERATED from db/migrations/ by:
--   docker/mysql: mysqldump --no-data --skip-comments <db>
-- Do not edit by hand and do not apply directly to a database that already has
-- migrations recorded. This file is the readable snapshot; db/migrations/ is the
-- executable source of truth. Regenerate after adding a migration.
--
-- Engine InnoDB · utf8mb4 / utf8mb4_0900_ai_ci (MySQL 8.0+)
-- Money: integer RWF only. No FLOAT, no DOUBLE, no USD. Verified by
--        db/scripts/verify.mjs.
-- ============================================================================


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activity_feed` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `activity_type` enum('quiz','tool','study','achievement','paper') NOT NULL,
  `title` varchar(200) NOT NULL,
  `detail` varchar(255) DEFAULT NULL,
  `occurred_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_activity_user_occurred` (`user_id`,`occurred_at`),
  KEY `idx_activity_type` (`activity_type`),
  CONSTRAINT `fk_activity_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_kpi_snapshots` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `period_label` varchar(32) NOT NULL COMMENT 'e.g. July 2026',
  `period_start` date NOT NULL,
  `period_end` date NOT NULL,
  `active_users` int unsigned NOT NULL DEFAULT '0',
  `tool_sessions` int unsigned NOT NULL DEFAULT '0',
  `quiz_attempts` int unsigned NOT NULL DEFAULT '0',
  `calculator_runs` int unsigned NOT NULL DEFAULT '0',
  `user_retention_pct` decimal(5,2) NOT NULL DEFAULT '0.00',
  `active_users_delta_pct` decimal(6,2) NOT NULL DEFAULT '0.00' COMMENT 'Signed: -3.00 = -3%',
  `tool_sessions_delta_pct` decimal(6,2) NOT NULL DEFAULT '0.00',
  `quiz_attempts_delta_pct` decimal(6,2) NOT NULL DEFAULT '0.00',
  `calculator_runs_delta_pct` decimal(6,2) NOT NULL DEFAULT '0.00',
  `retention_delta_pct` decimal(6,2) NOT NULL DEFAULT '0.00',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_kpi_period` (`period_start`,`period_end`),
  KEY `idx_kpi_period_start` (`period_start`),
  CONSTRAINT `chk_kpi_period` CHECK ((`period_end` >= `period_start`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_top_tools` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `period_label` varchar(32) NOT NULL,
  `period_start` date NOT NULL,
  `rank_position` smallint unsigned NOT NULL COMMENT '`rank` is reserved in MySQL 8',
  `tool_id` int unsigned NOT NULL,
  `sessions` int unsigned NOT NULL DEFAULT '0',
  `growth_pct` decimal(6,2) NOT NULL DEFAULT '0.00',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_top_tool_period_rank` (`period_start`,`rank_position`),
  KEY `idx_top_tool_tool` (`tool_id`),
  CONSTRAINT `fk_top_tool_tool` FOREIGN KEY (`tool_id`) REFERENCES `tools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `app_users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(190) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `full_name` varchar(160) NOT NULL,
  `role` enum('free','student','practitioner','firm','admin') NOT NULL DEFAULT 'free',
  `points_total` int unsigned NOT NULL DEFAULT '0',
  `token_version` int unsigned NOT NULL DEFAULT '0' COMMENT 'Bump to revoke outstanding JWTs (audit MEDIUM)',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `last_login_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_email` (`email`),
  KEY `idx_user_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `attempt_answers` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `attempt_id` bigint unsigned NOT NULL,
  `question_id` int unsigned NOT NULL,
  `selected_option_id` int unsigned DEFAULT NULL COMMENT 'NULL = skipped',
  `is_correct` tinyint(1) NOT NULL DEFAULT '0',
  `answered_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_answer_per_attempt` (`attempt_id`,`question_id`),
  KEY `idx_answer_question` (`question_id`),
  KEY `idx_answer_option` (`selected_option_id`),
  CONSTRAINT `fk_answer_attempt` FOREIGN KEY (`attempt_id`) REFERENCES `attempts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_answer_option` FOREIGN KEY (`selected_option_id`) REFERENCES `question_options` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_answer_question` FOREIGN KEY (`question_id`) REFERENCES `question_bank` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `attempts` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `paper_area_id` int unsigned NOT NULL,
  `started_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `submitted_at` timestamp NULL DEFAULT NULL,
  `questions_total` smallint unsigned NOT NULL DEFAULT '0',
  `questions_correct` smallint unsigned NOT NULL DEFAULT '0',
  `score_pct` decimal(5,2) DEFAULT NULL COMMENT 'Percent 0.00–100.00. Not money — DECIMAL is correct here',
  `passed` tinyint(1) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_attempt_user_created` (`user_id`,`created_at`),
  KEY `idx_attempt_paper_area` (`paper_area_id`),
  KEY `idx_attempt_user_paper` (`user_id`,`paper_area_id`),
  CONSTRAINT `fk_attempt_paper_area` FOREIGN KEY (`paper_area_id`) REFERENCES `paper_areas` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_attempt_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_attempt_score` CHECK (((`score_pct` is null) or ((`score_pct` >= 0) and (`score_pct` <= 100))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `calculator_history` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `tool_id` int unsigned NOT NULL,
  `rate_set_id` int unsigned DEFAULT NULL COMMENT 'Rate version used — pin the calculation to RW-2026.1 etc.',
  `inputs_summary` varchar(255) NOT NULL,
  `result_summary` varchar(255) NOT NULL,
  `inputs_json` json DEFAULT NULL COMMENT 'Structured inputs — lets Phase 7 regenerate a PDF without storing one',
  `country` enum('Rwanda','Kenya','Uganda','Tanzania','Multi') NOT NULL DEFAULT 'Rwanda',
  `calculated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_calc_user_created` (`user_id`,`created_at`),
  KEY `idx_calc_tool` (`tool_id`),
  KEY `idx_calc_rate_set` (`rate_set_id`),
  CONSTRAINT `fk_calc_rate_set` FOREIGN KEY (`rate_set_id`) REFERENCES `tax_rate_sets` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_calc_tool` FOREIGN KEY (`tool_id`) REFERENCES `tools` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_calc_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cpd_records` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `year` smallint unsigned NOT NULL,
  `hours_completed` decimal(5,1) NOT NULL DEFAULT '0.0',
  `hours_required` decimal(5,1) NOT NULL DEFAULT '40.0',
  `structured_hours` decimal(5,1) NOT NULL DEFAULT '0.0',
  `structured_hours_min` decimal(5,1) NOT NULL DEFAULT '20.0',
  `unstructured_hours` decimal(5,1) NOT NULL DEFAULT '0.0',
  `is_at_risk` tinyint(1) GENERATED ALWAYS AS ((`hours_completed` < (`hours_required` * 0.5))) VIRTUAL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cpd_user_year` (`user_id`,`year`),
  KEY `idx_cpd_year` (`year`),
  CONSTRAINT `fk_cpd_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `events` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(200) NOT NULL,
  `event_date` date NOT NULL,
  `cpd_hours` decimal(4,1) NOT NULL DEFAULT '0.0',
  `event_type` enum('CPD','Deadline','Exam','Workshop') NOT NULL,
  `is_urgent` tinyint(1) NOT NULL DEFAULT '0',
  `country` enum('Rwanda','Kenya','Uganda','Tanzania') DEFAULT NULL COMMENT 'NULL = applies to all',
  `description` text,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_event_date` (`event_date`),
  KEY `idx_event_type_date` (`event_type`,`event_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `exam_levels` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(32) NOT NULL,
  `name` varchar(80) NOT NULL,
  `sort_order` smallint unsigned NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_level_code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `firm_analytics_monthly` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `firm_id` bigint unsigned NOT NULL,
  `month_start` date NOT NULL,
  `tool_uses` int unsigned NOT NULL DEFAULT '0',
  `quiz_attempts` int unsigned NOT NULL DEFAULT '0',
  `cpd_hours_logged` decimal(6,1) NOT NULL DEFAULT '0.0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_firm_month` (`firm_id`,`month_start`),
  KEY `idx_fam_month` (`month_start`),
  CONSTRAINT `fk_fam_firm` FOREIGN KEY (`firm_id`) REFERENCES `firms` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `firm_invites` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `firm_id` bigint unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `role` enum('Admin','Manager','Member','Viewer') NOT NULL DEFAULT 'Member',
  `status` enum('Pending','Accepted','Expired','Revoked') NOT NULL DEFAULT 'Pending',
  `invite_token_hash` char(64) NOT NULL COMMENT 'SHA-256 of the token; raw token never stored',
  `sent_by_user_id` bigint unsigned DEFAULT NULL,
  `sent_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` timestamp NOT NULL,
  `accepted_at` timestamp NULL DEFAULT NULL,
  `resend_count` smallint unsigned NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_invite_token` (`invite_token_hash`),
  KEY `idx_invite_firm` (`firm_id`),
  KEY `idx_invite_sender` (`sent_by_user_id`),
  KEY `idx_invite_firm_status` (`firm_id`,`status`),
  KEY `idx_invite_email` (`email`),
  CONSTRAINT `fk_invite_firm` FOREIGN KEY (`firm_id`) REFERENCES `firms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_invite_sender` FOREIGN KEY (`sent_by_user_id`) REFERENCES `app_users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_invite_expiry` CHECK ((`expires_at` > `sent_at`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `firm_members` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `firm_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned DEFAULT NULL,
  `invited_email` varchar(190) NOT NULL COMMENT 'Identity before the account exists',
  `display_name` varchar(160) DEFAULT NULL,
  `role` enum('Admin','Manager','Member','Viewer') NOT NULL DEFAULT 'Member',
  `status` enum('Active','Pending','Inactive') NOT NULL DEFAULT 'Pending',
  `last_active_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_member_firm_email` (`firm_id`,`invited_email`),
  KEY `idx_member_firm` (`firm_id`),
  KEY `idx_member_user` (`user_id`),
  KEY `idx_member_firm_status` (`firm_id`,`status`),
  CONSTRAINT `fk_member_firm` FOREIGN KEY (`firm_id`) REFERENCES `firms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_member_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `firm_tool_access` (
  `firm_id` bigint unsigned NOT NULL,
  `tool_id` int unsigned NOT NULL,
  `role` enum('Admin','Manager','Member','Viewer') NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`firm_id`,`tool_id`,`role`),
  KEY `idx_fta_tool` (`tool_id`),
  CONSTRAINT `fk_fta_firm` FOREIGN KEY (`firm_id`) REFERENCES `firms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fta_tool` FOREIGN KEY (`tool_id`) REFERENCES `tools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `firms` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(160) NOT NULL,
  `country` enum('Rwanda','Kenya','Uganda','Tanzania') NOT NULL DEFAULT 'Rwanda',
  `seats_total` smallint unsigned NOT NULL DEFAULT '0',
  `billing_owner_id` bigint unsigned DEFAULT NULL COMMENT 'app_users.id who owns billing',
  `billing_email` varchar(190) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_firm_billing_owner` (`billing_owner_id`),
  CONSTRAINT `fk_firm_billing_owner` FOREIGN KEY (`billing_owner_id`) REFERENCES `app_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoices` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `invoice_number` varchar(32) NOT NULL COMMENT 'Business identifier e.g. INV-2026-07',
  `user_id` bigint unsigned DEFAULT NULL,
  `firm_id` bigint unsigned DEFAULT NULL,
  `subscription_id` bigint unsigned DEFAULT NULL,
  `invoice_date` date NOT NULL,
  `amount_rwf` int unsigned NOT NULL COMMENT 'Integer RWF. Never FLOAT, never USD',
  `status` enum('paid','pending','failed') NOT NULL DEFAULT 'pending',
  `description` varchar(255) NOT NULL,
  `seats` smallint unsigned DEFAULT NULL,
  `pdf_url` varchar(512) DEFAULT NULL COMMENT 'NULL until generated. Phase 7 regenerates on demand',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_invoice_number` (`invoice_number`),
  KEY `idx_invoice_user` (`user_id`),
  KEY `idx_invoice_firm` (`firm_id`),
  KEY `idx_invoice_subscription` (`subscription_id`),
  KEY `idx_invoice_status_date` (`status`,`invoice_date`),
  CONSTRAINT `fk_invoice_firm` FOREIGN KEY (`firm_id`) REFERENCES `firms` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_invoice_sub` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_invoice_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `journal_case_entries` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `transaction_id` int unsigned NOT NULL,
  `sort_order` tinyint unsigned NOT NULL,
  `account_code` varchar(16) NOT NULL COMMENT 'e.g. 1002. No FK until the CoA is imported',
  `dr_rwf` int unsigned DEFAULT NULL COMMENT 'Integer RWF. Exactly one of dr/cr is set',
  `cr_rwf` int unsigned DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_entry_per_txn` (`transaction_id`,`sort_order`),
  KEY `idx_jce_txn` (`transaction_id`),
  KEY `idx_jce_account` (`account_code`),
  CONSTRAINT `fk_jce_txn` FOREIGN KEY (`transaction_id`) REFERENCES `journal_case_transactions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_jce_side` CHECK ((((`dr_rwf` is not null) and (`dr_rwf` > 0) and (`cr_rwf` is null)) or ((`cr_rwf` is not null) and (`cr_rwf` > 0) and (`dr_rwf` is null))))
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `journal_case_transactions` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `case_id` int unsigned NOT NULL,
  `sort_order` tinyint unsigned NOT NULL,
  `txn_date` date NOT NULL,
  `description` varchar(255) NOT NULL,
  `amount_rwf` int unsigned NOT NULL COMMENT 'Integer RWF',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_txn_per_case` (`case_id`,`sort_order`),
  KEY `idx_jct_case` (`case_id`),
  CONSTRAINT `fk_jct_case` FOREIGN KEY (`case_id`) REFERENCES `journal_cases` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `journal_cases` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(32) NOT NULL COMMENT 'e.g. SIM-CASE-0026',
  `bank` varchar(24) NOT NULL COMMENT 'e.g. SIM',
  `syllabus_area` varchar(64) NOT NULL,
  `level` enum('foundation','intermediate','advanced') NOT NULL,
  `difficulty` tinyint unsigned NOT NULL DEFAULT '3',
  `title` varchar(200) NOT NULL,
  `brief` text NOT NULL,
  `expected_journal_total_dr_rwf` int unsigned DEFAULT NULL COMMENT 'Sum of DR postings as stated by source. NOT the trial balance',
  `expected_journal_total_cr_rwf` int unsigned DEFAULT NULL,
  `learning_points` json DEFAULT NULL,
  `feeds` json DEFAULT NULL,
  `rates_version` varchar(16) DEFAULT NULL,
  `source_ref` varchar(255) DEFAULT NULL,
  `confidence` enum('verified','needs_expert_review') NOT NULL DEFAULT 'needs_expert_review',
  `status` enum('draft','published','retired') NOT NULL DEFAULT 'draft',
  `verified_at` date DEFAULT NULL,
  `version` int unsigned NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_journal_case_code` (`code`),
  KEY `idx_jc_status` (`status`),
  KEY `idx_jc_area` (`syllabus_area`),
  CONSTRAINT `chk_jc_difficulty` CHECK ((`difficulty` between 1 and 5))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `paper_areas` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `body_id` int unsigned NOT NULL,
  `level_id` int unsigned NOT NULL,
  `code` varchar(80) NOT NULL,
  `paper_code` varchar(16) DEFAULT NULL COMMENT 'Display code e.g. F2.4 — MockPaperProgress.paper_code',
  `name` varchar(160) NOT NULL,
  `sort_order` smallint unsigned NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_paper_area_code` (`code`),
  KEY `idx_paper_area_body` (`body_id`),
  KEY `idx_paper_area_level` (`level_id`),
  KEY `idx_paper_area_paper_code` (`paper_code`),
  CONSTRAINT `fk_paper_area_body` FOREIGN KEY (`body_id`) REFERENCES `professional_bodies` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_paper_area_level` FOREIGN KEY (`level_id`) REFERENCES `exam_levels` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_events` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `provider` enum('mtn','airtel') NOT NULL,
  `provider_event_id` varchar(128) NOT NULL,
  `event_type` varchar(64) NOT NULL,
  `invoice_id` bigint unsigned DEFAULT NULL,
  `amount_rwf` int unsigned DEFAULT NULL,
  `payload` json DEFAULT NULL,
  `processed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payment_event` (`provider`,`provider_event_id`),
  KEY `idx_pe_invoice` (`invoice_id`),
  CONSTRAINT `fk_pe_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_methods` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned DEFAULT NULL,
  `firm_id` bigint unsigned DEFAULT NULL,
  `provider` enum('mtn','airtel') NOT NULL,
  `masked_phone` varchar(24) NOT NULL COMMENT 'e.g. +250 78* *** 456 — never the full number',
  `account_name` varchar(160) DEFAULT NULL,
  `is_default` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pm_user` (`user_id`),
  KEY `idx_pm_firm` (`firm_id`),
  CONSTRAINT `fk_pm_firm` FOREIGN KEY (`firm_id`) REFERENCES `firms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pm_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_pm_one_owner` CHECK (((`user_id` is not null) xor (`firm_id` is not null)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `platform_config` (
  `config_key` varchar(64) NOT NULL,
  `config_value` varchar(255) NOT NULL,
  `value_type` enum('int','decimal','string','date','bool') NOT NULL DEFAULT 'string',
  `description` varchar(255) DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `professional_bodies` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(16) NOT NULL,
  `name` varchar(160) NOT NULL,
  `country` enum('Rwanda','Kenya','Uganda','Tanzania') NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_body_code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `question_bank` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `paper_area_id` int unsigned NOT NULL,
  `question_text` text NOT NULL,
  `explanation_text` text,
  `topic` varchar(64) DEFAULT NULL COMMENT 'Syllabus area e.g. RW-PAYE',
  `difficulty` enum('easy','standard','hard') NOT NULL DEFAULT 'standard',
  `status` enum('draft','published','retired') NOT NULL DEFAULT 'draft',
  `source_type` enum('original','adapted','past_paper') NOT NULL DEFAULT 'original',
  `source_note` varchar(255) DEFAULT NULL,
  `rates_version` varchar(16) DEFAULT NULL COMMENT 'e.g. RW-2026.1 — flags rate-sensitive items when law changes',
  `version` int unsigned NOT NULL DEFAULT '1',
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_qb_paper_area` (`paper_area_id`),
  KEY `idx_qb_status` (`status`),
  KEY `idx_qb_topic` (`topic`),
  KEY `idx_qb_rates_version` (`rates_version`),
  KEY `idx_qb_area_status` (`paper_area_id`,`status`),
  FULLTEXT KEY `ft_qb_search` (`question_text`,`explanation_text`),
  CONSTRAINT `fk_qb_paper_area` FOREIGN KEY (`paper_area_id`) REFERENCES `paper_areas` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `question_options` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `question_id` int unsigned NOT NULL,
  `option_label` char(1) NOT NULL COMMENT 'A/B/C/D',
  `option_text` text NOT NULL,
  `is_correct` tinyint(1) NOT NULL DEFAULT '0',
  `display_order` tinyint unsigned NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_option_per_question` (`question_id`,`option_label`),
  KEY `idx_opt_question` (`question_id`),
  CONSTRAINT `fk_opt_question` FOREIGN KEY (`question_id`) REFERENCES `question_bank` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `question_reviews` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `question_id` int unsigned NOT NULL,
  `reviewer_id` bigint unsigned DEFAULT NULL,
  `decision` enum('approved','rejected','needs_changes') NOT NULL,
  `notes` text,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_qrev_question` (`question_id`),
  KEY `idx_qrev_reviewer` (`reviewer_id`),
  CONSTRAINT `fk_qrev_question` FOREIGN KEY (`question_id`) REFERENCES `question_bank` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_qrev_reviewer` FOREIGN KEY (`reviewer_id`) REFERENCES `app_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `scenario_decision_options` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `decision_point_id` int unsigned NOT NULL,
  `option_index` tinyint unsigned NOT NULL COMMENT '0-based, matches source JSON `best`',
  `option_text` text NOT NULL,
  `is_best` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'ANSWER KEY — server-side only',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_option_per_dp` (`decision_point_id`,`option_index`),
  KEY `idx_sdo_dp` (`decision_point_id`),
  CONSTRAINT `fk_sdo_dp` FOREIGN KEY (`decision_point_id`) REFERENCES `scenario_decision_points` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=32 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `scenario_decision_points` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `scenario_id` int unsigned NOT NULL,
  `sort_order` tinyint unsigned NOT NULL,
  `prompt` text NOT NULL,
  `debrief` text COMMENT 'Shown after answering — explains the principle',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_dp_per_scenario` (`scenario_id`,`sort_order`),
  CONSTRAINT `fk_dp_scenario` FOREIGN KEY (`scenario_id`) REFERENCES `scenarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `scenarios` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(32) NOT NULL COMMENT 'e.g. ETH-SCN-0024',
  `bank` varchar(24) NOT NULL COMMENT 'e.g. QB-ETHICS',
  `paper_area_id` int unsigned DEFAULT NULL COMMENT 'NULL: ethics scenarios are not tied to one paper',
  `syllabus_area` varchar(64) NOT NULL COMMENT 'e.g. ETH-INTEGRITY',
  `level` enum('foundation','intermediate','advanced') NOT NULL,
  `difficulty` tinyint unsigned NOT NULL DEFAULT '3',
  `title` varchar(200) DEFAULT NULL,
  `stem` text NOT NULL,
  `iesba_principles` json DEFAULT NULL COMMENT 'Integrity, objectivity, confidentiality, ...',
  `feeds` json DEFAULT NULL COMMENT 'Which surfaces consume this item',
  `rates_version` varchar(16) DEFAULT NULL,
  `source_ref` varchar(255) DEFAULT NULL,
  `confidence` enum('verified','needs_expert_review') NOT NULL DEFAULT 'needs_expert_review',
  `status` enum('draft','published','retired') NOT NULL DEFAULT 'draft',
  `verified_at` date DEFAULT NULL,
  `version` int unsigned NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_scenario_code` (`code`),
  KEY `idx_scenario_status` (`status`),
  KEY `idx_scenario_area` (`syllabus_area`),
  KEY `idx_scenario_paper_area` (`paper_area_id`),
  KEY `idx_scenario_confidence` (`confidence`),
  CONSTRAINT `fk_scenario_paper_area` FOREIGN KEY (`paper_area_id`) REFERENCES `paper_areas` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_scenario_difficulty` CHECK ((`difficulty` between 1 and 5))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `schema_migrations` (
  `filename` varchar(255) NOT NULL,
  `checksum` char(64) NOT NULL,
  `applied_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `duration_ms` int unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`filename`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `subscriptions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned DEFAULT NULL COMMENT 'Individual subscriber',
  `firm_id` bigint unsigned DEFAULT NULL COMMENT 'Firm subscriber',
  `plan_code` varchar(32) NOT NULL COMMENT 'candidate | professional | firm_*',
  `plan_name` varchar(80) NOT NULL,
  `price_rwf` int unsigned NOT NULL COMMENT 'Integer RWF for the whole period',
  `billing_period` enum('monthly','annual') NOT NULL,
  `status` enum('active','cancelled','past_due','trialing') NOT NULL DEFAULT 'trialing',
  `seats_total` smallint unsigned DEFAULT NULL COMMENT 'Firm plans only; NULL for individuals',
  `current_period_start` date NOT NULL,
  `current_period_end` date NOT NULL,
  `started_at` date NOT NULL,
  `cancelled_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sub_user` (`user_id`),
  KEY `idx_sub_firm` (`firm_id`),
  KEY `idx_sub_status` (`status`),
  CONSTRAINT `fk_sub_firm` FOREIGN KEY (`firm_id`) REFERENCES `firms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sub_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_sub_one_owner` CHECK (((`user_id` is not null) xor (`firm_id` is not null))),
  CONSTRAINT `chk_sub_period` CHECK ((`current_period_end` > `current_period_start`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `super_admin_audit_events` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `actor_id` bigint unsigned DEFAULT NULL,
  `action` varchar(64) NOT NULL,
  `entity_type` varchar(64) DEFAULT NULL,
  `entity_id` varchar(64) DEFAULT NULL,
  `detail` json DEFAULT NULL,
  `ip_address` varbinary(16) DEFAULT NULL COMMENT 'INET6_ATON form',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_actor_created` (`actor_id`,`created_at`),
  KEY `idx_audit_action` (`action`),
  KEY `idx_audit_entity` (`entity_type`,`entity_id`),
  CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_id`) REFERENCES `app_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tax_rate_sets` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(24) NOT NULL COMMENT 'e.g. RW-2026.1',
  `country` enum('Rwanda','Kenya','Uganda','Tanzania') NOT NULL,
  `effective_from` date NOT NULL,
  `effective_to` date DEFAULT NULL COMMENT 'NULL = currently in force',
  `is_active` tinyint(1) NOT NULL DEFAULT '0',
  `source_note` varchar(255) DEFAULT NULL COMMENT 'Legal citation, e.g. Law No. 051/2023',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_rate_set_code` (`code`),
  KEY `idx_rate_set_country_active` (`country`,`is_active`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tax_rates` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `rate_set_id` int unsigned NOT NULL,
  `rate_type` varchar(48) NOT NULL COMMENT 'paye_band | cit_standard | vat_standard | rssb_* | wht_* ...',
  `band_min_rwf` int unsigned DEFAULT NULL COMMENT 'Inclusive lower bound, integer RWF',
  `band_max_rwf` int unsigned DEFAULT NULL COMMENT 'Inclusive upper bound; NULL = no ceiling',
  `rate_percent` decimal(6,3) DEFAULT NULL COMMENT 'e.g. 28.000 = 28%',
  `fixed_amount_rwf` int unsigned DEFAULT NULL COMMENT 'For flat/lump-sum regimes',
  `payer` enum('employee','employer','entity','individual') DEFAULT NULL,
  `label` varchar(120) NOT NULL,
  `sort_order` smallint unsigned NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_rate_set` (`rate_set_id`),
  KEY `idx_rate_set_type` (`rate_set_id`,`rate_type`),
  CONSTRAINT `fk_rate_set` FOREIGN KEY (`rate_set_id`) REFERENCES `tax_rate_sets` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_rate_band` CHECK (((`band_min_rwf` is null) or (`band_max_rwf` is null) or (`band_max_rwf` >= `band_min_rwf`))),
  CONSTRAINT `chk_rate_value` CHECK (((`rate_percent` is not null) or (`fixed_amount_rwf` is not null)))
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tool_entitlements` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `tool_id` int unsigned NOT NULL,
  `source` enum('pack_purchase','subscription','firm_grant','manual') NOT NULL,
  `invoice_id` bigint unsigned DEFAULT NULL COMMENT 'Set for pack_purchase — proof of payment',
  `granted_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` timestamp NULL DEFAULT NULL COMMENT 'NULL = perpetual (packs are one-off purchases)',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_entitlement` (`user_id`,`tool_id`,`source`),
  KEY `idx_ent_user` (`user_id`),
  KEY `idx_ent_tool` (`tool_id`),
  KEY `idx_ent_invoice` (`invoice_id`),
  CONSTRAINT `fk_ent_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ent_tool` FOREIGN KEY (`tool_id`) REFERENCES `tools` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ent_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tool_personas` (
  `tool_id` int unsigned NOT NULL,
  `persona` enum('Student','Practitioner','Firm') NOT NULL,
  PRIMARY KEY (`tool_id`,`persona`),
  KEY `idx_tool_persona` (`persona`),
  CONSTRAINT `fk_tool_persona_tool` FOREIGN KEY (`tool_id`) REFERENCES `tools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tool_usage` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `tool_id` int unsigned NOT NULL,
  `use_count` int unsigned NOT NULL DEFAULT '1',
  `last_used_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_usage_user_tool` (`user_id`,`tool_id`),
  KEY `idx_usage_user_last` (`user_id`,`last_used_at`),
  KEY `idx_usage_tool` (`tool_id`),
  CONSTRAINT `fk_usage_tool` FOREIGN KEY (`tool_id`) REFERENCES `tools` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_usage_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tools` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(64) NOT NULL COMMENT 'Stable key from tools.ts id, e.g. tool-paye-calculator',
  `name` varchar(120) NOT NULL,
  `description` text,
  `category` enum('Getting Started','Calculate','Learn','Exam Prep','Analyze','Plan & Calendar','CPD & License','Firm Compliance','Reference') NOT NULL,
  `gate_type` enum('free','pack','firm','premium') NOT NULL DEFAULT 'free',
  `price_rwf` int unsigned DEFAULT NULL COMMENT 'Integer RWF. Set only when gate_type = pack',
  `time_estimate` varchar(32) DEFAULT NULL COMMENT 'Display string e.g. ~20 min',
  `last_verified` varchar(32) DEFAULT NULL COMMENT 'e.g. Jul 2026',
  `icon_name` varchar(48) DEFAULT NULL COMMENT 'Lucide icon name — populated in Phase 9',
  `icon_emoji` varchar(16) DEFAULT NULL COMMENT 'Current emoji from tools.ts; retired in Phase 9',
  `href` varchar(160) DEFAULT NULL COMMENT 'Nullable: 30 of 56 tools have no route yet',
  `is_new` tinyint(1) NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `sort_order` smallint unsigned NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tool_code` (`code`),
  KEY `idx_tool_category` (`category`),
  KEY `idx_tool_gate` (`gate_type`),
  KEY `idx_tool_sort` (`sort_order`),
  CONSTRAINT `chk_tool_price` CHECK ((((`gate_type` = _utf8mb4'pack') and (`price_rwf` is not null)) or ((`gate_type` <> _utf8mb4'pack') and (`price_rwf` is null))))
) ENGINE=InnoDB AUTO_INCREMENT=57 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_notification_preferences` (
  `user_id` bigint unsigned NOT NULL,
  `team_updates` tinyint(1) NOT NULL DEFAULT '1',
  `cpd_deadlines` tinyint(1) NOT NULL DEFAULT '1',
  `tool_access_changes` tinyint(1) NOT NULL DEFAULT '1',
  `weekly_report` tinyint(1) NOT NULL DEFAULT '1',
  `member_joins` tinyint(1) NOT NULL DEFAULT '0',
  `system_alerts` tinyint(1) NOT NULL DEFAULT '1',
  `exam_reminders` tinyint(1) NOT NULL DEFAULT '1',
  `new_tools` tinyint(1) NOT NULL DEFAULT '1',
  `membership_renewal` tinyint(1) NOT NULL DEFAULT '1',
  `tax_updates` tinyint(1) NOT NULL DEFAULT '1',
  `email_digest` enum('daily','weekly','never') NOT NULL DEFAULT 'weekly',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_notifprefs_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_profiles` (
  `user_id` bigint unsigned NOT NULL,
  `phone` varchar(32) DEFAULT NULL,
  `job_title` varchar(120) DEFAULT NULL,
  `organization` varchar(160) DEFAULT NULL,
  `membership_id` varchar(64) DEFAULT NULL COMMENT 'e.g. ICPAR-TC-2024-0081',
  `timezone` varchar(64) NOT NULL DEFAULT 'Africa/Kigali',
  `bio` text,
  `avatar_initials` char(2) DEFAULT NULL,
  `country` enum('Rwanda','Kenya','Uganda','Tanzania') DEFAULT NULL,
  `exam_body` enum('ICPAR','ICPAK','ICPAU','NBAA') DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  KEY `idx_profile_membership` (`membership_id`),
  CONSTRAINT `fk_profile_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_progress` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `paper_area_id` int unsigned NOT NULL,
  `status` enum('not-started','in-progress','passed') NOT NULL DEFAULT 'not-started',
  `score_pct` decimal(5,2) DEFAULT NULL,
  `sitting_date` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_progress_user_paper` (`user_id`,`paper_area_id`),
  KEY `idx_progress_user_updated` (`user_id`,`updated_at`),
  KEY `fk_progress_paper_area` (`paper_area_id`),
  CONSTRAINT `fk_progress_paper_area` FOREIGN KEY (`paper_area_id`) REFERENCES `paper_areas` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_progress_user` FOREIGN KEY (`user_id`) REFERENCES `app_users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_progress_score` CHECK (((`score_pct` is null) or ((`score_pct` >= 0) and (`score_pct` <= 100))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

