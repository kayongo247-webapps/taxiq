import AppLayout from '@/components/AppLayout';
import FirmManagementClient from './components/FirmManagementClient';
import { guardPage } from '@/lib/auth/guard';

export const metadata = {
  title: 'Firm Management · TaxIQ Africa',
  description: 'Manage which roles at your firm can access which firm-gated tools.',
};

export default async function FirmManagementPage() {
  await guardPage({ returnTo: '/firm-management' });

  return (
    <AppLayout>
      <FirmManagementClient />
    </AppLayout>
  );
}
