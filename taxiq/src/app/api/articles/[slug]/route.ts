import { NextResponse } from 'next/server';
import { getPublishedArticleBySlug } from '@/lib/data/articles';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/articles/:slug — public, unauthenticated, published-only. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,160}$/.test(slug)) {
    return NextResponse.json({ error: 'Invalid slug' }, { status: 400 });
  }

  const article = await getPublishedArticleBySlug(slug);
  if (!article) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json(
    { article },
    {
      status: 200,
      headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' },
    }
  );
}
