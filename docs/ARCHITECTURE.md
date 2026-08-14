# Architecture Decision — TaxIQ Africa, Phase 1

Date: 2026-07-30 · Status: **decisions (a), (c), (d) final; (b) and the route
inventory provisional pending Codebase B; (f) blocked on the phase list**

Scope: reconcile Codebase A (this repo — Rocket.new Next.js 15 frontend) with
Codebase B (the live Express + MySQL app) into one deployable application on
Hostinger Cloud Startup. No application code in this phase.

Read `CLAUDE.md` first — it holds the verified tax facts, money rules and security
rules that every decision below is constrained by. `docs/DATA-CONTRACT.md` and
`docs/taxiq_repo_audit.md` are prior work this document builds on rather than repeats.

---

## 0. What I could and could not verify

| Section | Status | Blocker |
|---|---|---|
| (a) Merge strategy — the decision | **Final** | — |
| (a) Route-by-route port inventory | **Provisional** | Need Codebase B's `server.js` |
| (b) Mock → MySQL mapping | **Provisional** | `DATA-CONTRACT.md` covers it; need B's schema DDL to confirm column-level fit |
| (c) Rendering strategy | **Final** | — |
| (d) Hostinger constraints | 3 verified · 3 inferred/partial · 4+ unverified | Revised down in self-review; three "verified" claims were actually inferred |
| (e) Defect register | **Final** | See `docs/DEFECTS.md` |
| (f) Phase plan review | **Blocked** | I only know Phases 1, 7 and 10 by name |

---

## (a) Merge strategy

### Decision

**One Next.js application. Codebase B's Express routes become Next.js Route
Handlers under `src/app/api/*`. Codebase B's frontend (`bitc-simulator.html`) is
retired, not ported. Codebase B's MySQL schema and its 785-question seed become
the canonical data layer.**

Direction of travel: **A keeps its UI, B keeps its data and logic.** A is 21,118
lines of TypeScript across 16 routes and 87 components with the App Router already
in place; B's entire frontend is one 423KB HTML file. Porting the UI backwards into
B would be strictly more work and would forfeit App Router SSG, per-route metadata
and the 56 already-generated static tool pages. That direction is rejected on
volume alone.

### First, a correction to the brief

The brief states that Hostinger Cloud Startup "deploys ONE Node app per site" and
that two Node processes are "likely not supported", and asks me to verify it.

**I could not verify that, and the available evidence points the other way.**
Hostinger's limits pages give Cloud Startup 50–100 websites and 3–4 GB RAM
depending on which source and plan revision you read (the numbers conflict — see the
(d) table), and a Hostinger listing describes Cloud Startup as including multiple
"web apps" (one listing says 5). Nothing in the documentation says one Node app per
plan. What *is* true is narrower: **one Node app per website entry**, with one start
command each. Two Node processes would therefore mean two website entries — e.g.
`taxiq.africa` and `api.taxiq.africa` — not two processes behind one site.

So the two-service option is probably *possible*. I recommend against it — but at
**lower confidence than the Phase 1 draft claimed**, after the self-review below
corrected one of my arguments. The honest reasons it still wins:

1. **You have no router to put in front of them.** CLAUDE.md is explicit: no
   hand-edited Nginx, no PM2, no systemd. Two web apps means two public origins,
   which means **CORS on every cross-origin call**. (See the correction below — the
   *cookie* half of this argument, as I first wrote it, was wrong.) Same-origin
   `/api/*` needs no CORS at all.
2. **Codebase B's security posture currently depends on Nginx you will not have.**
   `taxiq_repo_audit.md` CRITICAL 2 fixes the public-web-root leak partly with
   Nginx `location ~* \.(sql|cjs|sh|lock|log)$ { deny all; }` blocks. On managed
   hosting you cannot write those. B therefore cannot be lifted as-is regardless of
   how many processes you run — its static-file exposure has to be solved by *not
   serving the repo root*, which is a code change to `express.static`, or by
   dropping Express. Route Handlers have no web root to leak. *(Note this argument
   is close to neutral between the two options: a second-website-entry Express
   still gets the same fix by changing `express.static`. It favours single-app only
   mildly.)*
