import React from 'react';
import Link from 'next/link';
import { ArrowRightIcon } from '@heroicons/react/24/solid';

const NEWS_ITEMS = [
  {
    id: 'news-001',
    badge: 'Exam Notice',
    badgeColor: 'bg-blue-900/40 text-blue-300',
    title: 'Revamped CPA Program: New 4-Level Structure Effective 2026',
    date: 'Jan 2026',
  },
  {
    id: 'news-002',
    badge: 'Policy Change',
    badgeColor: 'bg-primary/40 text-primary',
    title: 'CIT Rate Confirmed at 28% per Law 051/2023',
    date: 'Mar 2026',
  },
  {
    id: 'news-003',
    badge: 'CPD Event',
    badgeColor: 'bg-primary/20 text-primary',
    title: 'ATC 2026 Registration Open — 8 CPD Hours Awarded',
    date: 'Jul 2026',
  },
  {
    id: 'news-004',
    badge: 'Exam Notice',
    badgeColor: 'bg-blue-900/40 text-blue-300',
    title: 'New Computer-Based Exam Centres: Kigali, Musanze, Huye',
    date: 'Apr 2026',
  },
];

export default function IcparNewsStrip() {
  return (
    <section>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-display font-bold text-2xl text-foreground">
            ICPAR News & Announcements
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Latest from ICPAR Rwanda — exam notices, policy changes, CPD events
          </p>
        </div>
        <Link
          href="/tool-catalog"
          className="flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary transition-colors shrink-0"
        >
          All news <ArrowRightIcon className="w-4 h-4" />
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {NEWS_ITEMS?.map((item) => (
          <div
            key={item?.id}
            className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3 card-hover"
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${item?.badgeColor}`}
              >
                {item?.badge}
              </span>
              <span className="text-xs text-muted-foreground">{item?.date}</span>
            </div>
            <p className="text-sm font-semibold text-foreground leading-snug">{item?.title}</p>
            <a
              href="#"
              className="text-xs text-primary font-medium hover:text-primary transition-colors mt-auto"
            >
              Read more →
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
