import React from 'react';
import Link from 'next/link';
import { WifiIcon } from '@heroicons/react/24/outline';

export const metadata = {
  title: 'Offline — TaxIQ Africa',
  robots: { index: false, follow: false },
};

/*
 * The offline fallback the service worker serves for an uncached navigation.
 * Deliberately a real page with a real next step, not a dead "no connection"
 * screen. It names what still works offline so the message is honest.
 */
export default function OfflinePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-6 bg-background text-foreground">
      <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-5">
        <WifiIcon className="w-7 h-7 text-muted-foreground" />
      </div>
      <h1 className="font-display font-bold text-2xl mb-2">You&apos;re offline</h1>
      <p className="text-muted-foreground max-w-md mb-6">
        This page needs a connection. The homepage, tool catalog, and calculators still work
        offline, and any quiz you submit will be saved and graded once you&apos;re back.
      </p>
      <Link href="/" className="btn-primary px-6 py-2.5 text-sm">
        Go to the home screen
      </Link>
    </div>
  );
}
