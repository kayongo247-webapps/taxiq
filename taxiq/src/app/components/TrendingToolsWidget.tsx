import ToolIcon from '@/components/ui/ToolIcon';
import React from 'react';
import Link from 'next/link';
import { FireIcon, ArrowRightIcon, ArrowTrendingUpIcon } from '@heroicons/react/24/outline';
import { ALL_TOOLS } from '@/data/tools';

interface TrendingEntry {
  id: string;
  uses: number;
  weeklyGrowth: number; // percent
}

const TRENDING_DATA: TrendingEntry[] = [
  { id: 'tool-tax-calculator', uses: 4820, weeklyGrowth: 18 },
  { id: 'tool-payroll-register', uses: 3610, weeklyGrowth: 12 },
  { id: 'tool-penalty-calculator', uses: 2940, weeklyGrowth: 31 },
  { id: 'tool-paper-mapper', uses: 2750, weeklyGrowth: 9 },
  { id: 'tool-ebm-validator', uses: 2100, weeklyGrowth: 24 },
  { id: 'tool-dta-calculator', uses: 1870, weeklyGrowth: 15 },
  { id: 'tool-financial-statements', uses: 1640, weeklyGrowth: 7 },
  { id: 'tool-pathway-planner', uses: 1520, weeklyGrowth: 22 },
];

const MAX_USES = TRENDING_DATA[0].uses;

export default function TrendingToolsWidget() {
  const enriched = TRENDING_DATA.map((entry) => ({
    ...entry,
    tool: ALL_TOOLS.find((t) => t.id === entry.id),
  })).filter((e) => e.tool);

  return (
    <section className="bg-background px-6 lg:px-10 xl:px-16 pb-16">
      <div className="max-w-screen-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <FireIcon className="w-5 h-5 text-primary" />
            <h2 className="text-foreground font-semibold text-lg">Trending This Week</h2>
            <span className="text-[11px] text-muted-foreground bg-foreground/5 border border-border rounded-full px-2 py-0.5">
              based on usage
            </span>
          </div>
          <Link
            href="/tool-catalog"
            className="flex items-center gap-1 text-xs text-primary hover:text-primary transition-colors"
          >
            Explore catalog <ArrowRightIcon className="w-3 h-3" />
          </Link>
        </div>

        {/* Bento-style grid: top 2 featured + list */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Featured top 2 */}
          <div className="lg:col-span-1 flex flex-col gap-4">
            {enriched.slice(0, 2).map((entry, idx) => (
              <Link
                key={entry.id}
                href={entry.tool!.href ?? `/tool-catalog/${entry.id}`}
                className="group relative flex flex-col gap-3 bg-card border border-border rounded-xl p-5 hover:border-primary/30 hover:bg-white/[0.03] transition-all duration-200 overflow-hidden"
              >
                {/* Rank badge */}
                <div className="absolute top-4 right-4 text-[11px] font-bold text-primary/60">
                  #{idx + 1}
                </div>
                <div className="flex items-center gap-3">
                  <ToolIcon name={entry.tool!.icon} className="w-7 h-7 text-primary" />
                  <div>
                    <p className="text-foreground font-semibold text-sm group-hover:text-primary transition-colors">
                      {entry.tool!.name}
                    </p>
                    <p className="text-muted-foreground text-xs">{entry.tool!.category}</p>
                  </div>
                </div>
                {/* Usage bar */}
                <div className="space-y-1">
                  <div className="h-1.5 bg-foreground/5 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-700"
                      style={{ width: `${(entry.uses / MAX_USES) * 100}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted-foreground">
                      {entry.uses.toLocaleString()} uses
                    </span>
                    <span className="flex items-center gap-0.5 text-primary">
                      <ArrowTrendingUpIcon className="w-3 h-3" />+{entry.weeklyGrowth}%
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Ranked list */}
          <div className="lg:col-span-2 bg-card border border-border rounded-xl overflow-hidden">
            <div className="divide-y divide-white/5">
              {enriched.slice(2).map((entry, idx) => (
                <Link
                  key={entry.id}
                  href={entry.tool!.href ?? `/tool-catalog/${entry.id}`}
                  className="group flex items-center gap-4 px-5 py-3.5 hover:bg-white/[0.03] transition-colors"
                >
                  {/* Rank */}
                  <span className="text-muted-foreground font-mono text-sm w-5 text-center flex-shrink-0">
                    {idx + 3}
                  </span>
                  {/* Icon */}
                  <ToolIcon
                    name={entry.tool!.icon}
                    className="w-5 h-5 text-primary flex-shrink-0"
                  />
                  {/* Name + category */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-muted-foreground font-medium group-hover:text-foreground transition-colors truncate">
                      {entry.tool!.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{entry.tool!.category}</p>
                  </div>
                  {/* Bar */}
                  <div className="hidden sm:flex flex-col gap-1 w-28">
                    <div className="h-1 bg-foreground/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary/60 rounded-full"
                        style={{ width: `${(entry.uses / MAX_USES) * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-muted-foreground text-right">
                      {entry.uses.toLocaleString()}
                    </span>
                  </div>
                  {/* Growth */}
                  <span className="flex items-center gap-0.5 text-[11px] text-primary flex-shrink-0">
                    <ArrowTrendingUpIcon className="w-3 h-3" />+{entry.weeklyGrowth}%
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
