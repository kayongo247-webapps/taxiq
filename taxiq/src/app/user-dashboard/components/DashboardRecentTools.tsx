import React from 'react';
import Link from 'next/link';
import { ArrowRightIcon } from '@heroicons/react/24/solid';
import {
  CalculatorIcon,
  QuestionMarkCircleIcon,
  MapIcon,
  GlobeAltIcon,
  BookOpenIcon,
  CalendarDaysIcon,
  AcademicCapIcon,
  BuildingOffice2Icon,
  DocumentTextIcon,
  WrenchScrewdriverIcon,
} from '@heroicons/react/24/outline';
import type { RecentToolItem } from '@/lib/data/dashboard';
import { EmptyState } from '@/components/states/DataStates';

/** Category icon (Phase 9c — Heroicons, keyed off tools.category). */
const CATEGORY_ICONS: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  Calculate: CalculatorIcon,
  'Exam Prep': QuestionMarkCircleIcon,
  'Getting Started': MapIcon,
  Analyze: GlobeAltIcon,
  Learn: BookOpenIcon,
  'Plan & Calendar': CalendarDaysIcon,
  'CPD & License': AcademicCapIcon,
  'Firm Compliance': BuildingOffice2Icon,
  Reference: DocumentTextIcon,
};

export default function DashboardRecentTools({ tools }: { tools: RecentToolItem[] }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-base text-foreground">Recently Used</h3>
        <Link
          href="/tool-catalog"
          className="text-xs text-primary font-semibold hover:text-accent transition-colors"
        >
          All tools →
        </Link>
      </div>

      {tools.length === 0 ? (
        <EmptyState
          title="You have not opened a tool yet"
          body="The tools you use will show up here so you can get back to them in one tap."
          action={{ label: 'Browse the catalog', href: '/tool-catalog' }}
        />
      ) : (
        <div className="flex flex-col gap-2">
          {tools.map((tool) => {
            const CategoryIcon = CATEGORY_ICONS[tool.category] ?? WrenchScrewdriverIcon;
            return (
              <Link
                key={tool.toolCode}
                href={tool.href ?? `/tool-catalog/${tool.toolCode}`}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/40 transition-colors group"
              >
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <CategoryIcon className="w-4 h-4 text-primary" aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{tool.toolName}</p>
                  <p className="text-xs text-muted-foreground">
                    {tool.category}
                    {tool.useCount > 1 && ` · used ${tool.useCount} times`}
                  </p>
                </div>
                <ArrowRightIcon className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
