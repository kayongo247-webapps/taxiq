/*
 * TaxIQ Africa — service worker (Phase 9e)
 *
 * Audience is often on intermittent mobile connectivity, so the app shell and
 * static assets are cached for offline use. But this is a tax-compliance and
 * exam product, so two classes of data must NEVER be cached, online or off:
 *
 *   • ANSWER CORRECTNESS — /api/answers/check returns correctOptionId,
 *     /api/attempts returns per-question isCorrect, /api/questions carries the
 *     option set. A cached copy in the SW's Cache Storage is readable from
 *     devtools and survives sign-out. Caching any of it would recreate exactly
 *     the leak Phase 6 spent itself closing (correctIndex in the bundle).
 *   • PAYMENT / ENTITLEMENT STATE — /api/payments/* is money state,
 *     /api/documents/* streams purchased-pack bytes and is entitlement-gated.
 *     A stale "paid" or a cached PDF is both a correctness bug and a data leak.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * CACHING MATRIX  (checked row-by-row against the two rules above)
 * ─────────────────────────────────────────────────────────────────────────
 * request                              strategy               caches? correctness/payment?
 * ────────────────────────────────────  ─────────────────────  ─────── ────────────────────
 * install: APP_SHELL list               precache (cache.addAll) yes     no — static HTML/offline page
 * navigations, path IN APP_SHELL        network-first → shell   yes     no — the 4 shell routes only;
 *                                                                    none of them render per-user state
 * navigations, path NOT in APP_SHELL    network-only → /offline NEVER   YES if per-user. Every other page
 *   (dashboard, profile, learning hub,                                 (dashboard, profile, ...) is a
 *   sign-in, tool detail, ...)                                         Next.js server component that can
 *                                                                    embed the signed-in user's own data
 *                                                                    in its initial HTML — caching it by
 *                                                                    URL with no per-user key would let
 *                                                                    one user's page be replayed to
 *                                                                    whoever's session is active next on
 *                                                                    the same device. Offline here means
 *                                                                    /offline, not a stale personal page.
 * /_next/static/*, /icons/*,            stale-while-revalidate  yes     no — immutable build assets
 *   /assets/*, fonts, .css/.js/.woff2
 * /api/answers, /api/attempts,          NETWORK-ONLY            NEVER   YES — correctness. hard bypass.
 *   /api/questions
 * /api/payments/*, /api/documents/*     NETWORK-ONLY            NEVER   YES — payment/entitlement. hard bypass.
 * /api/auth/*, /api/me, /api/admin/*,   NETWORK-ONLY            NEVER   per-user/session — never cache
 *   /api/firm/*, /api/profile, /api/dashboard, /api/saved-tools
 * /api/tax-rates, /api/study-materials  network-first, short    yes*    no — response body carries no
 *                                          runtime cache (opaque-safe)  per-user field for either route:
 *                                                                    tax-rates takes no session at all,
 *                                                                    and study-materials' body is a pure
 *                                                                    function of (paperCode, country) —
 *                                                                    *cached copy lets a calculator show
 *                                                                    last-known rates offline, with the
 *                                                                    app's offline banner shown.
 * everything else                       network-only            no      safe default: do not cache unknowns
 *
 * /api/tools and /api/paper-areas are DELIBERATELY NOT in CACHEABLE_API even
 * though they're GETs of reference-shaped data: /api/tools embeds a per-user
 * `locked`/`saved` flag (src/app/api/tools/route.ts calls getCatalog(user.role,
 * user.id)) and /api/paper-areas embeds this user's paper progress
 * (getPaperAreasWithProgress(user.id)). A URL-keyed cache has no per-user
 * scoping, so caching either would let one signed-in user's entitlement/
 * progress state be replayed to whoever's session is active next on the same
 * browser profile when offline. /api/tools/:code is the same class of bug at
 * the single-tool level — it's individually gated by requireToolAccess() and
 * the route already answers NO_STORE itself; it must never ride into the
 * cache on a broader /api/tools prefix match.
 *
 * POST /api/attempts made while OFFLINE is not "cached" — it is QUEUED in
 * IndexedDB (selected option ids only, never correctness) and replayed via
 * Background Sync when connectivity returns. See the sync handler below.
 * ─────────────────────────────────────────────────────────────────────────
 */

const VERSION = 'taxiq-v4';
const SHELL_CACHE = `${VERSION}-shell`;
const STATIC_CACHE = `${VERSION}-static`;
const RUNTIME_CACHE = `${VERSION}-runtime`;

// /tool-interface-screen (the calculator hub) is in APP_SHELL deliberately:
// its page.tsx is a static wrapper around client components (verified — no
// server-rendered per-user data), and DESIGN.md's stated offline requirement
// is a calculator visitor can reach it and see last-known rates offline.
const APP_SHELL = ['/', '/offline', '/tool-catalog', '/tool-interface-screen', '/manifest.webmanifest'];

