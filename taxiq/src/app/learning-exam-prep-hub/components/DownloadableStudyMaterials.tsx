'use client';
import React, { useState, useEffect } from 'react';
import {
  DocumentArrowDownIcon,
  BookOpenIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CheckCircleIcon,
  RectangleStackIcon,
  CalculatorIcon,
  PencilSquareIcon,
  LightBulbIcon,
} from '@heroicons/react/24/outline';
import type { PaperWithProgress } from '@/lib/data/paperAreas';
import type { GeneratedMaterial, MaterialCountry } from '@/lib/data/studyMaterials';
import { Skeleton, ErrorState, EmptyState } from '@/components/states/DataStates';

const COUNTRIES: { name: MaterialCountry; flag: string; authority: string }[] = [
  { name: 'Rwanda', flag: '🇷🇼', authority: 'RRA' },
  { name: 'Kenya', flag: '🇰🇪', authority: 'KRA' },
  { name: 'Uganda', flag: '🇺🇬', authority: 'URA' },
  { name: 'Tanzania', flag: '🇹🇿', authority: 'TRA' },
];
const DIFFICULTY_STYLES: Record<string, string> = {
  Easy: 'bg-success/10 text-success',
  Medium: 'bg-warning/10 text-warning',
  Hard: 'bg-danger/10 text-danger',
  'Very Hard': 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
};
const MATERIAL_ICON: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  'revision-guide': BookOpenIcon,
  'formula-sheet': CalculatorIcon,
  'practice-questions': PencilSquareIcon,
};

function downloadFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Real papers from GET /api/paper-areas; real material TEXT generated
 * on-demand per (paper, country) from GET /api/study-materials — lazily, only
 * when a paper is expanded, not eagerly for all 18 papers × 4 countries on
 * page load. See lib/data/studyMaterials.ts for why generation replaces the
 * old build's 216 pre-rendered blobs.
 */
