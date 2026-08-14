import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { toErrorResponse, jsonError, NO_STORE } from '@/lib/api/handler';
import { requireSuperAdmin, requireElevatedSuperAdmin } from '@/lib/auth/superAdmin';
import { getArticleForAdmin, updateArticle, setArticleFaqs } from '@/lib/admin/articles';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z
  .object({
    title: z.string().min(1).max(200).optional(),
    seoTitle: z.string().min(1).max(70).optional(),
    metaDescription: z.string().min(1).max(170).optional(),
    primaryKeyword: z.string().min(1).max(120).optional(),
    excerpt: z.string().min(1).max(280).optional(),
    contentMd: z.string().min(1).optional(),
    category: z.string().min(1).max(60).optional(),
    readMinutes: z.number().int().positive().optional(),
    relatedToolCode: z.string().max(64).nullable().optional(),
    relatedArticleSlug: z.string().max(160).nullable().optional(),
    status: z.enum(['draft', 'published']).optional(),
    faqs: z.array(z.object({ question: z.string().min(1), answer: z.string().min(1) })).optional(),
  })
  .strict();

/** GET /api/admin/articles/:slug — full row, draft or published, for the edit form. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    await requireSuperAdmin();
    const { slug } = await params;
    const article = await getArticleForAdmin(slug);
    if (!article) return jsonError(404, 'Unknown article.');
    return NextResponse.json({ article }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PATCH /api/admin/articles/:slug — edit content, or flip status.
 *
 * Publishing (status → 'published') requires step-up re-auth, same as
 * questions/:id/publish — it is the moment content becomes publicly visible
 * and indexable. Draft-content edits do not.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    assertSameOrigin(request);
    const { slug } = await params;

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return jsonError(400, 'Expected a JSON body');
    }
    const input = Body.parse(raw);
    if (Object.keys(input).length === 0) return jsonError(400, 'Nothing to change');

    const admin =
      input.status === 'published' ? await requireElevatedSuperAdmin() : await requireSuperAdmin();

    const { faqs, ...patch } = input;
    if (Object.keys(patch).length > 0) {
      await updateArticle(admin.id, slug, patch);
    }
    if (faqs) {
      await setArticleFaqs(admin.id, slug, faqs);
    }

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return toErrorResponse(err);
  }
}
