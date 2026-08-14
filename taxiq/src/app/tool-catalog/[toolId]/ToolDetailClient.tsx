'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import GateBadge from '@/components/GateBadge';
import GateLock from '@/components/GateLock';
import PackPurchase from '@/components/payments/PackPurchase';
import { Tool } from '@/components/ToolCard';
import { ToolDetail } from '@/data/toolDetailData';
import {
  ArrowLeftIcon,
  ClockIcon,
  CheckBadgeIcon,
  StarIcon,
  BookOpenIcon,
  LightBulbIcon,
  LinkIcon,
  BeakerIcon,
  ChatBubbleLeftRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ArrowRightIcon,
  LockClosedIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { ALL_TOOLS } from '@/data/tools';
import { useAccessControl } from '@/lib/useAccessControl';
import ToolIcon from '@/components/ui/ToolIcon';
import type { ArticleSummary } from '@/lib/data/articles';
import { DocumentTextIcon } from '@heroicons/react/24/outline';

interface Props {
  tool: Tool;
  detail: ToolDetail | null;
  articles?: ArticleSummary[];
}

const TABS = [
  { id: 'overview', label: 'Overview', icon: BookOpenIcon },
  { id: 'use-cases', label: 'Use Cases', icon: LightBulbIcon },
  { id: 'prerequisites', label: 'Prerequisites', icon: LinkIcon },
  { id: 'scenarios', label: 'Scenarios', icon: BeakerIcon },
  { id: 'reviews', label: 'Reviews', icon: ChatBubbleLeftRightIcon },
];

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) =>
        i <= rating ? (
          <StarSolid key={i} className="w-4 h-4 text-primary" />
        ) : (
          <StarIcon key={i} className="w-4 h-4 text-muted-foreground/40" />
        )
      )}
    </div>
  );
}

