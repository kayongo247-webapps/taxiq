import React from 'react';
import Link from 'next/link';
import { ArrowRightIcon, ClockIcon, TagIcon } from '@heroicons/react/24/outline';
import { listPublishedArticles, type ArticleSummary } from '@/lib/data/articles';

/**
 * Server component (Phase 10) — real articles from the `articles` table,
 * fetched at request time. Previously six hardcoded mock cards; the hover
 * lift is now a CSS `group-hover` state instead of client-side `useState`,
 * since that was the only thing forcing this to be a client component.
 */

function ArticleCard({ article, featured }: { article: ArticleSummary; featured?: boolean }) {
  if (featured) {
    return (
      <Link
        href={`/articles/${article.slug}`}
        className="group col-span-1 sm:col-span-2 lg:col-span-2 row-span-1 block"
      >
        <article className="relative h-full min-h-[220px] rounded-2xl border border-border bg-card overflow-hidden p-7 flex flex-col justify-between transition-all duration-300 hover:border-primary/30">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-3 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border text-primary bg-primary/10 border-primary/20">
                  <TagIcon className="w-3 h-3" />
                  {article.category}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <ClockIcon className="w-3 h-3" />
                  {article.readMinutes} min read
                </span>
              </div>
              <h3 className="text-foreground font-bold text-xl leading-snug group-hover:text-primary transition-colors duration-200">
                {article.title}
              </h3>
            </div>
            <div className="shrink-0 w-9 h-9 rounded-full border border-border bg-foreground/5 flex items-center justify-center transition-all duration-300 group-hover:border-primary/40 group-hover:bg-primary/10 group-hover:translate-x-1 group-hover:-translate-y-1">
              <ArrowRightIcon className="w-4 h-4 text-primary -rotate-45" />
            </div>
          </div>

          <p className="text-muted-foreground text-sm leading-relaxed mt-4 line-clamp-2">
            {article.excerpt}
          </p>

          <div className="mt-5 pt-4 border-t border-border flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">{article.authorName}</span>
            <span className="text-xs text-primary font-semibold group-hover:underline underline-offset-2">
              Read article →
            </span>
          </div>
        </article>
      </Link>
    );
  }

  return (
    <Link href={`/articles/${article.slug}`} className="group block">
      <article className="relative h-full min-h-[200px] rounded-2xl border border-border bg-card overflow-hidden p-6 flex flex-col justify-between transition-all duration-300">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border text-primary bg-primary/10 border-primary/20">
              <TagIcon className="w-3 h-3" />
              {article.category}
            </span>
            <div className="w-7 h-7 rounded-full border border-border bg-foreground/5 flex items-center justify-center transition-all duration-300 group-hover:bg-foreground/10 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              <ArrowRightIcon className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground -rotate-45 transition-colors duration-200" />
            </div>
          </div>
          <h3 className="text-foreground font-semibold text-base leading-snug group-hover:text-foreground/90 transition-colors duration-200 line-clamp-3">
            {article.title}
          </h3>
          <p className="text-muted-foreground text-sm leading-relaxed line-clamp-2">
            {article.excerpt}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <ClockIcon className="w-3 h-3" />
          {article.readMinutes} min read
        </div>
      </article>
    </Link>
  );
}

export default async function ArticlesSection() {
  // The database may be unreachable at build time on managed hosting (same
  // caveat as tool-catalog/[toolId]'s generateStaticParams) — falling back to
  // an empty list keeps the homepage build green rather than failing it;
  // the section then renders on the next successful request instead.
  const articles = await listPublishedArticles(6).catch((err) => {
    console.warn('[ArticlesSection] could not reach the database:', err);
    return [];
  });
  if (articles.length === 0) return null;

  return (
    <section className="bg-background py-16 px-6 lg:px-10 xl:px-16 border-t border-border">
      <div className="max-w-screen-2xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-2">
              From the TaxIQ Library
            </p>
            <h2 className="text-foreground font-bold text-2xl md:text-3xl leading-tight">
              Guides, strategies & <span className="text-muted-foreground">tax intelligence</span>
            </h2>
          </div>
          <Link
            href="/articles"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors duration-200 shrink-0"
          >
            View all resources
            <ArrowRightIcon className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 auto-rows-fr">
          {articles.map((article, i) => (
            <ArticleCard key={article.slug} article={article} featured={i === 0} />
          ))}
        </div>
      </div>
    </section>
  );
}
