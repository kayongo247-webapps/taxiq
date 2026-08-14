'use client';
import ToolIcon from '@/components/ui/ToolIcon';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ClockIcon,
  ArrowRightIcon,
  ArrowRightIcon as ArrowRightSolid,
} from '@heroicons/react/24/outline';
import { ALL_TOOLS } from '@/data/tools';

const MOCK_RECENT = [
  'tool-tax-calculator',
  'tool-payroll-register',
  'tool-ebm-validator',
  'tool-paper-mapper',
  'tool-penalty-calculator',
  'tool-dta-calculator',
];

export default function RecentToolsWidget() {
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const stored = localStorage.getItem('cpa_recent_tools');
    if (stored) {
      try {
        const parsed: string[] = JSON.parse(stored);
        setRecentIds(parsed.slice(0, 6));
        return;
      } catch {
        // Corrupt localStorage value — fall through to reseed below.
      }
    }
    // Seed with mock data on first visit
    localStorage.setItem('cpa_recent_tools', JSON.stringify(MOCK_RECENT));
    setRecentIds(MOCK_RECENT);
  }, []);

  const recentTools = recentIds
    .map((id) => ALL_TOOLS.find((t) => t.id === id))
    .filter(Boolean) as typeof ALL_TOOLS;

  if (!mounted || recentTools.length === 0) return null;

  return (
    <section className="bg-background px-6 lg:px-10 xl:px-16 pb-10">
      <div className="max-w-screen-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ClockIcon className="w-5 h-5 text-primary" />
            <h2 className="text-foreground font-semibold text-lg">Recently Accessed</h2>
          </div>
          <Link
            href="/tool-catalog"
            className="flex items-center gap-1 text-xs text-primary hover:text-primary transition-colors font-semibold"
          >
            All tools <ArrowRightIcon className="w-3 h-3" />
          </Link>
        </div>

        {/* List */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          {recentTools.map((tool, idx) => (
            <Link
              key={tool.id}
              href={tool.href ?? `/tool-catalog/${tool.id}`}
              className={`flex items-center gap-3 px-4 py-3 hover:bg-white/[0.04] transition-colors group ${
                idx !== recentTools.length - 1 ? 'border-b border-white/[0.06]' : ''
              }`}
            >
              <span className="w-8 flex justify-center shrink-0">
                <ToolIcon name={tool.icon} className="w-5 h-5 text-primary" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-muted-foreground truncate group-hover:text-foreground transition-colors">
                  {tool.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tool.category} · {tool.timeEstimate}
                </p>
              </div>
              <ArrowRightSolid className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
