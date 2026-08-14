import React from 'react';
import AppLayout from '@/components/AppLayout';
import AdminInsightsClient from './components/AdminInsightsClient';
import { guardPage } from '@/lib/auth/guard';

export const metadata = {
  title: 'Admin Insights | TaxIQ Africa',
  description:
    'Platform analytics — tool usage trends, quiz engagement, calculator adoption, and user retention metrics.',
};

export default async function AdminInsightsPage() {
  await guardPage({ returnTo: '/admin-insights', adminOnly: true });

  return (
    <AppLayout>
      <div className="max-w-screen-2xl mx-auto px-4 lg:px-8 xl:px-10 2xl:px-16 py-8">
        <AdminInsightsClient />
      </div>
    </AppLayout>
  );
}
