'use client';
import React, { useState } from 'react';
import { PlusIcon, MinusIcon } from '@heroicons/react/24/outline';
import { FAQS } from '@/data/faqs';

const CATEGORIES = ['All', ...Array.from(new Set(FAQS.map((f) => f.category)))];

export default function FaqsSection() {
  const [openId, setOpenId] = useState<string | null>('faq-1');
  const [activeCategory, setActiveCategory] = useState('All');

  const filtered =
    activeCategory === 'All' ? FAQS : FAQS.filter((f) => f.category === activeCategory);

  const toggle = (id: string) => setOpenId((prev) => (prev === id ? null : id));

  return (
    <section className="bg-background py-20 px-6 lg:px-10 xl:px-16 border-t border-border">
      <div className="max-w-screen-2xl mx-auto">
        {/* Header */}
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
            Frequently Asked Questions
          </p>
          <h2 className="text-foreground font-bold text-2xl md:text-3xl leading-tight mb-4">
            Everything you need to know
          </h2>
          <p className="text-muted-foreground text-base leading-relaxed">
            Quick answers to the questions we hear most from CPA candidates and tax professionals
            across East Africa.
          </p>
        </div>

        {/* Category filter pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all duration-200 ${
                activeCategory === cat
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-transparent text-muted-foreground border-border hover:border-border hover:text-foreground'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Two-column FAQ grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filtered.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div
                key={faq.id}
                className={`rounded-xl border transition-all duration-300 overflow-hidden ${
                  isOpen
                    ? 'border-primary/25 bg-card'
                    : 'border-border bg-background hover:border-border'
                }`}
              >
                <button
                  onClick={() => toggle(faq.id)}
                  className="w-full flex items-start justify-between gap-4 p-5 text-left"
                  aria-expanded={isOpen}
                >
                  <div className="flex flex-col gap-1 flex-1 min-w-0">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      {faq.category}
                    </span>
                    <span
                      className={`font-semibold text-sm leading-snug transition-colors duration-200 ${isOpen ? 'text-foreground' : 'text-muted-foreground'}`}
                    >
                      {faq.question}
                    </span>
                  </div>
                  <div
                    className={`shrink-0 mt-0.5 w-7 h-7 rounded-full border flex items-center justify-center transition-all duration-300 ${
                      isOpen ? 'border-primary/40 bg-primary/10' : 'border-border bg-foreground/5'
                    }`}
                  >
                    {isOpen ? (
                      <MinusIcon className="w-3.5 h-3.5 text-primary" />
                    ) : (
                      <PlusIcon className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                  </div>
                </button>

                {/* Answer panel */}
                <div
                  className={`overflow-hidden transition-all duration-300 ease-in-out ${
                    isOpen ? 'max-h-60 opacity-100' : 'max-h-0 opacity-0'
                  }`}
                >
                  <div className="px-5 pb-5">
                    <div className="h-px bg-foreground/8 mb-4" />
                    <p className="text-muted-foreground text-sm leading-relaxed">{faq.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 rounded-2xl border border-border bg-background p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <p className="text-foreground font-semibold text-base mb-1">Still have questions?</p>
            <p className="text-muted-foreground text-sm">
              Browse our full resource library or start a free practice session.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/learning-exam-prep-hub"
              className="px-5 py-2.5 rounded-xl border border-border bg-foreground/5 text-foreground text-sm font-medium hover:bg-foreground/10 hover:border-border transition-all duration-200"
            >
              Browse resources
            </a>
            <a
              href="/sign-up-login-screen"
              className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-accent transition-colors duration-200"
            >
              Start for free
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
