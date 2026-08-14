import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne, withTransaction } from '@/lib/db/client';
import { ClientError } from '@/lib/api/handler';
import { writeAudit } from '@/lib/audit';

export class ArticleAdminError extends ClientError {}

export interface ArticleAdminRow {
  slug: string;
  title: string;
  category: string;
  status: 'draft' | 'published';
  relatedToolCode: string | null;
  updatedAt: string;
}

export async function listArticlesForAdmin(): Promise<ArticleAdminRow[]> {
  const rows = await query<
    RowDataPacket & {
      slug: string;
      title: string;
      category: string;
      status: 'draft' | 'published';
      related_tool_code: string | null;
      updated_at: Date;
    }
  >(
    `SELECT slug, title, category, status, related_tool_code, updated_at
       FROM articles
      ORDER BY updated_at DESC`
  );
  return rows.map((r) => ({
    slug: r.slug,
    title: r.title,
    category: r.category,
    status: r.status,
    relatedToolCode: r.related_tool_code,
    updatedAt: r.updated_at.toISOString(),
  }));
}

export interface ArticleAdminDetail extends ArticleAdminRow {
  seoTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  excerpt: string;
  contentMd: string;
  readMinutes: number;
  relatedArticleSlug: string | null;
  authorName: string;
  faqs: { question: string; answer: string }[];
}

export async function getArticleForAdmin(slug: string): Promise<ArticleAdminDetail | null> {
  const row = await queryOne<
    RowDataPacket & {
      slug: string;
      title: string;
      seo_title: string;
      meta_description: string;
      primary_keyword: string;
      excerpt: string;
      content_md: string;
      category: string;
      read_minutes: number;
      related_tool_code: string | null;
      related_article_slug: string | null;
      author_name: string;
      status: 'draft' | 'published';
      updated_at: Date;
    }
  >(
    `SELECT slug, title, seo_title, meta_description, primary_keyword, excerpt, content_md,
            category, read_minutes, related_tool_code, related_article_slug, author_name,
            status, updated_at
       FROM articles WHERE slug = ? LIMIT 1`,
    [slug]
  );
  if (!row) return null;

  const faqRows = await query<RowDataPacket & { question: string; answer: string }>(
    `SELECT f.question, f.answer FROM article_faqs f
       JOIN articles a ON a.id = f.article_id
      WHERE a.slug = ? ORDER BY f.sort_order`,
    [slug]
  );

  return {
    slug: row.slug,
    title: row.title,
    seoTitle: row.seo_title,
    metaDescription: row.meta_description,
    primaryKeyword: row.primary_keyword,
    excerpt: row.excerpt,
    contentMd: row.content_md,
    category: row.category,
    readMinutes: row.read_minutes,
    relatedToolCode: row.related_tool_code,
    relatedArticleSlug: row.related_article_slug,
    authorName: row.author_name,
    status: row.status,
    updatedAt: row.updated_at.toISOString(),
    faqs: faqRows,
  };
}

export interface ArticlePatch {
  title?: string;
  seoTitle?: string;
  metaDescription?: string;
  primaryKeyword?: string;
  excerpt?: string;
  contentMd?: string;
  category?: string;
  readMinutes?: number;
  relatedToolCode?: string | null;
  relatedArticleSlug?: string | null;
  status?: 'draft' | 'published';
}

const FIELD_MAP: Record<keyof ArticlePatch, string> = {
  title: 'title',
  seoTitle: 'seo_title',
  metaDescription: 'meta_description',
  primaryKeyword: 'primary_keyword',
  excerpt: 'excerpt',
  contentMd: 'content_md',
  category: 'category',
  readMinutes: 'read_minutes',
  relatedToolCode: 'related_tool_code',
  relatedArticleSlug: 'related_article_slug',
  status: 'status',
};

/** Edit an article. Publishing stamps published_at the first time only. */
export async function updateArticle(
  actorId: number,
  slug: string,
  patch: ArticlePatch
): Promise<void> {
  await withTransaction(async (tx) => {
    const row = await tx.queryOne<
      RowDataPacket & { id: number; status: string; published_at: Date | null }
    >(`SELECT id, status, published_at FROM articles WHERE slug = ? LIMIT 1 FOR UPDATE`, [slug]);
    if (!row) throw new ArticleAdminError('Unknown article.', 404);

    const sets: string[] = [];
    const params: (string | number | null)[] = [];
    for (const key of Object.keys(patch) as (keyof ArticlePatch)[]) {
      const value = patch[key];
      if (value === undefined) continue;
      sets.push(`${FIELD_MAP[key]} = ?`);
      params.push(value as string | number | null);
    }
    if (patch.status === 'published' && row.status !== 'published' && !row.published_at) {
      sets.push('published_at = NOW()');
    }
    if (sets.length === 0) return;

    await tx.execute(`UPDATE articles SET ${sets.join(', ')} WHERE slug = ?`, [...params, slug]);
    await writeAudit(
      {
        actorId,
        action: 'article_edit',
        entityType: 'article',
        entityId: slug,
        before: { status: row.status },
        after: patch,
      },
      tx
    );
  });
}

/** Replace an article's FAQ set (delete + reinsert — the set is small and edited as a whole). */
export async function setArticleFaqs(
  actorId: number,
  slug: string,
  faqs: { question: string; answer: string }[]
): Promise<void> {
  await withTransaction(async (tx) => {
    const row = await tx.queryOne<RowDataPacket & { id: number }>(
      `SELECT id FROM articles WHERE slug = ? LIMIT 1 FOR UPDATE`,
      [slug]
    );
    if (!row) throw new ArticleAdminError('Unknown article.', 404);

    await tx.execute(`DELETE FROM article_faqs WHERE article_id = ?`, [row.id]);
    let order = 0;
    for (const faq of faqs) {
      await tx.execute(
        `INSERT INTO article_faqs (article_id, question, answer, sort_order) VALUES (?, ?, ?, ?)`,
        [row.id, faq.question, faq.answer, order++]
      );
    }
    await writeAudit(
      {
        actorId,
        action: 'article_faqs_edit',
        entityType: 'article',
        entityId: slug,
        before: null,
        after: { count: faqs.length },
      },
      tx
    );
  });
}
