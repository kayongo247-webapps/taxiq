# Data Contract — TaxIQ Africa

Maps the Rocket.new UI's mock data (`src/data/mockData.ts`, written for Supabase)
to the canonical MySQL schema, reconciled against the existing 19-table schema
from the previous Express codebase.

Read this before writing any migration. Naming collisions at the bottom must be
resolved explicitly, not guessed.

Derived from `src/data/mockData.ts`'s TABLE MAP, retargeted from Supabase to MySQL and reconciled with the existing 19-table schema.

| Mock type / source | MySQL table | Status vs existing schema | Key fields the UI renders |
|---|---|---|---|
| `MockUser` | `app_users` | **Exists** — extend with `persona`, `firm_id`, `is_admin` | id, email, role, persona, created_at |
| `MockUserProfile` | `user_profiles` | New | user_id, name, body (ICPAR/ICPAK/ICPAU/NBAA), level, country, avatar |
| `MockCpdRecord` | `cpd_records` | New | user_id, title, provider, date, hours, category (structured/unstructured), certificate_ref, reflection |
| `MockQuizSession` | `quiz_sessions` | Overlaps existing `attempts` — **reconcile, do not duplicate** | user_id, paper_area_id, score, total, started_at, completed_at |
| `MockPaperProgress` | `paper_progress` | Overlaps existing `user_progress` — reconcile | user_id, paper_area_id, status (passed/in-progress/not-started), level, accuracy |
| `MockToolUsage` | `tool_usage` | New | user_id, tool_code, last_used_at, use_count |
| `MockCalcHistory` | `calculator_history` | New | user_id, tool_code, inputs JSON, result JSON, rate_set_version, created_at |
| `MockEvent` | `events` | New | type (CPD/Deadline/Exam/Workshop), title, date, body, cpd_hours |
| `MockActivityItem` | `activity_feed` | New | user_id, type (quiz/tool/study/achievement/paper), label, ref_id, created_at |
| `MockFirmMember` | `firm_members` | New | firm_id, user_id, firm_role (Admin/Manager/Member/Viewer), status |
| `MockInvite` | `firm_invites` | New | firm_id, email, token, status, expires_at |
| `MockToolAccess` | `firm_tool_access` | New | firm_id, user_id, tool_code, allowed |
| `MockSubscription` | `subscriptions` | New | owner_type (user/firm), owner_id, plan, status, seats, current_period_end |
| `MockInvoice` | `invoices` | New | subscription_id, amount_rwf **INT**, status, issued_at, paid_at |
| `MockPaymentMethod` | `payment_methods` | New | owner_id, provider (mtn/airtel), masked_phone, is_default |
| `MockNotification` | `notification_preferences` | New | user_id, channel, topic, enabled |
| `MockAdminKpi` | `admin_kpi_snapshots` | New | snapshot_date, metric, value |
| `MockTopTool` | `admin_top_tools` | New | snapshot_date, tool_code, uses |
| `src/data/tools.ts` (56 tools) | `tools` | New — **gates become config** | code, name, description, category, gate_type, price_rwf, time_estimate, persona, icon_name, href, is_new |
| `studyMaterialsData.ts` | `study_materials` + `papers` | New; reconcile `papers` with existing `paper_areas` | paper_area_id, material_type, title, ref |
| Constants (`ICPAR_DEC_EXAM_DATE`, `CPD_ANNUAL_REQUIRED`, `CPD_STRUCTURED_MIN`, `ICPAR_PASS_RATE_BENCHMARK`, `FIRM_TOTAL_SEATS`) | `platform_config` | New — admin-editable, never hardcoded | key, value, updated_by, updated_at |
| — (new, Phase 7) | `payments` | New | user_id, kind, tool_code, amount_rwf INT, provider, provider_ref UNIQUE, phone, status, idempotency_key, raw_webhook |
| — (new, Phase 7) | `documents` | New | user_id, tool_code, payment_id, kind, storage_ref, created_at |

**Naming collisions to resolve in Phase 1 (flag, don't guess):** mock `users` vs existing `app_users`; mock `quiz_sessions` vs existing `attempts` + `attempt_answers`; mock `paper_progress` vs existing `user_progress`; mock `papers` vs existing `paper_areas`.

**Invariants for every phase:** money is integer RWF (never FLOAT/DECIMAL); `is_correct` never leaves the server unauthenticated and never enters any client cache; gate type and price are rows in `tools`, never literals in components; every tax figure traces to a `tax_rate_sets` version (`RW-2026.1`).
