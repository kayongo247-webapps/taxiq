import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowRightIcon, ClockIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import AppLayout from '@/components/AppLayout';
import { getPublishedArticleBySlug } from '@/lib/data/articles';
import ArticleBody from '@/components/seo/ArticleBody';
import {
  JsonLd,
  articleJsonLd,
  faqPageJsonLd,
  breadcrumbJsonLd,
  SITE_ORIGIN,
} from '@/components/seo/JsonLd';

export const dynamic = 'force-static';
export const revalidate = 3600;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  // Same managed-hosting caveat as ArticlesSection/ArticlesIndexPage — a
  // build-time DB outage falls through to the same "not found" metadata
  // rather than failing the build; the page renders correctly once the
  // database is reachable again (this route is ISR, not build-time SSG).
  const article = await getPublishedArticleBySlug(slug).catch(() => null);
  if (!article) return { title: 'Article not found | TaxIQ Africa' };

  const url = `${SITE_ORIGIN}/articles/${article.slug}`;
  return {
    title: article.seoTitle,
    description: article.metaDescription,
    alternates: { canonical: url },
    authors: [{ name: article.authorName }],
    openGraph: {
      title: article.seoTitle,
      description: article.metaDescription,
      url,
      type: 'article',
      publishedTime: article.publishedAt ?? undefined,
      modifiedTime: article.updatedAt,
    },
    twitter: {
      card: 'summary',
      title: article.seoTitle,
      description: article.metaDescription,
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug).catch(() => null);
  if (!article) notFound();

  return (
    <AppLayout>
      <JsonLd
        data={articleJsonLd({
          slug: article.slug,
          title: article.title,
          metaDescription: article.metaDescription,
          authorName: article.authorName,
          publishedAt: article.publishedAt,
          updatedAt: article.updatedAt,
        })}
      />
      {article.faqs.length > 0 && <JsonLd data={faqPageJsonLd(article.faqs)} />}
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Articles', path: '/articles' },
          { name: article.title, path: `/articles/${article.slug}` },
        ])}
      />

      <article className="max-w-screen-md mx-auto px-4 lg:px-8 py-10">
        <div className="mb-6">
          <span className="text-xs font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-full">
            {article.category}
          </span>
          <h1 className="font-display font-bold text-3xl md:text-4xl text-foreground mt-3 leading-tight">
            {article.title}
          </h1>
          <div className="flex items-center gap-3 mt-3 text-sm text-muted-foreground">
            <span>{article.authorName}</span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <ClockIcon className="w-3.5 h-3.5" />
              {article.readMinutes} min read
            </span>
          </div>
        </div>

        <ArticleBody contentMd={article.contentMd} />

        {article.faqs.length > 0 && (
          <div className="mt-10 flex flex-col gap-3">
            <h2 className="font-display font-bold text-xl text-foreground">
              Frequently asked questions
            </h2>
            {article.faqs.map((faq) => (
              <details
                key={faq.question}
                className="group bg-card border border-border rounded-xl p-4"
              >
                <summary className="flex items-center justify-between gap-3 font-semibold text-sm text-foreground cursor-pointer list-none">
                  {faq.question}
                  <ChevronDownIcon className="w-4 h-4 text-muted-foreground group-open:rotate-180 transition-transform shrink-0" />
                </summary>
                <p className="text-sm text-muted-foreground leading-relaxed mt-3">{faq.answer}</p>
              </details>
            ))}
          </div>
        )}

        {article.relatedToolCode && article.relatedToolHref && (
          <Link
            href={article.relatedToolHref}
            className="mt-10 flex items-center justify-between gap-4 bg-primary/5 border border-primary/20 rounded-2xl p-6 hover:border-primary/40 transition-colors"
          >
            <div>
              <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">
                Try it yourself
              </p>
              <p className="font-display font-semibold text-lg text-foreground">
                {article.relatedToolName}
              </p>
            </div>
            <ArrowRightIcon className="w-5 h-5 text-primary shrink-0" />
          </Link>
        )}

        {article.relatedArticleSlug && article.relatedArticleTitle && (
          <div className="mt-4 pt-6 border-t border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Related reading
            </p>
            <Link
              href={`/articles/${article.relatedArticleSlug}`}
              className="text-primary font-medium hover:underline"
            >
              {article.relatedArticleTitle} →
            </Link>
          </div>
        )}
      </article>
    </AppLayout>
  );
}
