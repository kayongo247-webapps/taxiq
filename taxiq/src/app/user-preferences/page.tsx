import AppLayout from '@/components/AppLayout';
import UserPreferencesClient from './components/UserPreferencesClient';
import { guardPage } from '@/lib/auth/guard';

export default async function UserPreferencesPage() {
  await guardPage({ returnTo: '/user-preferences' });

  return (
    <AppLayout>
      <UserPreferencesClient />
    </AppLayout>
  );
}
