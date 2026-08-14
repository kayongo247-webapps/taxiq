'use client';
import ToolIcon from '@/components/ui/ToolIcon';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { BookmarkSlashIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon } from '@heroicons/react/24/solid';
import { ALL_TOOLS } from '@/data/tools';

const DEFAULT_SAVED = [
  'tool-tax-calculator',
  'tool-payroll-register',
  'tool-penalty-calculator',
  'tool-paper-mapper',
];

export default function SavedToolsWidget() {
  const [savedIds, setSavedIds] = useState<string[]>(DEFAULT_SAVED);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const stored = localStorage.getItem('cpa_saved_tools');
    if (stored) {
      try {
        setSavedIds(JSON.parse(stored));
      } catch {
        // Corrupt localStorage value — leave saved list empty.
      }
    } else {
      localStorage.setItem('cpa_saved_tools', JSON.stringify(DEFAULT_SAVED));
    }
  }, []);

  const savedTools = ALL_TOOLS.filter((t) => savedIds.includes(t.id));

  const removeSaved = (id: string) => {
    const next = savedIds.filter((s) => s !== id);
    setSavedIds(next);
    localStorage.setItem('cpa_saved_tools', JSON.stringify(next));
  };

  if (!mounted || savedTools.length === 0) return null;

  return (
    <section className="bg-background px-6 lg:px-10 xl:px-16 pb-10">
      <div className="max-w-screen-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <BookmarkSolidIcon className="w-5 h-5 text-primary" />
            <h2 className="text-foreground font-semibold text-lg">Saved Tools</h2>
            <span className="text-xs text-muted-foreground bg-foreground/5 border border-border rounded-full px-2 py-0.5">
              {savedTools.length}
            </span>
          </div>
          <Link
            href="/tool-catalog"
            className="flex items-center gap-1 text-xs text-primary hover:text-primary transition-colors"
          >
            Browse all <ArrowRightIcon className="w-3 h-3" />
          </Link>
        </div>

        {/* Tool chips */}
        <div className="flex flex-wrap gap-3">
          {savedTools.map((tool) => (
            <div
              key={tool.id}
              className="group flex items-center gap-2 bg-card border border-border rounded-xl px-4 py-2.5 hover:border-primary/30 hover:bg-white/[0.03] transition-all duration-200"
            >
              <ToolIcon name={tool.icon} className="w-5 h-5 text-primary" />
              <Link
                href={tool.href ?? `/tool-catalog/${tool.id}`}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors font-medium"
              >
                {tool.name}
              </Link>
              <span className="text-xs text-muted-foreground hidden sm:inline">·</span>
              <span className="text-xs text-muted-foreground hidden sm:inline">
                {tool.category}
              </span>
              <button
                onClick={() => removeSaved(tool.id)}
                title="Remove from saved"
                className="ml-1 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-red-400"
              >
                <BookmarkSlashIcon className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
