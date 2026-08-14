import React from 'react';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import HeroSection from '@/app/components/HeroSection';
import SavedToolsWidget from '@/app/components/SavedToolsWidget';
import RecentToolsWidget from '@/app/components/RecentToolsWidget';
import TrendingToolsWidget from '@/app/components/TrendingToolsWidget';
import FeaturedToolsSection from '@/app/components/FeaturedToolsSection';
import ArticlesSection from '@/app/components/ArticlesSection';
import FaqsSection from '@/app/components/FaqsSection';
import { FAQS } from '@/data/faqs';
import { JsonLd, organizationJsonLd, faqPageJsonLd, SITE_ORIGIN } from '@/components/seo/JsonLd';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  alternates: { canonical: SITE_ORIGIN },
};
import {
  CheckCircleIcon,
  SparklesIcon,
  CheckBadgeIcon,
  ChartBarIcon,
  PencilSquareIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import { ArrowRightIcon as ArrowRightSolid } from '@heroicons/react/24/solid';

// ─── Gap Analysis Items ───────────────────────────────────────────────────────
const GAP_ITEMS = [
  {
    gap: 'ICPAR has no eligibility checker',
    description:
      'No official tool to check if you qualify before applying. Students waste time on incomplete applications.',
    tools: ['Pathway Planner', 'Fees Estimator', 'Application Pack Builder'],
    Icon: CheckBadgeIcon,
  },
  {
    gap: 'No CPD tracking or event discovery',
    description:
      'Members manually track CPD hours in spreadsheets. No central calendar for CPD events.',
    tools: ['CPD Vault', 'CPD Event Calendar', 'License Readiness'],
    Icon: ChartBarIcon,
  },
  {
    gap: 'No exam prep or mock exam platform',
    description: 'No official practice question bank, mock exams, or CBE simulator for candidates.',
    tools: ['Quiz Zone (785 Qs)', 'Mock Exams', 'Syllabus Coverage', 'Pass-rate Benchmark'],
    Icon: PencilSquareIcon,
  },
  {
    gap: 'No firm compliance tools',
    description:
      'Firms manage AML, ISQM, and engagement acceptance manually with no structured workflow.',
    tools: ['AML Center', 'ISQM Checker', 'Independence Checker', 'Engagement Acceptance'],
    Icon: ShieldCheckIcon,
  },
];

// ─── Pricing Tiers ────────────────────────────────────────────────────────────
const PRICING = [
  {
    name: 'Free',
    price: 'RWF 0',
    description: 'Calculators, quizzes, and references',
    features: [
      'Tax Calculator (7 types)',
      'Quiz Zone (limited)',
      'Reference Library',
      'Country Compare',
    ],
    cta: 'Start free',
    ctaHref: '/tool-catalog',
    highlight: false,
    badge: null,
  },
  {
    name: 'Pay-per-pack',
    price: 'RWF 1k–4k',
    description: 'Per pack, one-time. Keep forever.',
    features: [
      'Pathway Planner result',
      'Fees Estimator result',
      'Tax Filing Pack',
      'Trial Balance Health Check',
    ],
    cta: 'Browse packs',
    ctaHref: '/tool-catalog',
    highlight: true,
    badge: 'Most flexible',
  },
  {
    name: 'Premium',
    price: 'Custom',
    description: 'Full access, teams, and firm tools',
    features: ['Full 785-question bank', 'Mock Exams & CBE Simulator', 'CPD Vault', 'All 47 tools'],
    cta: 'See plans',
    ctaHref: '/upgrade',
    highlight: false,
    badge: null,
  },
];

// ─── Main Landing Page ────────────────────────────────────────────────────────
export default function HomePage() {
  return (
    <AppLayout>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS.map((f) => ({ question: f.question, answer: f.answer })))} />
      {/* Hero */}
      <HeroSection />
      {/* Saved Tools Widget */}
      <SavedToolsWidget />
      {/* Recently Accessed Tools */}
      <RecentToolsWidget />
      {/* Trending Tools Widget */}
      <TrendingToolsWidget />
      {/* Featured Tools */}
      <FeaturedToolsSection />
      {/* Articles — bento grid */}
      <ArticlesSection />
      {/* FAQs */}
      <FaqsSection />
      {/* ── PRICING STRIP ────────────────────────────────────────────────── */}
      <section className="border-t border-border bg-background py-16">
        <div className="max-w-screen-2xl mx-auto px-6 lg:px-10 xl:px-16">
          <div className="text-center mb-10">
            <h2 className="font-display font-bold text-3xl md:text-4xl text-foreground mb-3">
              Run the tool free. Pay only for what you keep.
            </h2>
            <p className="text-muted-foreground text-base max-w-xl mx-auto">
              Every tool is free to use. If you want the downloadable pack — checklist, report, or
              export — it&apos;s a small fee via MTN MoMo or Airtel Money.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl mx-auto">
            {PRICING?.map((tier, i) => (
              <div
                key={i}
                className={`relative rounded-2xl p-6 flex flex-col gap-4 border transition-all duration-200 ${
                  tier?.highlight
                    ? 'bg-primary/8 border-primary/40 shadow-lg shadow-primary/5'
                    : 'bg-card border-border'
                }`}
              >
                {tier?.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[10px] font-bold px-3 py-1 rounded-full whitespace-nowrap">
                    {tier?.badge}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <SparklesIcon
                      className={`w-4 h-4 ${tier?.highlight ? 'text-primary' : 'text-muted-foreground'}`}
                    />
                    <span
                      className={`text-xs font-bold uppercase tracking-wider ${tier?.highlight ? 'text-primary' : 'text-muted-foreground'}`}
                    >
                      {tier?.name}
                    </span>
                  </div>
                  <p className="text-3xl font-extrabold text-foreground font-display">
                    {tier?.price}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">{tier?.description}</p>
                </div>
                <ul className="flex flex-col gap-2 flex-1">
                  {tier?.features?.map((f, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <CheckCircleIcon
                        className={`w-4 h-4 shrink-0 mt-0.5 ${tier?.highlight ? 'text-primary' : 'text-muted-foreground'}`}
                      />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={tier?.ctaHref}
                  className={`mt-2 flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${
                    tier?.highlight
                      ? 'bg-primary text-primary-foreground hover:bg-accent'
                      : 'bg-foreground/8 text-foreground hover:bg-foreground/12 border border-border'
                  }`}
                >
                  {tier?.cta} <ArrowRightSolid className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* ── GAP ANALYSIS ─────────────────────────────────────────────────── */}
      <section className="border-t border-border py-16 bg-background">
        <div className="max-w-screen-2xl mx-auto px-6 lg:px-10 xl:px-16">
          <div className="mb-10">
            <h2 className="font-display font-bold text-3xl md:text-4xl text-foreground mb-3">
              Built on gaps from ICPAR — and beyond
            </h2>
            <p className="text-muted-foreground text-base max-w-2xl">
              TaxIQ was designed to identify and fill real-world gaps that ICPAR members and firms
              said were not built.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {GAP_ITEMS?.map((item, i) => (
              <div
                key={i}
                className="bg-card border border-border rounded-2xl p-6 flex flex-col gap-4 hover:border-border transition-colors"
              >
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    {item?.Icon && (
                      <item.Icon className="w-5 h-5 text-primary" aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <h3 className="font-display font-bold text-base text-foreground mb-1">
                      {item?.gap}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {item?.description}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                  {item?.tools?.map((t, j) => (
                    <span
                      key={j}
                      className="text-[11px] font-semibold text-primary bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-full"
                    >
                      → {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AppLayout>
  );
}
