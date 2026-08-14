import AppLayout from '@/components/AppLayout';
import SuperAdminClient from './components/SuperAdminClient';
import { guardPage } from '@/lib/auth/guard';

export default async function SuperAdminPage() {
  await guardPage({ returnTo: '/super-admin', superAdminOnly: true });

  return (
    <AppLayout>
      <SuperAdminClient />
    </AppLayout>
  );
}