export default function DownloadableStudyMaterials() {
  const [country, setCountry] = useState<MaterialCountry>('Rwanda');
  const [levelFilter, setLevelFilter] = useState<
    'all' | 'foundation' | 'intermediate' | 'advanced'
  >('all');
  const [expanded, setExpanded] = useState<number | null>(null);
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());
  const [papers, setPapers] = useState<PaperWithProgress[] | null>(null);
  const [papersError, setPapersError] = useState(false);
  const [materialsCache, setMaterialsCache] = useState<Record<string, GeneratedMaterial[]>>({});
  const [materialsLoading, setMaterialsLoading] = useState<string | null>(null);
  const [materialsError, setMaterialsError] = useState<string | null>(null);

  const loadPapers = () => {
    setPapersError(false);
    setPapers(null);
    fetch('/api/paper-areas', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { papers: PaperWithProgress[] }) => setPapers(data.papers))
      .catch(() => setPapersError(true));
  };
  useEffect(loadPapers, []);

  const countryConf = COUNTRIES.find((c) => c.name === country)!;
  const filteredPapers = (papers ?? []).filter(
    (p) => levelFilter === 'all' || p.level === levelFilter
  );

  function cacheKey(paperCode: string, c: MaterialCountry) {
    return `${paperCode}-${c}`;
  }

  async function ensureMaterials(paper: PaperWithProgress): Promise<GeneratedMaterial[] | null> {
    if (!paper.paperCode) return null;
    const key = cacheKey(paper.paperCode, country);
    if (materialsCache[key]) return materialsCache[key];
    setMaterialsLoading(key);
    setMaterialsError(null);
    try {
      const res = await fetch(
        `/api/study-materials?code=${encodeURIComponent(paper.paperCode)}&country=${country}`,
        { credentials: 'same-origin' }
      );
      if (!res.ok) throw new Error(String(res.status));
      const data: { materials: GeneratedMaterial[] } = await res.json();
      setMaterialsCache((prev) => ({ ...prev, [key]: data.materials }));
      return data.materials;
    } catch {
      setMaterialsError('Could not generate materials for this paper. Try again.');
      return null;
    } finally {
      setMaterialsLoading(null);
    }
  }

  async function toggleExpand(paper: PaperWithProgress) {
    if (expanded === paper.id) {
      setExpanded(null);
      return;
    }
    setExpanded(paper.id);
    await ensureMaterials(paper);
  }

  async function handleDownload(paper: PaperWithProgress, material: GeneratedMaterial) {
    const filename = `TaxIQ_${paper.paperCode}_${material.type.replace(/-/g, '_')}_${country}.txt`;
    downloadFile(filename, material.content);
    setDownloaded((prev) => new Set([...prev, `${paper.id}-${material.type}`]));
  }

  async function handleDownloadAll(paper: PaperWithProgress) {
    const materials = await ensureMaterials(paper);
    if (!materials) return;
    const combined = materials.map((m) => m.content).join('\n\n' + '═'.repeat(60) + '\n\n');
    downloadFile(`TaxIQ_${paper.paperCode}_Complete_Bundle_${country}.txt`, combined);
    setDownloaded((prev) => new Set([...prev, ...materials.map((m) => `${paper.id}-${m.type}`)]));
  }

  if (papersError)
    return (
      <div className="bg-card border border-border rounded-2xl">
        <ErrorState title="Study materials did not load" onRetry={loadPapers} />
      </div>
    );
  if (!papers) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-20 rounded-2xl" />
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-gradient-to-r from-primary/8 to-accent/8 border border-primary/15 rounded-2xl">
        <div>
          <h2 className="font-display font-bold text-lg text-foreground">
            Downloadable Study Materials
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Revision guides, formula sheets &amp; practice questions — generated for{' '}
            {filteredPapers.length} paper{filteredPapers.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-card border border-border rounded-xl px-3 py-2">
          <DocumentArrowDownIcon className="w-4 h-4 text-primary" />
          <span>
            All files download as <strong>.txt</strong>
          </span>
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Country / Professional Body
        </p>
        <div className="flex flex-wrap gap-2">
          {COUNTRIES.map((c) => (
            <button
              key={c.name}
              onClick={() => setCountry(c.name)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all duration-150 ${
                country === c.name
                  ? 'bg-primary/10 border-primary/40 text-primary shadow-sm'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:border-primary/30'
              }`}
            >
              <span className="text-base">{c.flag}</span>
              <span>{c.name}</span>
              <span
                className={`text-xs font-mono px-1.5 py-0.5 rounded ${country === c.name ? 'bg-foreground/40 dark:bg-black/20' : 'bg-muted'}`}
              >
                {c.authority}
              </span>
            </button>
          ))}
        </div>
        {country !== 'Rwanda' && (
          <p className="text-xs text-warning mt-2">
            {country}&apos;s tax figures on the formula sheet are unverified comparison values —
            confirm with {countryConf.authority} before relying on them.
          </p>
        )}
      </div>

      <div className="flex gap-1 bg-muted p-1 rounded-xl w-fit flex-wrap">
        {(['all', 'foundation', 'intermediate', 'advanced'] as const).map((lvl) => (
          <button
            key={lvl}
            onClick={() => setLevelFilter(lvl)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${levelFilter === lvl ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {lvl === 'all' ? `All ${papers.length} Papers` : lvl}
          </button>
        ))}
      </div>

      {materialsError && (
        <div className="bg-danger/10 border border-danger/25 rounded-lg px-4 py-3 text-sm text-danger">
          {materialsError}
        </div>
      )}

      {filteredPapers.length === 0 ? (
        <EmptyState title="No papers at this level" body="Choose a different level filter." />
      ) : (
        <div className="flex flex-col gap-3">
          {filteredPapers.map((paper) => {
            const isOpen = expanded === paper.id;
            const key = paper.paperCode ? cacheKey(paper.paperCode, country) : '';
            const materials = materialsCache[key];
            const loading = materialsLoading === key;
            const allDownloaded =
              materials?.every((m) => downloaded.has(`${paper.id}-${m.type}`)) ?? false;

            return (
              <div
                key={paper.id}
                className="bg-card border border-border rounded-2xl overflow-hidden transition-shadow hover:shadow-md"
              >
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={isOpen}
                  onClick={() => toggleExpand(paper)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleExpand(paper);
                    }
                  }}
                  className="flex items-center gap-4 p-4 cursor-pointer hover:bg-muted/20 transition-colors"
                >
                  <div className="shrink-0 flex flex-col items-center gap-1 w-16">
                    <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded text-center w-full">
                      {paper.paperCode}
                    </span>
                    <span className="text-[10px] font-semibold text-muted-foreground capitalize">
                      {paper.level}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-sm text-foreground leading-snug">
                        {paper.name}
                      </h3>
                      {allDownloaded && (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-success bg-success/10 px-2 py-0.5 rounded-full">
                          <CheckCircleIcon className="w-3 h-3" /> Downloaded
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      {paper.difficulty && (
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${DIFFICULTY_STYLES[paper.difficulty] ?? ''}`}
                        >
                          {paper.difficulty}
                        </span>
                      )}
                      {paper.studyHours !== null && (
                        <span className="text-xs text-muted-foreground">
                          {paper.studyHours}h study
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadAll(paper);
                      }}
                      className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-accent/90 transition-colors"
                    >
                      <DocumentArrowDownIcon className="w-3.5 h-3.5" /> Bundle
                    </button>
                    {isOpen ? (
                      <ChevronUpIcon className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDownIcon className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-border px-4 py-4 flex flex-col gap-4 fade-in">
                    {paper.topics.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                          Key Topics
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {paper.topics.map((t) => (
                            <span
                              key={t}
                              className="text-xs px-2.5 py-1 rounded-full bg-muted text-muted-foreground"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {paper.examTip && (
                      <div className="bg-primary/5 border border-primary/15 rounded-xl p-3">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-primary mb-1">
                          <LightBulbIcon className="w-3.5 h-3.5" aria-hidden="true" /> Exam Tip
                        </p>
                        <p className="text-sm text-muted-foreground">{paper.examTip}</p>
                      </div>
                    )}
                    {loading ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <Skeleton key={i} className="h-28 rounded-xl" />
                        ))}
                      </div>
                    ) : materials ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {materials.map((material) => {
                          const isDownloaded = downloaded.has(`${paper.id}-${material.type}`);
                          return (
                            <div
                              key={material.type}
                              className="flex flex-col gap-3 p-4 rounded-xl border border-border bg-muted/20"
                            >
                              <div>
                                <div className="flex items-center gap-1.5 mb-1">
                                  {(() => {
                                    const MaterialIcon =
                                      MATERIAL_ICON[material.type] ?? RectangleStackIcon;
                                    return (
                                      <MaterialIcon
                                        className="w-4 h-4 text-primary"
                                        aria-hidden="true"
                                      />
                                    );
                                  })()}
                                  <span className="text-sm font-bold text-foreground">
                                    {material.label}
                                  </span>
                                </div>
                                <p className="text-xs text-muted-foreground leading-snug">
                                  {material.description}
                                </p>
                              </div>
                              <button
                                onClick={() => handleDownload(paper, material)}
                                className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all mt-auto ${
                                  isDownloaded
                                    ? 'bg-success/10 text-success border border-success/20'
                                    : 'bg-card border border-border text-foreground hover:bg-muted'
                                }`}
                              >
                                {isDownloaded ? (
                                  <>
                                    <CheckCircleIcon className="w-3.5 h-3.5" /> Downloaded
                                  </>
                                ) : (
                                  <>
                                    <DocumentArrowDownIcon className="w-3.5 h-3.5" /> Download
                                  </>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-start gap-3 p-4 bg-muted/50 border border-border rounded-xl">
        <BookOpenIcon className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-foreground mb-0.5">About These Materials</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Formula sheets are generated from the current TaxIQ rate configuration. Rwanda&apos;s
            figures are verified; other countries&apos; figures are unverified comparison values.
            Always confirm with the relevant tax authority before relying on any figure here for an
            exam answer or a real filing.
          </p>
        </div>
      </div>
    </div>
  );
}