3. **Two processes, one shared RAM budget.** Two Node runtimes double baseline
   memory for no capability gain. Next.js Route Handlers give you the same
   primitives B already uses — `mysql2` pool, `zod` validation, `jsonwebtoken`,
   transactions — in the process you are already paying for. (On Hostinger this is a
   long-running `next start` server, not serverless, so the pool and the in-memory
   rate limiter port over intact.)
4. **Two deploy pipelines, two env var sets, two build failures to debug.** Every
   Hostinger env var change requires a redeploy of that app; keeping two in sync
   is ongoing overhead with no upside.

**CORRECTION — the cookie argument I made was wrong.** The Phase 1 draft said two
origins force "cross-site cookies (`SameSite=None; Secure`)" and that "same-origin
unlocks the auth fix". That is a factual error. `app.taxiq.africa` and
`api.taxiq.africa` share the registrable domain `taxiq.africa`, so requests between
them are **same-site**, not cross-site — a `SameSite=Lax`, `httpOnly` cookie scoped
to `.taxiq.africa` works fine across both subdomains. So the two-service option does
**not** make the cookie fix meaningfully harder; it costs CORS, not the cookie. I
have removed same-origin-cookies from the reasons for single-app, because it does
not belong there. This is exactly the kind of overstated argument the adversarial
pass was meant to find.

**The strongest case *against* my own recommendation**, stated plainly: porting a
working, tested, 1,194-line Express server into Route Handlers injects fresh bugs
into code the audit rated as genuinely good, and is *more* labour than fixing B's
one `express.static` leak and deploying B unchanged on a second website entry —
which Cloud Startup's "web apps" allowance appears to permit, and which the cookie
correction shows is not the CORS-and-cookie nightmare I implied. That case is real.

**Does the recommendation survive? Yes — but narrowly, and demoted from "clear win"
to "judgment call".** Single-app still wins on one pipeline, one env set, one
runtime in a 3–4 GB budget, and no CORS. But the two-website-entry fallback is a
**legitimate, cheaper-than-implied Plan B**, not a last resort — and if the Route
Handler port of B's auth/admin routes hits real friction, taking it is not a defeat.
I want B's `server.js` in hand before committing labour to the port; the decision is
sound, the *cost* estimate is what I'm now less sure of.

Rejected / reconsidered alternatives:

| Option | Verdict |
|---|---|
| Express as a second web app on `api.taxiq.africa` | **Viable fallback, upgraded from "last resort".** Costs CORS config and a second pipeline; does *not* cost cross-site cookies (correction above). Take it if the Route Handler port proves expensive. |
| Next `rewrites` proxying to Express on localhost | Still two processes, and assumes an internal port is reachable between two managed web apps. Unverified from docs. Fragile. |
| Keep B as the app, port A's UI into it | 21k lines of React into a single-file HTML app. Loses App Router, SSG, metadata. Rejected. |
| Rewrite B's logic from scratch inside A | Discards working transactional attempt grading, parameterised queries and zod schemas that `taxiq_repo_audit.md` explicitly rates as good. Port, don't rewrite. |

### What "porting" means concretely

B's routes are already the right shape for this: `asyncRoute(...)` handlers with
zod-validated bodies and parameterised SQL. A Route Handler is the same function
with a different signature. The work is mechanical, not architectural:

- `app.get('/api/x', requireAuth, handler)` → `src/app/api/x/route.ts` exporting
  `GET`, with `requireAuth` becoming a helper called at the top of the handler.
- `helmet` → `headers()` in `next.config.mjs` (and CSP finally becomes practical,
  since the inline-script HTML file that forced `contentSecurityPolicy: false` is
  being retired).
- The custom in-memory rate limiter carries over unchanged, with the same caveat
  the audit already notes (resets on redeploy).
- `mysql2` pool must be module-scoped and reused, not created per request —
  connection exhaustion is the standard failure mode here.

### Route inventory — PROVISIONAL

This is the table I need to fill in, seeded with what `taxiq_repo_audit.md`
attests to. **Everything here is inferred from the audit, not from reading
`server.js`.** I need Codebase B before this is trustworthy.

