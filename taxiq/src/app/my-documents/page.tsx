import type { Metadata } from 'next';
import AppLayout from '@/components/AppLayout';
import MyDocumentsClient from './MyDocumentsClient';

export const metadata: Metadata = {
  title: 'My Documents — TaxIQ Africa',
  description: 'Every pack you have purchased, with its rate version and download.',
  // Per-user content. Never indexable.
  robots: { index: false, follow: false },
};

export default function MyDocumentsPage() {
  return (
    <AppLayout>
      <div className="max-w-screen-lg mx-auto px-4 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="font-display font-bold text-3xl text-foreground">My Documents</h1>
          <p className="text-muted-foreground mt-2">
            Everything you have bought, newest first. Packs re-download at the rates they were
            purchased under.
          </p>
        </div>
        <MyDocumentsClient />
      </div>
    </AppLayout>
  );
}
