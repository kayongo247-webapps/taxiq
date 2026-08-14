import React from 'react';
import Link from 'next/link';
import { BookOpenIcon, BoltIcon, ChartBarIcon, CalculatorIcon } from '@heroicons/react/24/outline';

const FEATURES = [
  {
    icon: BookOpenIcon,
    title: 'CPA Exam Coverage',
    description:
      'Mapped question banks for ICPAR, ICPAK, ICPAU and NBAA across all levels and paper areas.',
    href: '/learning-exam-prep-hub',
  },
  {
    icon: BoltIcon,
    title: 'Smart Practice',
    description: 'Adaptive practice with instant feedback, progress tracking and weak area focus.',
    href: '/learning-exam-prep-hub',
  },
  {
    icon: ChartBarIcon,
    title: 'Intelligence & Analytics',
    description:
      'Performance insights, accuracy trends and topic mastery to maximize your results.',
    href: '/user-dashboard',
  },
  {
    icon: CalculatorIcon,
    title: 'Tax Tools',
    description:
      'Powerful calculators for PAYE, VAT, Corporate Tax and more — built for East Africa.',
    href: '/tool-interface-screen',
  },
];

export default function FeaturedToolsSection() {
  return (
    <section className="bg-background py-20 px-6 lg:px-10 xl:px-16 border-t border-border">
      <div className="max-w-screen-2xl mx-auto">
        {/* Section headline */}
        <h2 className="text-center font-display font-bold text-2xl md:text-3xl text-foreground mb-10">
          Everything you need to <span className="text-primary">prepare, practice and pass</span>
        </h2>

        {/* 4-column feature cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES?.map((f) => (
            <Link key={f?.title} href={f?.href} className="group block">
              <div className="h-full rounded-xl border border-border bg-card p-6 flex flex-col gap-4 hover:border-primary/30 hover:bg-white/[0.03] transition-all duration-200">
                <div className="w-12 h-12 rounded-xl border border-border bg-foreground/5 flex items-center justify-center group-hover:border-primary/30 group-hover:bg-accent/10 transition-all duration-200">
                  <f.icon className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-foreground font-semibold text-base mb-2">{f?.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{f?.description}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
