import FirmSubscriptionClient from './components/FirmSubscriptionClient';
import { guardPage } from '@/lib/auth/guard';

export const metadata = {
  title: 'Subscription Management | TaxIQ Africa',
  description: 'Manage your Firm plan, seat usage, invoices, and payment method.',
};

export default async function FirmSubscriptionPage() {
  await guardPage({ returnTo: '/firm-subscription' });

  return <FirmSubscriptionClient />;
}
