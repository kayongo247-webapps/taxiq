import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne } from '@/lib/db/client';

/**
 * Public article reads. Published-only — draft rows never reach a visitor,
 * matching the questions table's draft/reviewed/published discipline.
 */

export interface ArticleSummary {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readMinutes: number;
  authorName: string;
  publishedAt: string | null;
}

export interface ArticleFaq {
  question: string;
  answer: string;
}

export interface ArticleDetail extends ArticleSummary {
  seoTitle: string;
  metaDescription: string;
  contentMd: string;
  relatedToolCode: string | null;
  relatedToolName: string | null;
  relatedToolHref: string | null;
  relatedArticleSlug: string | null;
  relatedArticleTitle: string | null;
  updatedAt: string;
  faqs: ArticleFaq[];
}

interface ArticleRow extends RowDataPacket {
  slug: string;
  title: string;
  seo_title: string;
  meta_description: string;
  excerpt: string;
  content_md: string;
  category: string;
  read_minutes: number;
  related_tool_code: string | null;
  related_article_slug: string | null;
  author_name: string;
  published_at: Date | null;
  updated_at: Date;
}

function toSummary(r: ArticleRow): ArticleSummary {
  return {
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt,
    category: r.category,
    readMinutes: r.read_minutes,
    authorName: r.author_name,
    publishedAt: r.published_at ? r.published_at.toISOString() : null,
  };
}

/** Newest-first, for the homepage teaser and the /articles index. */
export async function listPublishedArticles(limit?: number): Promise<ArticleSummary[]> {
  const rows = await query<ArticleRow>(
    `SELECT slug, title, seo_title, meta_description, excerpt, content_md, category,
            read_minutes, related_tool_code, related_article_slug, author_name,
            published_at, updated_at
       FROM articles
      WHERE status = 'published'
      ORDER BY published_at DESC
      ${limit ? `LIMIT ${Math.max(1, Math.min(50, Math.trunc(limit)))}` : ''}`
  );
  return rows.map(toSummary);
}

export async function getPublishedArticleBySlug(slug: string): Promise<ArticleDetail | null> {
  const row = await queryOne<ArticleRow>(
    `SELECT a.slug, a.title, a.seo_title, a.meta_description, a.excerpt, a.content_md,
            a.category, a.read_minutes, a.related_tool_code, a.related_article_slug,
            a.author_name, a.published_at, a.updated_at,
            t.name AS related_tool_name, t.href AS related_tool_href
       FROM articles a
       LEFT JOIN tools t ON t.code = a.related_tool_code
      WHERE a.slug = ? AND a.status = 'published'
      LIMIT 1`,
    [slug]
  );
  if (!row) return null;

  const r = row as ArticleRow & {
    related_tool_name: string | null;
    related_tool_href: string | null;
  };

  const relatedTitleRow = r.related_article_slug
    ? await queryOne<RowDataPacket & { title: string }>(
        `SELECT title FROM articles WHERE slug = ? AND status = 'published' LIMIT 1`,
        [r.related_article_slug]
      )
    : null;

  const faqRows = await query<RowDataPacket & { question: string; answer: string }>(
    `SELECT f.question, f.answer
       FROM article_faqs f
       JOIN articles a ON a.id = f.article_id
      WHERE a.slug = ?
      ORDER BY f.sort_order`,
    [slug]
  );

  return {
    ...toSummary(r),
    seoTitle: r.seo_title,
    metaDescription: r.meta_description,
    contentMd: r.content_md,
    relatedToolCode: r.related_tool_code,
    relatedToolName: r.related_tool_name,
    relatedToolHref: r.related_tool_href,
    relatedArticleSlug: r.related_article_slug,
    relatedArticleTitle: relatedTitleRow?.title ?? null,
    updatedAt: r.updated_at.toISOString(),
    faqs: faqRows.map((f) => ({ question: f.question, answer: f.answer })),
  };
}

/** All published slugs — for the sitemap and generateStaticParams-style needs. */
export async function listPublishedSlugs(): Promise<string[]> {
  const rows = await query<RowDataPacket & { slug: string }>(
    `SELECT slug FROM articles WHERE status = 'published'`
  );
  return rows.map((r) => r.slug);
}

/** The article(s) that fund a given tool's backlink — a tool may have more than one. */
export async function listArticlesForTool(toolCode: string): Promise<ArticleSummary[]> {
  const rows = await query<ArticleRow>(
    `SELECT slug, title, seo_title, meta_description, excerpt, content_md, category,
            read_minutes, related_tool_code, related_article_slug, author_name,
            published_at, updated_at
       FROM articles
      WHERE status = 'published' AND related_tool_code = ?
      ORDER BY published_at DESC`,
    [toolCode]
  );
  return rows.map(toSummary);
}
