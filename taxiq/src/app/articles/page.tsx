import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRightIcon, ClockIcon } from '@heroicons/react/24/outline';
import AppLayout from '@/components/AppLayout';
import { listPublishedArticles } from '@/lib/data/articles';
import { JsonLd, breadcrumbJsonLd, SITE_ORIGIN } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'Guides & Articles | TaxIQ Africa',
  description:
    'Rwandan accounting-career and tax guides — ICPAR requirements, PAYE, CIT, and filing deadlines, written for practitioners and candidates.',
  alternates: { canonical: `${SITE_ORIGIN}/articles` },
  openGraph: {
    title: 'Guides & Articles | TaxIQ Africa',
    description:
      'Rwandan accounting-career and tax guides, written for practitioners and candidates.',
    url: `${SITE_ORIGIN}/articles`,
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Guides & Articles | TaxIQ Africa',
    description:
      'Rwandan accounting-career and tax guides, written for practitioners and candidates.',
  },
};

export default async function ArticlesIndexPage() {
  // Same managed-hosting caveat as ArticlesSection and tool-catalog/[toolId]:
  // the database may be unreachable at build time, and an empty list here
  // keeps the build green rather than failing it.
  const articles = await listPublishedArticles().catch((err) => {
    console.warn('[ArticlesIndexPage] could not reach the database:', err);
    return [];
  });

  return (
    <AppLayout>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Articles', path: '/articles' },
        ])}
      />
      <div className="max-w-screen-2xl mx-auto px-4 lg:px-8 xl:px-10 2xl:px-16 py-10">
        <div className="mb-8">
          <h1 className="font-display font-bold text-3xl md:text-4xl text-foreground">
            Guides &amp; Articles
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Rwandan accounting-career and tax guides — written by a practitioner, checked against
            the RW-2026.1 rate set.
          </p>
        </div>

        {articles.length === 0 ? (
          <p className="text-muted-foreground text-sm">No articles published yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {articles.map((a) => (
              <Link
                key={a.slug}
                href={`/articles/${a.slug}`}
                className="group bg-card border border-border rounded-2xl p-6 flex flex-col gap-3 hover:border-primary/30 transition-colors"
              >
                <span className="text-xs font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-full w-fit">
                  {a.category}
                </span>
                <h2 className="font-display font-semibold text-lg text-foreground leading-snug group-hover:text-primary transition-colors">
                  {a.title}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                  {a.excerpt}
                </p>
                <div className="mt-auto flex items-center justify-between pt-3 border-t border-border">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <ClockIcon className="w-3.5 h-3.5" />
                    {a.readMinutes} min read
                  </span>
                  <ArrowRightIcon className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
