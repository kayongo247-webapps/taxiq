-- 026_articles.sql
-- Phase 10 (SEO). Articles are rows, not files — editable from Super Admin
-- without a deploy, same discipline as 008_tools_registry.sql applied to
-- tools. No pre-existing "blog tables from Codebase B" were found anywhere
-- in this repo (db/migrations, db/seeds, or src) — this schema is designed
-- fresh, following this project's existing conventions (slug-keyed content,
-- draft/published lifecycle matching questions' status column, FK to tools
-- for the funnel link).
--
-- related_article_slug is deliberately NOT a foreign key: two article pairs
-- link to each other reciprocally (see docs/SEO.md §2), which would require
-- inserting both rows before either FK could resolve. tools.href already
-- established the precedent in this schema of an unenforced cross-reference
-- string rather than fighting insert ordering for a same-table self-link.

CREATE TABLE articles (
  id                    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug                  VARCHAR(160) NOT NULL COMMENT 'URL segment: /articles/:slug',
  title                 VARCHAR(200) NOT NULL COMMENT 'Display H1',
  seo_title             VARCHAR(70)  NOT NULL COMMENT '<title> tag — may differ from H1, kept under 60 display chars',
  meta_description      VARCHAR(170) NOT NULL,
  primary_keyword       VARCHAR(120) NOT NULL COMMENT 'For editorial reference — not rendered',
  excerpt               VARCHAR(280) NOT NULL COMMENT 'Card teaser on ArticlesSection',
  content_md            MEDIUMTEXT   NOT NULL COMMENT 'Markdown-lite body, rendered server-side',
  category              VARCHAR(60)  NOT NULL,
  read_minutes          SMALLINT UNSIGNED NOT NULL,
  related_tool_code     VARCHAR(64)  NULL COMMENT 'The funnel target — FK to tools.code',
  related_article_slug  VARCHAR(160) NULL COMMENT 'The one other article this links to — unenforced, see note above',
  author_name           VARCHAR(100) NOT NULL DEFAULT 'TaxIQ Editorial',
  status                ENUM('draft','published') NOT NULL DEFAULT 'draft',
  published_at          TIMESTAMP    NULL,
  created_at            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_article_slug (slug),
  KEY idx_article_status (status),
  KEY idx_article_related_tool (related_tool_code),
  CONSTRAINT fk_article_tool FOREIGN KEY (related_tool_code) REFERENCES tools (code) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- One row per FAQ item. Powers both the on-page FAQ block and the FAQPage
-- JSON-LD for that article — same data, two renderings, never two sources.
CREATE TABLE article_faqs (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  article_id  INT UNSIGNED NOT NULL,
  question    VARCHAR(300) NOT NULL,
  answer      TEXT NOT NULL,
  sort_order  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_faq_article (article_id),
  CONSTRAINT fk_faq_article FOREIGN KEY (article_id) REFERENCES articles (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
