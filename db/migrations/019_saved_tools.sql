-- 019_saved_tools.sql
--
-- Phase 5. Bookmarked tools become rows instead of a localStorage array.
--
-- `cpa_saved_tools` was a JSON array of tool ids in the browser, seeded with
-- four defaults on first visit. That meant bookmarks were per-device, silently
-- lost on cache clear, and identical for every user on a fresh browser.
--
-- Recently-used tools already have a home: tool_usage (migration 009), which
-- carries use_count and last_used_at. `cpa_recent_tools` is therefore retired
-- outright rather than given a table of its own.

CREATE TABLE saved_tools (
  user_id    BIGINT UNSIGNED NOT NULL,
  tool_id    INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, tool_id),
  KEY idx_saved_tool (tool_id),
  KEY idx_saved_user_created (user_id, created_at),
  CONSTRAINT fk_saved_user FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE,
  CONSTRAINT fk_saved_tool FOREIGN KEY (tool_id) REFERENCES tools (id)     ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
