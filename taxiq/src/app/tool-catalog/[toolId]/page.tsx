import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import ToolDetailClient from './ToolDetailClient';
import { TOOL_DETAILS } from '@/data/toolDetailData';
import { getTool, getAllToolCodes } from '@/lib/data/tools';
import { listArticlesForTool } from '@/lib/data/articles';
import { JsonLd, breadcrumbJsonLd, SITE_ORIGIN } from '@/components/seo/JsonLd';

interface PageProps {
  params: Promise<{ toolId: string }>;
}

/**
 * DELIBERATELY DOES NOT READ THE SESSION.
 *
 * Reading cookies would force this route dynamic and lose the 56 statically
 * generated, indexable tool pages that Phase 1 set up. Everything rendered here
 * is public — name, description, category, price, time estimate — so the page
 * stays static and the per-user LOCK state is resolved client-side by
 * ToolDetailClient. Personalisation is one client check on one card, not 56.
 */
export async function generateStaticParams() {
  try {
    const codes = await getAllToolCodes();
    return codes.map((toolId) => ({ toolId }));
  } catch (err) {
    // The database may be unreachable at build time on managed hosting. Falling
    // back to zero pre-rendered params keeps the build green; the pages then
    // render on demand instead of failing the deploy.
    console.warn('[tool-detail] generateStaticParams could not reach the database:', err);
    return [];
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { toolId } = await params;
  const tool = await getTool(toolId, 'free', null);
  if (!tool) return { title: 'Tool not found | TaxIQ Africa' };

  const url = `${SITE_ORIGIN}/tool-catalog/${toolId}`;
  const title = `${tool.name} | TaxIQ Africa`;
  const description = tool.description ?? `${tool.name} — part of the TaxIQ Africa tool suite.`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website' },
    twitter: { card: 'summary', title, description },
  };
}

export default async function ToolDetailPage({ params }: PageProps) {
  const { toolId } = await params;

  // role 'free' here is a placeholder for the static render — the client
  // recomputes lock state against the real session.
  const tool = await getTool(toolId, 'free', null);
  if (!tool) notFound();

  const detail = TOOL_DETAILS[toolId] ?? null;
  const articles = await listArticlesForTool(toolId).catch(() => []);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Tools', path: '/tool-catalog' },
          { name: tool.name, path: `/tool-catalog/${toolId}` },
        ])}
      />
      <ToolDetailClient
        tool={{
          id: tool.code,
          name: tool.name,
          description: tool.description ?? '',
          gate: tool.gate,
          packPrice: tool.priceRwf ?? undefined,
          timeEstimate: tool.timeEstimate ?? '',
          lastVerified: tool.lastVerified ?? '',
          category: tool.category,
          persona: tool.personas,
          icon: tool.iconName ?? 'WrenchScrewdriverIcon',
          isNew: tool.isNew,
          href: tool.href ?? undefined,
        }}
        detail={detail}
        articles={articles}
      />
    </>
  );
}
