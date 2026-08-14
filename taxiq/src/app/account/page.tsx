import AccountManagementClient from './components/AccountManagementClient';
import { guardPage } from '@/lib/auth/guard';

export const metadata = {
  title: 'Account Management | TaxIQ Africa',
  description:
    'Manage your profile, notification preferences, security settings, and data exports.',
};

export default async function AccountPage() {
  await guardPage({ returnTo: '/account' });

  return <AccountManagementClient />;
}