// Exact prefixes that must never touch the cache — correctness or payment/auth.
const NEVER_CACHE = [
  '/api/answers', '/api/attempts', '/api/questions',
  '/api/payments', '/api/documents',
  '/api/auth', '/api/me', '/api/admin', '/api/firm',
  '/api/profile', '/api/dashboard', '/api/saved-tools',
];

// Public reference GETs that are safe to serve stale (with the offline banner up).
// Deliberately excludes /api/tools and /api/paper-areas — see the matrix comment above.
const CACHEABLE_API = ['/api/tax-rates', '/api/study-materials'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((c) => c.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function isNeverCache(pathname) {
  return NEVER_CACHE.some((p) => pathname === p || pathname.startsWith(p + '/') || pathname.startsWith(p));
}
function isCacheableApi(pathname) {
  return CACHEABLE_API.some((p) => pathname === p || pathname.startsWith(p));
}
function isStatic(pathname) {
  return pathname.startsWith('/_next/static/') || pathname.startsWith('/icons/') ||
         pathname.startsWith('/assets/') || /\.(css|js|woff2?|png|svg|jpg|jpeg|webp|ico)$/.test(pathname);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin GET. Everything else (POST, cross-origin) goes
  // straight to the network — including the payment webhook and every mutation.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // HARD BYPASS: correctness / payment / auth. Never read or write cache.
  if (url.pathname.startsWith('/api/')) {
    if (isNeverCache(url.pathname)) {
      return; // network-only, browser default
    }
    if (isCacheableApi(url.pathname)) {
      event.respondWith(networkFirst(request, RUNTIME_CACHE));
    }
    // any other /api → network-only (default)
    return;
  }

  // Navigations: network-first, fall back to cached shell, then /offline.
  //
  // Only refresh the cache for a route that's actually in APP_SHELL. Every
  // other route (dashboard, profile, learning hub, sign-in, ...) is fetched
  // fresh and NEVER written to Cache Storage — those pages render real
  // per-user state server-side, and this cache has no per-user scoping.
  // (Caught live in review: /user-dashboard's cached copy contained the
  // signed-in user's name and email, readable from devtools and outliving
  // sign-out.) A non-shell route that fails offline falls through to
  // /offline, which is the honest answer for a page with no offline data.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (APP_SHELL.includes(url.pathname)) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() =>
          APP_SHELL.includes(url.pathname)
            ? caches.match(request).then((r) => r || caches.match('/offline'))
            : caches.match('/offline')
        )
    );
    return;
  }

  // Static assets: stale-while-revalidate.
  if (isStatic(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
  }
});

function networkFirst(request, cacheName) {
  return fetch(request)
    .then((res) => {
      const copy = res.clone();
      caches.open(cacheName).then((c) => c.put(request, copy));
      return res;
    })
    .catch(() => caches.match(request));
}

function staleWhileRevalidate(request, cacheName) {
  return caches.open(cacheName).then((cache) =>
    cache.match(request).then((cached) => {
      const network = fetch(request)
        .then((res) => { cache.put(request, res.clone()); return res; })
        .catch(() => cached);
      return cached || network;
    })
  );
}

/*
 * OFFLINE ATTEMPT QUEUE (Background Sync).
 * The page posts queued attempts to us via postMessage when a submit fails
 * offline; we store them and register a sync. On 'sync', we replay each POST
 * to /api/attempts (cookies ride along automatically) and tell the page.
 * The queued payload is exactly what the client already knew — the paperAreaId
 * and the selected option ids — never any correctness the server holds.
 */
const DB_NAME = 'taxiq-sync';
const STORE = 'attempts';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function idbAll(db, store) {
  return new Promise((res, rej) => { const t = db.transaction(store).objectStore(store).getAll(); t.onsuccess = () => res(t.result); t.onerror = () => rej(t.error); });
}
function idbDelete(db, store, id) {
  return new Promise((res) => { const t = db.transaction(store, 'readwrite').objectStore(store).delete(id); t.onsuccess = () => res(); t.onerror = () => res(); });
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'QUEUE_ATTEMPT') {
    event.waitUntil(
      openDb().then((db) => new Promise((res) => {
        const t = db.transaction(STORE, 'readwrite').objectStore(STORE).add({ body: event.data.body, at: Date.now() });
        t.onsuccess = () => res();
        t.onerror = () => res();
      })).then(() => self.registration.sync && self.registration.sync.register('sync-attempts'))
    );
  }
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-attempts') {
    event.waitUntil(replayAttempts());
  }
});

async function replayAttempts() {
  const db = await openDb();
  const rows = await idbAll(db, STORE);
  for (const row of rows) {
    try {
      const res = await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(row.body),
      });
      if (res.ok) {
        await idbDelete(db, STORE, row.id);
        const clients = await self.clients.matchAll();
        clients.forEach((c) => c.postMessage({ type: 'ATTEMPT_SYNCED' }));
      }
    } catch {
      // still offline — leave it queued for the next sync
    }
  }
}
