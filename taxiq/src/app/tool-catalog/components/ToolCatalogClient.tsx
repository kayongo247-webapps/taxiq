'use client';
import React, { useState, useMemo } from 'react';
import ToolCard, { type Tool } from '@/components/ToolCard';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { XMarkIcon } from '@heroicons/react/24/solid';
import type { CatalogTool } from '@/lib/data/tools';

const PERSONAS = ['All', 'Student', 'Practitioner', 'Firm'];
const GATES = ['All', 'Free', 'Premium', 'For Firms'];

/**
 * Adapts a database row to the shape ToolCard already renders.
 *
 * Done here rather than in the component so ToolCard's contract is untouched
 * and the remaining un-migrated callers keep working.
 */
function toCardShape(t: CatalogTool): Tool {
  return {
    id: t.code,
    name: t.name,
    description: t.description ?? '',
    gate: t.gate,
    packPrice: t.priceRwf ?? undefined,
    timeEstimate: t.timeEstimate ?? '',
    lastVerified: t.lastVerified ?? '',
    category: t.category,
    persona: t.personas,
    icon: t.iconName ?? 'WrenchScrewdriverIcon',
    isNew: t.isNew,
    href: t.href ?? undefined,
  };
}

/**
 * Catalog filtering stays client-side: it is instant, operates on a bounded 56
 * rows already in memory, and a round trip per keystroke would be worse. The
 * DATA and the lock state both come from the server.
 */
export default function ToolCatalogClient({
  tools,
  categories,
}: {
  tools: CatalogTool[];
  categories: string[];
  signedIn?: boolean;
}) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [activePersona, setActivePersona] = useState('All');
  const [activeGate, setActiveGate] = useState('All');

  const categoryChips = useMemo(() => ['All', ...categories], [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tools.filter((tool) => {
      const matchSearch =
        q === '' ||
        tool.name.toLowerCase().includes(q) ||
        (tool.description ?? '').toLowerCase().includes(q);
      const matchCategory = activeCategory === 'All' || tool.category === activeCategory;
      const matchPersona = activePersona === 'All' || tool.personas.includes(activePersona);
      const matchGate =
        activeGate === 'All' ||
        (activeGate === 'Free' && (tool.gate === 'free' || tool.gate === 'pack')) ||
        (activeGate === 'Premium' && tool.gate === 'premium') ||
        (activeGate === 'For Firms' && tool.gate === 'firm');
      return matchSearch && matchCategory && matchPersona && matchGate;
    });
  }, [tools, search, activeCategory, activePersona, activeGate]);

  const clearFilters = () => {
    setSearch('');
    setActiveCategory('All');
    setActivePersona('All');
    setActiveGate('All');
  };

  const hasFilters =
    search !== '' || activeCategory !== 'All' || activePersona !== 'All' || activeGate !== 'All';

  const grouped = useMemo(() => {
    const map: Record<string, CatalogTool[]> = {};
    filtered.forEach((tool) => {
      (map[tool.category] ??= []).push(tool);
    });
    return map;
  }, [filtered]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder={`Search ${tools.length} tools...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9"
            aria-label="Search tools"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2"
              aria-label="Clear search"
            >
              <XMarkIcon className="w-4 h-4 text-muted-foreground hover:text-foreground" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 bg-muted rounded-xl p-1">
          {PERSONAS.map((p) => (
            <button
              key={`persona-filter-${p}`}
              onClick={() => setActivePersona(p)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                activePersona === p
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-muted rounded-xl p-1">
          {GATES.map((g) => (
            <button
              key={`gate-filter-${g}`}
              onClick={() => setActiveGate(g)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                activeGate === g
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        {categoryChips.map((cat) => (
          <button
            key={`cat-chip-${cat}`}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-150 ${
              activeCategory === cat
                ? 'chip-active shadow-sm'
                : 'chip-inactive hover:border-primary/40 hover:text-foreground'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{filtered.length}</span> tools
          {hasFilters && ' matching filters'}
        </p>
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1.5 text-sm text-primary font-medium hover:text-accent transition-colors"
          >
            <XMarkIcon className="w-4 h-4" />
            Clear filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 flex flex-col items-center gap-4">
          <MagnifyingGlassIcon className="w-12 h-12 text-muted-foreground/40" />
          <h3 className="font-display font-semibold text-lg text-foreground">
            No tools match your search
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Try a different term, or clear the category and persona filters to see all{' '}
            {tools.length} tools.
          </p>
          <button onClick={clearFilters} className="btn-secondary text-sm px-4 py-2 mt-2">
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-10">
          {Object.entries(grouped).map(([category, group]) => (
            <div key={`group-${category}`}>
              <div className="flex items-center gap-3 mb-4">
                <h2 className="font-display font-bold text-lg text-foreground">{category}</h2>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                  {group.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4 gap-5">
                {group.map((tool) => (
                  // `locked` comes from the server session — no per-card fetch.
                  <ToolCard key={tool.code} tool={toCardShape(tool)} locked={tool.locked} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