function ScenarioCard({
  scenario,
  index,
}: {
  scenario: ToolDetail['scenarios'][0];
  index: number;
}) {
  const [open, setOpen] = useState(index === 0);
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-muted/40 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
            {index + 1}
          </span>
          <span className="font-semibold text-foreground text-sm">{scenario.title}</span>
        </div>
        {open ? (
          <ChevronUpIcon className="w-4 h-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDownIcon className="w-4 h-4 text-muted-foreground shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-4 pb-4 flex flex-col gap-4 border-t border-border pt-4">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
              Context
            </p>
            <p className="text-sm text-foreground/80 leading-relaxed">{scenario.context}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Steps
            </p>
            <ol className="flex flex-col gap-2">
              {scenario.steps.map((step, si) => (
                <li key={si} className="flex items-start gap-2.5 text-sm text-foreground/80">
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {si + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
          <div className="bg-success/10 border border-success/20 rounded-lg p-3">
            <p className="text-xs font-semibold text-success uppercase tracking-wide mb-1">
              Outcome
            </p>
            <p className="text-sm text-foreground/80 leading-relaxed">{scenario.outcome}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ToolDetailClient({ tool, detail, articles }: Props) {
  const [activeTab, setActiveTab] = useState('overview');
  const { isLocked } = useAccessControl();
  const locked = isLocked(tool.gate);

  const prereqTools = (detail?.prerequisites ?? [])
    .map((id) => ALL_TOOLS.find((t) => t.id === id))
    .filter(Boolean) as Tool[];

  const avgRating = detail?.reviews.length
    ? Math.round((detail.reviews.reduce((s, r) => s + r.rating, 0) / detail.reviews.length) * 10) /
      10
    : null;

  const toolHref = tool.gate === 'coming-soon' ? '#' : (tool.href ?? '/tool-interface-screen');

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-4 py-8 flex flex-col gap-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link
            href="/tool-catalog"
            className="flex items-center gap-1.5 hover:text-primary transition-colors font-medium"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Tool Catalog
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium truncate">{tool.name}</span>
        </div>

        {/* Hero */}
        <div className="bg-card border border-border rounded-2xl p-6 md:p-8 flex flex-col md:flex-row gap-6">
          <div className="flex flex-col gap-5 flex-1">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-3xl shrink-0">
                <ToolIcon name={tool.icon} className="w-7 h-7 text-primary" />
              </div>
              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {tool.isNew && (
                    <span className="bg-secondary text-secondary-foreground text-xs font-bold px-2 py-0.5 rounded-full">
                      NEW
                    </span>
                  )}
                  <span className="text-xs font-medium text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                    {tool.category}
                  </span>
                </div>
                <h1 className="font-display font-bold text-2xl md:text-3xl text-foreground leading-tight">
                  {tool.name}
                </h1>
                <p className="text-muted-foreground text-sm leading-relaxed">{tool.description}</p>
              </div>
            </div>

            {/* Meta row */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <ClockIcon className="w-4 h-4" />
                {tool.timeEstimate}
              </span>
              <span className="flex items-center gap-1.5">
                <CheckBadgeIcon className="w-4 h-4 text-success" />
                Verified {tool.lastVerified}
              </span>
              {avgRating && (
                <span className="flex items-center gap-1.5">
                  <StarSolid className="w-4 h-4 text-primary" />
                  <span className="font-semibold text-foreground">{avgRating}</span>
                  <span className="text-muted-foreground">({detail!.reviews.length} reviews)</span>
                </span>
              )}
              <GateBadge type={tool.gate} packPrice={tool.packPrice} />
            </div>

            {/* Persona tags */}
            <div className="flex items-center gap-2 flex-wrap">
              {tool.persona.map((p) => (
                <span
                  key={p}
                  className="text-xs font-medium px-2.5 py-1 rounded-full border border-border text-muted-foreground"
                >
                  {p}
                </span>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="flex flex-col gap-3 md:items-end md:justify-start shrink-0">
            {tool.gate === 'coming-soon' ? (
              <span className="btn-secondary text-sm px-6 py-2.5 opacity-60 cursor-not-allowed rounded-xl font-semibold">
                Coming Soon
              </span>
            ) : locked ? (
              <Link
                href="/upgrade"
                className="flex items-center gap-2 bg-amber-500 text-foreground px-6 py-2.5 rounded-xl font-semibold text-sm hover:bg-amber-400 transition-colors"
              >
                <LockClosedIcon className="w-4 h-4" />
                Upgrade for Access
              </Link>
            ) : (
              <Link
                href={toolHref}
                className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-2.5 rounded-xl font-semibold text-sm hover:bg-accent transition-colors"
              >
                Open Tool
                <ArrowRightIcon className="w-4 h-4" />
              </Link>
            )}
            <Link
              href="/tool-catalog"
              className="text-sm text-muted-foreground hover:text-primary transition-colors text-center"
            >
              ← Back to catalog
            </Link>
          </div>
        </div>

        {/* Upgrade prompt banner for locked tools */}
        {locked && tool.gate !== 'coming-soon' && (
          <GateLock gate={tool.gate} toolName={tool.name} variant="inline" />
        )}

        {/*
          Pack purchase (Phase 7).
          Placed AFTER the tool's own description, features and tabs above it —
          never over them, and with no blur or overlay anywhere. The free
          on-screen content stays fully readable whether or not the user buys.
          The pack is an additive PDF, so this is an offer, not a paywall.
        */}
        {tool.gate === 'pack' && typeof tool.packPrice === 'number' && (
          <PackPurchase
            // Tool.id IS the tools-table `code` — see page.tsx's mapping.
            toolCode={tool.id}
            toolName={tool.name}
            priceRwf={tool.packPrice}
          />
        )}

        {/* Key Features strip */}
        {detail?.keyFeatures && detail.keyFeatures.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {detail.keyFeatures.map((f, i) => (
              <span
                key={i}
                className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-primary/8 text-primary border border-primary/20"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                {f}
              </span>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 bg-muted rounded-xl p-1 overflow-x-auto scrollbar-hide">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-150 ${
                  activeTab === tab.id
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div className="min-h-[300px]">
          {/* Overview */}
          {activeTab === 'overview' && (
            <div className="flex flex-col gap-6">
              {detail ? (
                <>
                  <div className="bg-card border border-border rounded-xl p-6">
                    <h2 className="font-display font-bold text-lg text-foreground mb-3">
                      About this Tool
                    </h2>
                    <p className="text-foreground/80 leading-relaxed">{detail.overview}</p>
                  </div>
                  <div className="bg-card border border-border rounded-xl p-6">
                    <h2 className="font-display font-bold text-lg text-foreground mb-4">
                      Documentation
                    </h2>
                    <ul className="flex flex-col gap-3">
                      {detail.documentation.map((doc, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 text-sm text-foreground/80 leading-relaxed"
                        >
                          <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          {doc}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {detail.legalBasis && (
                    <div className="bg-muted/50 border border-border rounded-xl p-4 flex items-start gap-3">
                      <CheckBadgeIcon className="w-5 h-5 text-success shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                          Legal Basis & Sources
                        </p>
                        <p className="text-sm text-foreground/80">{detail.legalBasis}</p>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="bg-card border border-border rounded-xl p-6">
                  <p className="text-muted-foreground">{tool.description}</p>
                </div>
              )}
            </div>
          )}

          {/* Use Cases */}
          {activeTab === 'use-cases' && (
            <div className="flex flex-col gap-4">
              {detail?.useCases && detail.useCases.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {detail.useCases.map((uc, i) => (
                    <div
                      key={i}
                      className="bg-card border border-border rounded-xl p-5 flex flex-col gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <LightBulbIcon className="w-5 h-5 text-primary shrink-0" />
                        <h3 className="font-semibold text-foreground text-sm">{uc.title}</h3>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {uc.description}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-card border border-border rounded-xl p-6 text-center text-muted-foreground text-sm">
                  Use case documentation coming soon.
                </div>
              )}
            </div>
          )}

          {/* Prerequisites */}
          {activeTab === 'prerequisites' && (
            <div className="flex flex-col gap-4">
              {prereqTools.length > 0 ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Complete or familiarise yourself with these tools before using{' '}
                    <strong className="text-foreground">{tool.name}</strong>:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {prereqTools.map((prereq) => (
                      <Link
                        key={prereq.id}
                        href={`/tool-catalog/${prereq.id}`}
                        className="bg-card border border-border rounded-xl p-5 flex items-start gap-4 hover:border-primary/40 hover:shadow-sm transition-all group"
                      >
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-xl shrink-0">
                          <ToolIcon name={prereq.icon} className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-foreground text-sm group-hover:text-primary transition-colors">
                              {prereq.name}
                            </h3>
                            <GateBadge type={prereq.gate} packPrice={prereq.packPrice} />
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                            {prereq.description}
                          </p>
                        </div>
                        <ArrowRightIcon className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0 mt-1" />
                      </Link>
                    ))}
                  </div>
                </>
              ) : (
                <div className="bg-card border border-border rounded-xl p-8 text-center flex flex-col items-center gap-3">
                  <CheckBadgeIcon className="w-10 h-10 text-success" />
                  <h3 className="font-semibold text-foreground">No Prerequisites</h3>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    This tool has no prerequisite tools. You can start using it directly.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Scenarios */}
          {activeTab === 'scenarios' && (
            <div className="flex flex-col gap-4">
              {detail?.scenarios && detail.scenarios.length > 0 ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Real-world scenarios showing how{' '}
                    <strong className="text-foreground">{tool.name}</strong> is used in practice:
                  </p>
                  {detail.scenarios.map((scenario, i) => (
                    <ScenarioCard key={i} scenario={scenario} index={i} />
                  ))}
                </>
              ) : (
                <div className="bg-card border border-border rounded-xl p-6 text-center text-muted-foreground text-sm">
                  Scenario documentation coming soon.
                </div>
              )}
            </div>
          )}

          {/* Reviews */}
          {activeTab === 'reviews' && (
            <div className="flex flex-col gap-5">
              {detail?.reviews && detail.reviews.length > 0 ? (
                <>
                  {/* Summary */}
                  <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-6">
                    <div className="text-center">
                      <p className="font-display font-bold text-4xl text-foreground">{avgRating}</p>
                      <StarRating rating={Math.round(avgRating ?? 0)} />
                      <p className="text-xs text-muted-foreground mt-1">
                        {detail.reviews.length} reviews
                      </p>
                    </div>
                    <div className="flex-1 flex flex-col gap-1.5">
                      {[5, 4, 3, 2, 1].map((star) => {
                        const count = detail.reviews.filter((r) => r.rating === star).length;
                        const pct = Math.round((count / detail.reviews.length) * 100);
                        return (
                          <div
                            key={star}
                            className="flex items-center gap-2 text-xs text-muted-foreground"
                          >
                            <span className="w-3 text-right">{star}</span>
                            <StarSolid className="w-3 h-3 text-primary" />
                            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="w-6 text-right">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Individual reviews */}
                  <div className="flex flex-col gap-4">
                    {detail.reviews.map((review, i) => (
                      <div
                        key={i}
                        className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-foreground text-sm">{review.author}</p>
                            <p className="text-xs text-muted-foreground">{review.role}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <StarRating rating={review.rating} />
                            <span className="text-xs text-muted-foreground">{review.date}</span>
                          </div>
                        </div>
                        <p className="text-sm text-foreground/80 leading-relaxed italic">
                          &ldquo;{review.comment}&rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="bg-card border border-border rounded-xl p-6 text-center text-muted-foreground text-sm">
                  No reviews yet. Be the first to use this tool and share your experience.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Related tools from same category */}
        {(() => {
          const related = ALL_TOOLS.filter(
            (t) => t.category === tool.category && t.id !== tool.id
          ).slice(0, 3);
          if (related.length === 0) return null;
          return (
            <div className="flex flex-col gap-4 border-t border-border pt-8">
              <h2 className="font-display font-bold text-lg text-foreground">
                More in {tool.category}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {related.map((rel) => (
                  <Link
                    key={rel.id}
                    href={`/tool-catalog/${rel.id}`}
                    className="bg-card border border-border rounded-xl p-4 flex items-start gap-3 hover:border-primary/40 hover:shadow-sm transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-lg shrink-0">
                      <ToolIcon name={rel.icon} className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground text-sm group-hover:text-primary transition-colors leading-snug">
                        {rel.name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">
                        {rel.description}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Related reading — the article(s) that funnel to this tool */}
        {articles && articles.length > 0 && (
          <div className="flex flex-col gap-4 border-t border-border pt-8">
            <h2 className="font-display font-bold text-lg text-foreground">Related reading</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {articles.map((a) => (
                <Link
                  key={a.slug}
                  href={`/articles/${a.slug}`}
                  className="bg-card border border-border rounded-xl p-4 flex items-start gap-3 hover:border-primary/40 hover:shadow-sm transition-all group"
                >
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <DocumentTextIcon className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground text-sm group-hover:text-primary transition-colors leading-snug">
                      {a.title}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">
                      {a.excerpt}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
