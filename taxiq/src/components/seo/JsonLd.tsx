import React from 'react';

/**
 * Site origin for absolute URLs in structured data (canonical, publisher
 * logo, mainEntityOfPage). Same variable the rest of the app already uses
 * server-side (see lib/auth/csrf.ts, the password-reset/firm-invite routes)
 * — no new env var introduced for Phase 10.
 */
export const SITE_ORIGIN = process.env.APP_ORIGIN ?? 'https://app.taxiq.africa';

/**
 * Renders a single JSON-LD <script> block. `</script>` inside a stringified
 * value would otherwise close the tag early and dump the remainder as raw
 * HTML — replacing the slash's unicode escape neutralises that without
 * altering the JSON the crawler parses.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}

export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'TaxIQ Africa',
    url: SITE_ORIGIN,
    logo: `${SITE_ORIGIN}/assets/images/app_logo.png`,
    description:
      'Tax calculators, CPA/CAT exam prep, CPD tracking, and firm compliance tools for East African accountants.',
    areaServed: ['Rwanda', 'Kenya', 'Uganda', 'Tanzania'],
  };
}

export interface ArticleJsonLdInput {
  slug: string;
  title: string;
  metaDescription: string;
  authorName: string;
  publishedAt: string | null;
  updatedAt: string;
}

export function articleJsonLd(a: ArticleJsonLdInput) {
  const url = `${SITE_ORIGIN}/articles/${a.slug}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.metaDescription,
    author: { '@type': 'Organization', name: a.authorName },
    publisher: {
      '@type': 'Organization',
      name: 'TaxIQ Africa',
      logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/assets/images/app_logo.png` },
    },
    datePublished: a.publishedAt ?? a.updatedAt,
    dateModified: a.updatedAt,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    image: `${SITE_ORIGIN}/assets/images/app_logo.png`,
  };
}

export function faqPageJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${SITE_ORIGIN}${item.path}`,
    })),
  };
}
