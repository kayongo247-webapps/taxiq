import { NextResponse } from 'next/server';
import { listPublishedArticles } from '@/lib/data/articles';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/articles — public, unauthenticated (like /api/tax-rates and
 * /api/tools' catalog shape is per-user, but article listings carry no
 * per-user field, so unlike /api/tools this one is safe to cache — see
 * public/sw.js CACHEABLE_API if that list is ever revisited).
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limitParam = searchParams.get('limit');
  const limit = limitParam ? Number(limitParam) : undefined;

  const articles = await listPublishedArticles(limit);
  return NextResponse.json(
    { articles },
    {
      status: 200,
      headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' },
    }
  );
}
