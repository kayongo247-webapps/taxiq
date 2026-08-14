import React from 'react';
import AppLayout from '@/components/AppLayout';
import DashboardClient from './components/DashboardClient';
import { guardPage } from '@/lib/auth/guard';
import { getDashboard } from '@/lib/data/dashboard';
import { getProfile } from '@/lib/data/profile';
import { ErrorState } from '@/components/states/DataStates';

/**
 * Server Component.
 *
 * Fetches directly from the data layer — a page load makes NO HTTP hop to
 * /api/dashboard. The heading, greeting and plan badge now come from the
 * session and the database instead of the hardcoded
 * "Welcome back, Amara · CPA Foundation Student · Rwanda … Free Plan".
 */
export default async function UserDashboardPage() {
  const session = await guardPage({ returnTo: '/user-dashboard' });

  let data = null;
  let profile = null;
  let failed = false;
  try {
    [data, profile] = await Promise.all([getDashboard(session.id), getProfile(session.id)]);
  } catch (err) {
    console.error('[dashboard] load failed:', err);
    failed = true;
  }

  const roleLabel: Record<string, string> = {
    free: 'Free plan',
    student: 'Student plan',
    practitioner: 'Practitioner plan',
    firm: 'Firm plan',
  };
  const firstName = session.fullName.trim().split(/\s+/)[0] || 'there';
  const context = [profile?.examBody, profile?.country].filter(Boolean).join(' · ');

  return (
    <AppLayout>
      <div className="max-w-screen-2xl mx-auto px-4 lg:px-8 xl:px-10 2xl:px-16 py-10">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display font-bold text-3xl md:text-4xl text-foreground">
              My Dashboard
            </h1>
            <p className="text-muted-foreground mt-1.5 text-sm">
              Welcome back, {firstName}
              {context ? ` · ${context}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs px-3 py-1.5 rounded-full bg-success/10 text-success border border-success/20 font-semibold">
              {roleLabel[session.role] ?? 'Free plan'}
            </span>
            {session.role === 'free' && (
              <a href="/upgrade" className="btn-amber text-sm px-4 py-2">
                Upgrade
              </a>
            )}
          </div>
        </div>

        {failed || !data ? (
          <div className="bg-card border border-border rounded-2xl">
            <ErrorState
              title="Your dashboard did not load"
              body="We could not reach your records just now. Nothing has been lost — reload to try again."
            />
          </div>
        ) : (
          <DashboardClient data={data} role={session.role} />
        )}
      </div>
    </AppLayout>
  );
}
