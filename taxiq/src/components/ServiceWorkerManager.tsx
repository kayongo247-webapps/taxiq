'use client';
import React, { useEffect, useState } from 'react';
import { WifiIcon } from '@heroicons/react/24/outline';

/*
 * Registers the service worker and shows an HONEST offline banner (Phase 9e).
 *
 * "Honest" means: it says what is and isn't possible offline, in the CLAUDE.md
 * voice, rather than a generic "You are offline." Calculators and cached
 * screens keep working; anything needing the server (grading, payments, live
 * data) will wait. A quiz submitted offline is queued and syncs on reconnect —
 * this component listens for the ATTEMPT_SYNCED message the SW posts back and
 * surfaces it.
 */
export default function ServiceWorkerManager() {
  const [online, setOnline] = useState(true);
  const [justSynced, setJustSynced] = useState(false);

  useEffect(() => {
    setOnline(navigator.onLine);
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);

    if ('serviceWorker' in navigator) {
      // Register after load so it never competes with first paint.
      const onLoad = () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {
          // A failed SW registration must never break the app — it just means
          // no offline support this session.
        });
      };
      if (document.readyState === 'complete') onLoad();
      else window.addEventListener('load', onLoad);

      navigator.serviceWorker.addEventListener('message', (e) => {
        if (e.data && e.data.type === 'ATTEMPT_SYNCED') {
          setJustSynced(true);
          setTimeout(() => setJustSynced(false), 6000);
        }
      });
    }

    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (online && !justSynced) return null;

  return (
    <div
      role="status"
      className={`fixed bottom-20 lg:bottom-4 left-1/2 -translate-x-1/2 z-[60] max-w-[92vw] rounded-xl border px-4 py-2.5 shadow-lg text-sm flex items-center gap-2.5 ${
        online
          ? 'bg-success/10 border-success/30 text-success'
          : 'bg-warning/10 border-warning/30 text-warning'
      }`}
    >
      <WifiIcon className="w-4 h-4 shrink-0" />
      {online ? (
        <span>Back online — your saved quiz answers just synced.</span>
      ) : (
        <span>
          You&apos;re offline. Calculators still work; grading, payments, and live data resume when
          your connection returns.
        </span>
      )}
    </div>
  );
}
