import type { Metadata } from 'next';
import AppLayout from '@/components/AppLayout';
import UpgradeClient from './UpgradeClient';
import { SITE_ORIGIN } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'Pricing & Plans | TaxIQ Africa',
  description:
    'Free, Premium, and Firm plans for TaxIQ Africa — tax calculators, CPA/CAT exam prep, CPD tracking, and firm compliance tools, priced before you click.',
  alternates: { canonical: `${SITE_ORIGIN}/upgrade` },
};

export default function UpgradePage() {
  return (
    <AppLayout>
      <UpgradeClient />
    </AppLayout>
  );
}
