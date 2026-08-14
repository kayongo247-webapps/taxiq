import React from 'react';
import type { Metadata } from 'next';
import AppLayout from '@/components/AppLayout';
import LearningHubClient from './components/LearningHubClient';
import { SITE_ORIGIN } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'Learning & Exam Prep Hub | TaxIQ Africa',
  description:
    'Study materials, quiz zone, mock exams, and revision planning for ICPAR CPA/CAT candidates — aligned to the June and December sittings.',
  alternates: { canonical: `${SITE_ORIGIN}/learning-exam-prep-hub` },
};

export default function LearningExamPrepPage() {
  return (
    <AppLayout>
      <div className="max-w-screen-2xl mx-auto px-4 lg:px-8 xl:px-10 2xl:px-16 py-10">
        <div className="mb-8">
          <h1 className="font-display font-bold text-3xl md:text-4xl text-foreground">
            Learning & Exam Prep Hub
          </h1>
          <p className="text-muted-foreground mt-2">
            Study materials, quiz zone, mock exams, and revision planning — all aligned to ICPAR
            sittings
          </p>
        </div>
        <LearningHubClient />
      </div>
    </AppLayout>
  );
}
