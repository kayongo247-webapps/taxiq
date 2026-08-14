import ToolIcon from '@/components/ui/ToolIcon';
import React from 'react';
import Link from 'next/link';
import { SparklesIcon, ArrowRightIcon } from '@heroicons/react/24/outline';

const NEW_TOOLS = [
  {
    id: 'highlight-study-materials',
    icon: 'BookOpenIcon',
    title: 'Study Materials Hub',
    desc: 'Per-paper study guides for every CPA/CAT paper across Foundation, Intermediate, and Advanced levels.',
    href: '/learning-exam-prep-hub',
  },
  {
    id: 'highlight-paper-mapper',
    icon: 'MapIcon',
    title: 'CPA/CAT Paper Mapper',
    desc: 'Interactive visual map of all 18 papers with prerequisite tracking and progress indicators.',
    href: '/learning-exam-prep-hub',
  },
  {
    id: 'highlight-exam-reg',
    icon: 'CheckBadgeIcon',
    title: 'Exam Registration Assistant',
    desc: 'Step-by-step document checklist: passport photo, National ID, payment slip, academic certificates.',
    href: '/learning-exam-prep-hub',
  },
  {
    id: 'highlight-ipsas',
    icon: 'BuildingLibraryIcon',
    title: 'IPSAS / Public Sector Tools',
    desc: 'PSATF-aligned public sector financial statement templates and accountability scorecards.',
    href: '/tool-catalog',
  },
];

export default function NewToolsHighlight() {
  return (
    <section>
      <div className="rounded-2xl p-8 md:p-10 bg-card border border-primary/20">
        <div className="flex items-center gap-2 mb-2">
          <SparklesIcon className="w-5 h-5 text-primary" />
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Built from ICPAR Gap Analysis
          </span>
        </div>
        <h2 className="font-display font-bold text-2xl md:text-3xl mb-8 text-foreground">
          New Tools — Just Added
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {NEW_TOOLS?.map((tool) => (
            <Link
              key={tool?.id}
              href={tool?.href}
              className="rounded-xl p-5 flex flex-col gap-3 bg-foreground/5 border border-border hover:border-primary/30 hover:bg-accent/5 transition-colors group"
            >
              <ToolIcon name={tool?.icon ?? ''} className="w-7 h-7 text-primary" />
              <div>
                <h3 className="font-semibold text-base text-foreground leading-snug">
                  {tool?.title}
                </h3>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{tool?.desc}</p>
              </div>
              <span className="flex items-center gap-1 text-primary text-sm font-semibold mt-auto group-hover:gap-2 transition-all">
                Open Tool <ArrowRightIcon className="w-4 h-4" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