| Express route (attested) | Target | Collision with A | Notes |
|---|---|---|---|
| `GET /api/questions` | `src/app/api/questions/route.ts` | none | Must land with the D9/CRITICAL-1 fix: auth-gated, `is_correct` never in an unauthenticated payload |
| `POST /api/attempts` | `src/app/api/attempts/route.ts` | none | Port the transaction as-is; add the HIGH-3 dedup/membership validation during the port |
| Auth routes (login/register, JWT 7d, bcrypt) | `src/app/api/auth/*` | **Yes** — replaces `AuthPageClient.tsx` `MOCK_CREDENTIALS` | Switch to `httpOnly` cookie while porting |
| `GET /api/tax-rates?country=RW` (proposed, not built) | `src/app/api/tax-rates/route.ts` | none | Build new in Phase 2; it is the precondition for D1/D2/D10 |
| `GET /blog/:slug` (SSR + Article JSON-LD) | `src/app/blog/[slug]/page.tsx` | none | A has no blog. Phase 10 depends on this — port, do not rebuild |
| `GET /exam-prep`, `GET /faq` (SSR) | A already has `/learning-exam-prep-hub`, `FaqsSection` | **Yes** | Decide: keep B's SEO-shaped pages as separate marketing routes, or fold into A's and add metadata |
| `GET /sitemap.xml` | `src/app/sitemap.ts` | none | A has no sitemap |
| Super-admin + audit-event routes | `src/app/api/admin/*` | **Yes** — A has `/super-admin` (1,053 lines) and `/admin-insights`, both mock-only | Largest reconciliation surface; needs B's route list |
| Blog admin / migrations | TBD | ? | Unknown until I see `server.js` |
| `express.static(publicRoot)` | **delete** | — | This *is* CRITICAL 2. Next serves `public/` only; the leak closes by construction |

**Two things I want to check in B specifically:** the `DB_DRIVER=local` JSON-file
driver (drop it, or keep it as a dev fixture? it is why CRITICAL 1 never
reproduced locally), and whether `assertProductionSafety()` can carry over — the
audit rates it as genuinely good practice and I would keep it as a startup check.

### What I need from you

**Send me Codebase B** (repo or zip). Specifically `src/server.js`,
`taxiq_database_schema.sql`, the super-admin and blog migrations, and
`package.json`. Until then the inventory above is a hypothesis.

---

## (b) Mock → MySQL reconciliation

**`docs/DATA-CONTRACT.md` already does this and is the canonical table.** I am not
duplicating it. What follows is the delta: corrections and additions from reading
the actual code, which the contract was written before or without.

### Completeness verdict (self-review found a miscount everyone inherited)

The brief, `DATA-CONTRACT.md`, and my own Phase 1 draft all refer to "**17** mock
types". **That number is wrong.** Counting the actual file (`grep -c "export
interface Mock"`):

- The **TABLE MAP comment lists 18 entries**, not 17 — each mapping to a distinct
  target table, so **no two map entries collide on one table** (the completeness
  test the brief asked for passes *within* the map).
- The **file defines 19 `Mock*` interfaces**. The 19th, `MockFirmAnalyticsMonth`
  (`mockData.ts:564` → `firm_analytics_monthly`), **is not in the TABLE MAP at
  all.** So one data-bearing type would be silently dropped by anyone migrating
  straight from the map. (This is D20; I had flagged the omission, but had not
  caught that it makes the canonical "17" a double undercount.)
- Two map names do not match their interfaces: map `MockToolAccess` → interface
  `MockFirmToolAccess`; map `MockNotification` → interface
  `MockNotificationPreferences`.
- Reconciled to B's real schema, two types legitimately collapse onto existing
  tables **with stated reasons**: `MockQuizSession` → `attempts` (+`attempt_answers`),
  `MockPaperProgress` → `user_progress`. Those are intentional, not accidental
  collisions.

**Bottom line:** the map is internally collision-free but is neither complete (19
types, 18 mapped) nor correctly named. Treat `DATA-CONTRACT.md` + the delta below as
canonical, and **delete the TABLE MAP comment in Phase 2** rather than fixing it —
maintaining two maps is what let "17" go unchallenged this long.

