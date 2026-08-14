import React from 'react';
import AppLayout from '@/components/AppLayout';
import FirmDashboardClient from './components/FirmDashboardClient';
import { guardPage } from '@/lib/auth/guard';

export default async function FirmDashboardPage() {
  await guardPage({ returnTo: '/firm-dashboard' });

  return (
    <AppLayout>
      <div className="max-w-screen-2xl mx-auto px-4 lg:px-8 xl:px-10 2xl:px-16 py-10">
        <FirmDashboardClient />
      </div>
    </AppLayout>
  );
}