Naming decisions the contract already settles, which I confirm and adopt:
mock `users` → **`app_users`** (B's name wins); mock `quiz_sessions` → reconcile
into B's **`attempts`** + `attempt_answers`, do not create a parallel table;
mock `paper_progress` → reconcile into B's **`user_progress`**; mock `papers` →
B's **`paper_areas`**.

### Delta table — corrections to DATA-CONTRACT.md

| Mock type | Target table | Exists in B? | Action | Δ vs DATA-CONTRACT.md |
|---|---|---|---|---|
| *(none — missing entity)* | `firms` | No | **create** | **NEW.** Seven interfaces declare `firm_id → firms.id` but no `MockFirm` exists and the contract never maps it. Needs name, plan, seat limit, billing owner. See D19 |
| `MockFirmAnalyticsMonth` | `firm_analytics_monthly` | No | create | **NEW.** Present at `mockData.ts:564`, absent from both the TABLE MAP and the contract. See D20 |
| `MockSubscription` | `subscriptions` | No | create | Contract is right (`owner_type`, `plan`). Flagging that the **mock is `price_per_seat_usd`** — a per-seat USD model that does not exist in the product. Billing UI must be rewritten, not remapped. See D11 |
| `MockInvoice` | `invoices` | No | create | Contract's `amount_rwf INT` is correct; the mock ships `amount_usd: 380.00` (float, USD). Contract wins |
| `MockPaymentMethod` | `payment_methods` | No | create | Contract's `provider (mtn/airtel)`, `masked_phone` is correct; the mock models a Visa card with `last_four: '4242'`. Contract wins — **confirm mobile-money-only so the card UI can be deleted** |
| `MockTopTool` | `admin_top_tools` | No | create | Add: must key on `tool_code`, and **must not carry its own category** — `MockTopTool.tool_category` uses a 6-value taxonomy that shares no value with `tools.ts`'s 9 categories. See D17 |
| `MockToolUsage` | `tool_usage` | No | create | Add: `tool_code` cannot be `tools.code` alone. `'tool-tax-calculator'` is one catalog row covering 7 sub-tabs, so per-tool usage is unattributable. Needs `tool_variants`, or sub-tabs promoted to rows. **Blocking decision for Phase 2.** See D18 |
| `MockCalcHistory` | `calculator_history` | No | create | Contract already has `rate_set_version` — good, that is what makes a stored calculation auditable when rates change |
| Constants block | `platform_config` | No | create | Confirmed: `ICPAR_PASS_RATE_BENCHMARK`, `CPD_ANNUAL_REQUIRED`, `CPD_STRUCTURED_MIN`, `ICPAR_DEC_EXAM_DATE`, **and `FIRM_TOTAL_SEATS = 20`** — the last belongs on `firms`, not global config |
| `src/data/tools.ts` | `tools` | No | create | Confirmed 56 rows, 9 categories, gates free 35 / pack 8 / firm 8 / premium 5. One `packPrice: 4000` is off the allowed ladder — see D12 |

### Additional reconciliation notes

- **Delete the TABLE MAP comment** (`mockData.ts:11-31`) in Phase 2. It is already
  wrong in four ways (D20) and having two maps guarantees drift. One canonical
  contract, in `docs/`.
- **`is_at_risk` (`MockCpdRecord`) is a computed column** — documented as
  `hours_completed < hours_required * 0.5`. Compute in a view or at read time;
  do not store a denormalised boolean that can disagree with its inputs.
- **Denormalised display fields** are pervasive: `tool_name`, `tool_category`,
  `paper_name`, `sent_by_name`, `avatar_initials`. Fine as mock props, but each is
  a decision at migration time: join, or accept staleness. Recommend joining for
  everything except `avatar_initials`.
- **What I still need B's DDL for:** whether `attempts` can express
  `MockQuizSession.pass_rate_benchmark` and `paper_code`/`paper_name` without a new
  column; whether `user_progress` has a `status` enum matching
  `passed | in-progress | not-started`; and whether `app_users` already has the
  `persona` / `firm_id` / `is_admin` columns the contract wants added.

---

## (c) Rendering strategy

### Correcting the premise

The brief says 65 of 87 components are `'use client'` and that this "blocks SSR".
Two corrections, because the real situation is much better than that and the real
problem is narrower.

**First: `'use client'` does not block SSR.** App Router client components are
still server-rendered to HTML on the first request. What `'use client'` actually
costs you is (i) you cannot export `metadata` or `generateMetadata` from that file,
(ii) you cannot `await` server data in it, and (iii) anything rendered inside
`useEffect` is absent from the HTML a crawler sees. For Phase 10 SEO, (i) and (iii)
are what matter — not SSR per se.

**Second: the page shells are mostly already server components.** I checked all 17
entry files. **14 of 17 are server components** that delegate to a
`*Client.tsx` island — the correct pattern, already in place. Only three pages
carry the directive themselves:

- `src/app/page.tsx` — **the homepage**, the one route where this matters most
- `src/app/super-admin/page.tsx`
- `src/app/user-preferences/page.tsx`

And `/tool-catalog/[toolId]` is already a proper async server component with
`generateStaticParams()` over all 56 tools — 56 static tool pages are available today.

So there is no large refactor here. There is one high-value one-line change and a
metadata gap.

### The actual gaps

| Gap | Evidence |
|---|---|
| Homepage cannot have SEO metadata | `page.tsx:1` is `'use client'`. **It uses no hooks, no state, no browser APIs** — pure JSX over two local arrays. The directive is unnecessary; every interactive child already carries its own. Delete line 1 → `/` becomes a server component and `export const metadata` works. See D13 |
| 11 of 17 routes have no `metadata` | Only `/account`, `/admin-insights`, `/firm-management`, `/firm-subscription` and the root layout export it |
| No `sitemap.ts`, no `robots.ts`, no JSON-LD | Nothing in `src/app/`. B **already had** SSR blog pages with Article JSON-LD and a sitemap (`taxiq_repo_audit.md`, "GOOD"). Port it |
| No `revalidate` / ISR anywhere | Phase 10 articles need it |

### Route classification

**Must be server-rendered** (marketing and SEO surface — metadata, JSON-LD, ISR):

| Route | Today | Action |
|---|---|---|
| `/` | client | Drop `'use client'`; add `metadata` + Organization JSON-LD. **Highest value, lowest cost change in the codebase** |
| `/tool-catalog` | server ✓ | Add `metadata` only |
| `/tool-catalog/[toolId]` | server + `generateStaticParams` ✓ | Add `generateMetadata` per tool → 56 indexable pages |
| `/blog/*` | does not exist | Port from B with Article JSON-LD |
| `/learning-exam-prep-hub` | server ✓ | Add `metadata`. Reconcile with B's `/exam-prep` |
| FAQ surface | `FaqsSection` inside client `/` | Add FAQPage JSON-LD once `/` is a server component |
| `/upgrade` | server ✓ | Add `metadata`. Pricing page — should be indexable |
| `/sign-up-login-screen` | server ✓ | `metadata` with `robots: noindex` |

**Can stay client-heavy** (authenticated, interactive, nothing to index):

| Route | Why |
|---|---|
| `/tool-interface-screen` | Live calculators — genuinely interactive |
| `/user-dashboard` | Per-user, `noindex` |
| `/profile`, `/account`, `/user-preferences` | Forms, per-user |
| `/firm-dashboard`, `/firm-management`, `/firm-subscription` | Authenticated firm surface |
| `/admin-insights`, `/super-admin` | Authenticated admin; `noindex` |

**One caveat for Phase 2/3.** `SavedToolsWidget`, `RecentToolsWidget` and
`TrendingToolsWidget` render from `localStorage` (`cpa_saved_tools`,
`cpa_recent_tools`), so they produce **empty HTML on the server** and pop in after
hydration. They sit high on the homepage. They must keep `'use client'`, and they
need skeleton states rather than nothing — otherwise making `/` a server component
converts a hydration flash into visible layout shift. When these move to
`tool_usage` in the database they can become server-rendered properly.

### Not doing now

No component refactoring in this phase, per the rules. The `'use client'` audit
above is the plan; the edits belong in Phase 2 (config/metadata) and Phase 3 (the
widgets, once they are DB-backed).

---

## (d) Hostinger constraints

Checked against Hostinger's own documentation on 2026-07-30. **Self-review
correction to the Phase 1 tally:** the draft claimed "5 verified, 4 unverified".
Re-reading each source against what it *actually says* (versus what I inferred),
the honest tally is **3 directly verified · 3 inferred-or-partial · 4+ unverified.**
Three claims I had marked VERIFIED were downgraded because the source did not state
them — it let me infer them. The corrected downgrades:

- **ISR: VERIFIED → PARTIAL.** The source is a *marketing* page claiming ISR "works
  as expected". But ISR's runtime cache lives on the local filesystem — the exact
  thing marked UNVERIFIED two rows down. A marketing claim that ISR works cannot
  overrule the fact that its persistence mechanism is unconfirmed. SSR and Route
  Handlers do not touch runtime disk, so they stay verified; ISR does, so it drops.
- **Env vars at build time: VERIFIED → INFERRED.** No source *states* env vars are
  injected before `npm run build`. I inferred it from "missing env vars cause build
  failures". Strong inference, but an inference.
- **Plan resources: VERIFIED → APPROXIMATE.** Sources conflict — the limits page
  says 4 GB / 4 cores / 100 sites; another listing says 3 GB / 2 cores / 50 sites /
  **5 web apps**. The "5 web apps" figure is the one that actually bears on the
  merge decision, and it came from a source I did not treat as authoritative.

I have not treated any unverified or inferred item as settled.

| Constraint | Finding | Status | Source | Impact if wrong |
|---|---|---|---|---|
| Next.js 15 App Router **SSR + Route Handlers** on Cloud Startup | Explicitly claimed: Node.js hosting "takes care of the build, runtime, and routing so SSR, ISR, and API routes work as expected." Next.js is a named framework; Cloud Startup is a supported plan. **Source is a marketing page, not a technical spec** — but SSR and Route Handlers need no persistent runtime disk, so the claim is low-risk for these two | **VERIFIED** | [Next.js hosting](https://www.hostinger.com/web-apps-hosting/nextjs-hosting), [Node.js hosting options](https://www.hostinger.com/support/node-js-hosting-options-at-hostinger/) | The entire merge strategy (a) is invalid — would force a static export and a separate API host |
| Next.js **ISR** specifically | Same marketing sentence claims ISR "works as expected". **Downgraded** because ISR's regenerated-page cache is written to the local filesystem at runtime — the same disk whose persistence is UNVERIFIED below. If runtime disk is ephemeral, ISR may silently regenerate every request instead of caching, or fail | **PARTIAL** | same as above | Phase 10 articles that rely on ISR may not cache. Mitigation: use on-demand revalidation or `dynamic` fetching until confirmed — do not build Phase 10 assuming on-disk ISR persists |
| Node.js versions selectable | **18.x, 20.x, 22.x, 24.x**. Docs also state the selected version should match `engines` in `package.json` — and this repo has no `engines` field (D14) | **VERIFIED** | [Deploy a Node.js Web App](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/) | Low. React 19 / Next 15.5 need ≥18.18; all four options qualify |
| Env vars: how set | Set in hPanel — import a `.env` or add manually; editable after deploy via *Settings & Redeploy → Environment variables*; **changes require a redeploy**. This part *is* stated | **VERIFIED** | [Add env vars](https://www.hostinger.com/support/how-to-add-environment-variables-during-node-js-application-deployment/), [Edit env vars](https://www.hostinger.com/support/how-to-edit-or-add-environment-variables-after-deployment/) | Low. Rotating a secret costs a redeploy |
| Env vars **available at build time** | **Downgraded from VERIFIED.** No source states env vars are present during `npm run build`. I inferred it from the build-failure guide listing "missing/incorrect environment variables" as a build-failure cause — which implies but does not confirm build-time injection. `NEXT_PUBLIC_*` inlining *requires* this, so it matters | **INFERRED** | [Build failures](https://www.hostinger.com/support/fix-failed-to-build-application-error-hostinger-node-js/) | Moderate. If env vars are runtime-only, every `NEXT_PUBLIC_*` value would be `undefined` in the client bundle. **Confirm before relying on any `NEXT_PUBLIC_*`** — put it in the support-questions list |
| Plan resources | **Sources conflict.** Limits page: 4 GB RAM / 4 CPU / 100 sites. A separate listing: 3 GB / 2 CPU / 50 sites / **5 web apps**. Take the floor: **≥3 GB, ≥2 cores, and multiple web apps allowed** | **APPROXIMATE** | [Hosting limits](https://www.hostinger.com/support/10717644-new-web-and-cloud-hosting-limits-at-hostinger/) (conflicts with other listings) | Moderate. Build headroom is tighter at 3 GB than at 4 (below). The "5 web apps" figure, if right, makes the two-website-entry fallback in (a) clearly available |
| App listens on port 3000 | Build-failure guide states the app must listen on 3000. Most managed hosts inject `PORT`; `next start` honours `PORT` and otherwise defaults to 3000 — so D3's fix (`next start`, no `-p`) is correct under either reading | **VERIFIED** (with a `PORT`-env nuance) | [Build failures](https://www.hostinger.com/support/fix-failed-to-build-application-error-hostinger-node-js/) | Low, now handled |
| **Does the filesystem persist across a redeploy?** | **Hostinger's documentation does not say.** I read the redeploy guide specifically for this and it covers only mechanics — it is silent on whether runtime-written files survive. Circumstantial evidence points to *no*: deploys rebuild from source, `node_modules` is reinstalled every time, and build output lands in a managed path (`/home/{user}/domains/{domain}/nodejs`) | **UNVERIFIED** | [Redeploy](https://www.hostinger.com/support/how-to-redeploy-a-node-js-application/) — silent | **Highest-value unknown in this document.** Gates any disk-backed Phase 7 design *and* the ISR row above (same disk). Separate sub-question: whether the disk is writable *at runtime at all*, distinct from whether writes survive a redeploy — both matter |
| Build memory / time limits | Not documented anywhere I could find. No stated heap cap, no `NODE_OPTIONS` guidance, no build timeout | **UNVERIFIED** | [Build failures](https://www.hostinger.com/support/fix-failed-to-build-application-error-hostinger-node-js/) — lists only config causes | Moderate. 4 GB total, ~5,200 lines of data modules and `generateStaticParams` over 56 tools. Probably fine; will not know until the first real build. `productionBrowserSourceMaps: true` in `next.config.mjs` inflates build memory and output size for no production benefit — recommend turning it off in Phase 2 |
| How many Node apps / web apps concurrently | Not documented per plan. One Node app per **website entry** is clear; the number of website entries running Node apps is not | **UNVERIFIED** | [Hosting limits](https://www.hostinger.com/support/10717644-new-web-and-cloud-hosting-limits-at-hostinger/) — does not break out web apps | Low, given (a) recommends one app. Matters only if we fall back to a separate API host |
| Entry-process limit (brief says 40) | Not found in Hostinger's published limits for Cloud Startup | **UNVERIFIED** | — | Low-moderate; a concurrency ceiling under load |
| MySQL 30-minute query timeout (per CLAUDE.md) | Asserted in the project constitution; I did not independently confirm it | **NOTED, not verified** | CLAUDE.md | Low. Relevant only to bulk seed imports — the 785-question seed should go in via phpMyAdmin, not the app |

### The filesystem question, and what I recommend regardless

**Stated plainly, as the review asked: any Phase 7 design that writes the generated
PDF to the local filesystem — whether to serve it later or to cache it — cannot be
designed safely today, and must not be built until Hostinger confirms both that the
runtime disk is writable and that writes survive a redeploy.** The failure mode is
the worst kind: a customer pays 2,000 RWF, gets a PDF, and the file vanishes on the
next deploy, or worse, the write fails silently at purchase time.

That does **not** mean Phase 7 is blocked — it means one specific storage approach
is off the table until verified. The fallback below sidesteps the unknown entirely,
so Phase 7 *can* proceed on it now. The distinction matters: I am not blocking the
phase, I am refusing the disk-backed version of it.

**Fallback design (recommended regardless of the answer): regenerate on demand from
stored inputs. Never persist the artefact.**

That means Phase 7 stores the *inputs and the rate-set version*, not the artefact:
`documents(user_id, tool_code, payment_id, kind, storage_ref, created_at)` — which
`DATA-CONTRACT.md` already specifies — plus the input JSON. Re-download re-renders
from those inputs at the pinned `RW-2026.1` rate version, so the PDF is always
reproducible and always internally consistent with the law as of purchase.

Why this over the alternatives:

| Option | Verdict |
|---|---|
| **Regenerate on demand** | **Recommended.** Immune to the unknown. No storage growth. Cheap: these are small documents. Bonus — pinning `rate_set_version` per document makes reissues auditable, which matters for a tax product |
| Object store (S3/B2/R2) | Correct in general, and the right answer if documents ever get large or slow to render. Adds a vendor, credentials and egress cost now. Keep as the escape hatch |
| MySQL BLOB | Works and survives redeploys, but bloats the database and its backups, and Hostinger-managed MySQL is not where you want multi-MB rows |
| Local filesystem | Rejected on an unverified assumption |

On the regenerate-on-demand design, Phase 7 does not need the filesystem answer to
start — but Phase 10 (ISR) and any future upload feature still do, so the question
stays on the critical list, it is just no longer a Phase 7 blocker.

### Ask Hostinger support these exact questions

1. "On Cloud Startup, when I redeploy a Node.js app, are files written by the
   application at runtime inside the app directory preserved, or is the directory
   replaced from the build? If they are not preserved, is there any writable path
   that survives redeploys? And is the app directory writable at runtime at all?"
2. "Are environment variables set in hPanel available during the build step
   (`npm run build`), or only at runtime? Specifically, will a `NEXT_PUBLIC_*`
   variable be inlined into the client bundle at build time?"
3. "Is there a memory limit or a time limit on the build step for a Node.js app?
   If a `next build` exceeds it, what is the error, and can I raise it via
   `NODE_OPTIONS=--max-old-space-size`?"
4. "How many Node.js applications can run concurrently on Cloud Startup, and does
   each require its own website entry?"
5. "What is the entry-process / concurrent-request limit on Cloud Startup for a
   Node.js app?"
6. "Is there a request timeout in front of the Node.js app? If so, how long?"
   *(Not in the brief — I am adding it. PDF generation and the 785-row seed import
   are both long-running, and a hidden 30- or 60-second proxy timeout would shape
   Phase 7.)*

---

## (f) Phase plan review — BLOCKED, but three sequencing points hold regardless

**I cannot review the plan because I have not seen it.** The brief refers to
"11 phases" and names only Phase 1 (this), Phase 7 (document packs) and Phase 10
(SEO articles). I am not going to invent Phases 2–6, 8, 9 and 11 and then critique
my own invention — that would be exactly the confident guess you asked me not to make.

**Please paste the phase list** and I will push back properly.

Three sequencing constraints I can assert now from the code, whatever the list says:

1. **The rates config must precede every calculator fix.** D1, D2, D10 and the five
   items in D21 are all "wrong number in a component". CLAUDE.md forbids fixing
   them in components — they must come from `tax_rate_sets` / `tax_rates` at
   `RW-2026.1`. So `tax_rate_sets` seeded + `GET /api/tax-rates` must land *before*
   any calculator work, or we hardcode twice. `taxiq_pilot_bank_seed.json` reportedly
   contains the `rates_config` for this, and `taxiq_bank_architecture.md` already
   puts it in Week 1. **This is the critical path item.**

2. **Server-side auth must precede gating, and gating must precede payments.**
   Chain: D15 (client-side tier check) → 8 pack + 8 firm + 5 premium tools cannot be
   sold until entitlement is enforced server-side → payments are pointless until
   then, because everything is already reachable. Any phase order that puts a payment
   integration before server-enforced entitlement is wrong.

3. **D9 must be fixed before the 785-question bank is wired in, not after.**
   `QuizZone.tsx` currently ships `correctIndex` in the client bundle for 10
   questions. Wire 785 questions into that same component and you have published the
   product for free. The `POST /api/questions/:id/check` endpoint has to exist
   *first*. Note that Codebase B has the identical bug from the other direction
   (`taxiq_repo_audit.md` CRITICAL 1 + 2), so the merged app must fix both leak paths
   in one pass — this is one work item, not two.

One scoping warning for whichever phase owns billing: D11 means the firm
subscription and account screens (`FirmSubscriptionClient.tsx` 464 lines,
`AccountManagementClient.tsx` 649 lines) are built against a per-seat USD card
model that contradicts the product's RWF pack + mobile money model. That is a UI
rewrite, not a data remapping. Budget accordingly.

---

## Config changes applied in this phase

Per the rules, config-level only. Three of the four you authorised:

| Item | Change | File |
|---|---|---|
| D3 | `"start": "next dev -p 4028"` → `"next start"` | `taxiq/package.json:44` |
| D5 | `.env` stripped of 10 dead placeholder keys; `.env`, `.env.local`, `.env.*.local` added to `.gitignore` | `taxiq/.env`, `taxiq/.gitignore` |
| D6 | `@netlify/plugin-nextjs` removed from `devDependencies` and from `rocketCritical` | `taxiq/package.json` |

**D4 deliberately not applied.** Flipping `ignoreBuildErrors` / `ignoreDuringBuilds`
to `false` is not zero-risk: `node_modules` is not installed here, so I could not
run `tsc --noEmit`, and there are visible signs of latent type errors. Run
`cd taxiq && npm install && npm run type-check` and I will flip it knowing the
consequence. See D4.
