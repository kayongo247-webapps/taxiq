# P0 Defect Register — Codebase A (Rocket.new frontend)

Phase 1 audit. Each item's **location and code behaviour** was confirmed by reading
the file named. Whether a given tax treatment is *legally* wrong is a separate
judgement, flagged as such (D10, D21) and never asserted from the code alone. Line
numbers are as of 2026-07-30.

Severity: **P0** = wrong tax/money/security output, or blocks deploy.
**P1** = user-visible wrong information, a data model that cannot be migrated, or a
config that makes deploys non-reproducible.
**P2** = cosmetic or hygiene.

Disposition: **FIXED** (done in this phase) · **PHASE n** · **DECIDE** (needs your call)
· **VERIFY** (I cannot rule on this without a source you hold).

---

## Summary

**Self-review corrected this table.** The Phase 1 draft's summary claimed 14 P0;
the register itself only ever listed 13 (`grep "^### D" | grep -c P0` = 13). The
count was wrong *and* three items were over-graded — D12 (a pricing decision), D13
(missing SEO metadata) and D14 (non-reproducible build) are none of them "wrong
output or blocked deploy" by the P0 definition above, so they are now P1. Corrected:

| | P0 | P1 | P2 | VERIFY |
|---|---|---|---|---|
| From your list (D1–D8) | 5 | 2 | 1 | — |
| Found in this audit (D9–D25) | 5 | 7 | 4 | 1 |
| **Total** | **10** | **9** | **5** | **1** |

The 10 P0s: D1, D2, D3, D4, D5, D7, D9, D10, D11, D15. Three are fixed (D3, D5,
plus D6 which is P1). Of the rest, most are queued for Phases 2–4 because they need
the rates config, the API, or a design decision first; two P0-adjacent items (D7
colours, and D14's Node version) need your input.

*(D7 is the weakest P0 — it is a revenue/UX-integrity failure, not a wrong computed
number. It stays P0 because a user who cannot tell free from paid is a monetisation
defect, but I want that caveat on the record.)*

---

## Your list — confirmed

### D1 · PAYE bands are the pre-2023 structure — P0 — PHASE 2
`src/app/tool-interface-screen/components/PayeCalculator.tsx:14-30`

Confirmed. `0% ≤30,000 / 20% 30,001–100,000 / 30% >100,000`.

Worse than reported in three ways:
- Line 37 labels it **"Rwanda 2026 progressive PAYE bands"** in the assumptions
  callout, so the output presents itself as verified 2026 law.
- Lines 136–139 render a "Rwanda PAYE Bands 2026" reference table with the wrong
  numbers plus explanatory tooltips ("No tax on the first RWF 30,000") — the app
  actively teaches the wrong bands.
- Line 164 gates an info message on `< 30000` as "below the RWF 30,000 tax-free
  threshold".

Magnitude: at a gross of RWF 450,000 (the default input), the wrong bands
overstate PAYE by roughly RWF 30,000/month. Every figure on that screen is wrong.

Why Phase 2, not now: the fix is not "change four numbers". Per CLAUDE.md these
bands must come from `tax_rate_sets` / `tax_rates` at version `RW-2026.1`, so the
correct fix requires the rates table and its API to exist. Patching the literals
now would create a second source of truth we then have to remove.

### D2 · RSSB rates wrong — P0 — PHASE 2
`PayeCalculator.tsx:7-8, 39-40, 148, 170, 172` · `PayrollRegister.tsx:21-22, 33-34`

Confirmed. Both files use employee 3% / employer 5%. Correct 2026: pension
6% + 6%, maternity 0.3% + 0.3%, occupational hazard 2% employer-only.

Both files also miss the 2025 reform: the contribution base must include the
transport allowance. Neither file models allowances at all, so this surfaces as a
missing input, not just a wrong rate.

Open question inside this defect — see **D21**: both files compute
`taxable = gross − rssb_employee`. Whether the employee pension contribution is
deductible before PAYE needs an RRA citation before we encode it. I am not
treating the current behaviour as either right or wrong.

### D3 · `start` script runs the dev server — P0 — **FIXED**
`package.json:44`

Confirmed: `"start": "next dev -p 4028"`. On Hostinger, `start` is what the
managed runtime executes, so production would have served an unoptimised dev
build with HMR on a port nothing routes to.

Fixed: now `"next start"`. Hostinger requires the app to listen on port 3000 and
`next start` defaults to 3000, so no `-p` flag is wanted. `serve` (which was
already `next start`) is now redundant — left in place, it is harmless.

### D4 · Build errors suppressed — P0 — **NOT FIXED, needs one verification step**
`next.config.mjs:8-14` — `typescript.ignoreBuildErrors` and
`eslint.ignoreDuringBuilds` both `true`.

Confirmed, and I deliberately did **not** flip these.

You listed this as zero-risk config. It is not, and this is the one place I want
to push back. Flipping both to `false` blind means the next deploy either builds
or hard-fails, and I have no way to know which: `node_modules` is not installed
in this checkout, so I could not run `tsc --noEmit`. The codebase has visible
signs of latent type errors — `user_id: null as unknown as string`
(`mockData.ts:303`), pervasive optional chaining on non-optional literals
(`PRICING?.map`), and 21k lines that have never been type-checked in CI.

Run this, then we flip it with knowledge:

```bash
cd taxiq && npm install && npm run type-check
```

If it comes back clean, flipping both flags is genuinely free and I will do it.
If it comes back with errors, the count decides whether we fix them in Phase 2 or
stage the flip (TypeScript first, ESLint later). Either way it must be `false`
before we ship real tax logic — a suppressed type error in a calculator is a
wrong number in front of an accountant.

### D5 · `.env` ships dead placeholder keys — P0 — **FIXED**
`.env` (all 10 keys) · `.gitignore`

Confirmed, and the real problem is one layer down: **`.gitignore` did not ignore
`.env`.** With Hostinger deploying via GitHub connect, that file was on a path to
being committed. Today it holds only placeholders, so nothing has leaked — but the
mechanism that would leak a real key was in place, which violates CLAUDE.md
("Secrets only in hPanel environment variables. Never committed.").

I also verified that **not one** of the 10 variables is referenced anywhere:
`grep -rn "process\.env\." src/` returns a single hit, `DIST_DIR` in
`next.config.mjs:6`, which is not in `.env` at all. The file was entirely dead.

Fixed: `.env` reduced to a comment block, and `.env`, `.env.local`,
`.env.*.local` added to `.gitignore`.

### D6 · `@netlify/plugin-nextjs` — P1 — **FIXED**
`package.json:68` and the `rocketCritical.devDependencies` list

Confirmed. Removed from both places. It was never referenced by
`next.config.mjs`; Netlify was Rocket.new's assumed target, not ours.

Related, not fixed: `@dhiwise/component-tagger` (`package.json:52`) is a
Rocket.new build-time tagger that is likewise never referenced in
`next.config.mjs`, yet is listed as `rocketCritical`. It is dead weight on every
`npm install` during deploy. The whole `rocketCritical` block (`package.json:5-40`)
is inert metadata for Rocket's own tooling and is not a valid npm field. Recommend
deleting the block and that dependency in Phase 2 — grouping it with D6 now would
mean shipping an unverified dependency removal.

### D7 · Gate badges are visually identical — P0 — PHASE 3
`src/styles/tailwind.css:27-32, 51-56, 143-162` · `src/components/GateBadge.tsx`

Confirmed and worse than reported. It is not two badges, it is **three**.
`--success`, `--premium`, `--free` are all `#A3E635`, and `.badge-free`,
`.badge-premium`, `.badge-pack` are byte-identical in background
(`rgba(163,230,53,0.12)`) and border (`rgba(163,230,53,0.25)`), with text colours
that all resolve to `#A3E635`. FREE, PREMIUM and PACK render as the same lime pill,
distinguished only by their label text.

Only `--firm` (`#A78BFA`, violet) and `coming-soon` (muted grey) are distinct.

This is a revenue defect, not a style nit: 35 free tools, 8 pack, 5 premium and
8 firm tools sit in one catalog grid, and the badge is the only signal of which is
which. A user cannot see what costs money.

Root cause is systemic: `--primary` and `--secondary` are also both `#A3E635`, and
`.bg-teal-gradient`, `.bg-amber-gradient` and `.text-gradient-teal` are all the
same lime gradient. The palette was collapsed onto one hue by find-replace, so
every semantic colour token now lies. Fixing GateBadge alone would leave the same
trap for the next component.

**I need a reference from you before this can be fixed** — see the questions at
the end. Picking three new hues myself would be guessing at your brand.

### D8 · Emoji used as tool icons — P2 — DECIDE
`src/data/tools.ts` (all 56 tools) · `GateBadge.tsx:29, 22` (🏢 and ★)

Confirmed. Every tool carries an emoji `icon` field; `@heroicons/react` is already
a dependency and used in 46 files, and `lucide-react` is also installed.

Emoji render differently on Windows, Android and iOS, do not inherit `currentColor`,
and cannot be sized reliably against text. On a professional tool aimed at
practising accountants they also set a tone that may not be what you want.

This is a decision, not a defect: three options are keep as-is (zero cost),
map all 56 to Heroicons (one afternoon, needs `icon_name` in the `tools` table per
DATA-CONTRACT.md — which already anticipates this), or commission a custom set.
Note that the DATA-CONTRACT already specifies `icon_name`, implying the migration
away from emoji was already planned.

---

## Found in this audit

### D9 · Correct quiz answers ship in the client bundle — P0 SECURITY — PHASE 4
`src/app/learning-exam-prep-hub/components/QuizZone.tsx:1-133, 183`

`QuizZone.tsx` is a `'use client'` component holding `FREE_QUESTIONS`, an array of
10 questions each with `correctIndex` and `explanation`, and it grades in the
browser: `const isCorrect = userAnswer === q.correctIndex` (line 183).

This is a direct violation of CLAUDE.md's first security rule. The answers are in
the static JS bundle, readable by anyone with devtools, with no request to a server
at any point.

It is the same class of bug as CRITICAL 1 in `docs/taxiq_repo_audit.md` — where
Codebase B leaked the entire 785-question bank as a static file — arrived at from
the opposite direction. **Both codebases independently ship answers to the client.**
That makes this an architectural requirement, not a bug fix: the merged app needs a
`POST /api/questions/:id/check` endpoint (already proposed in that audit) and
`correctIndex` must never appear in a payload before the user answers.

Flagging now because Phase 4 will wire the 785-question bank into this component.
If it is wired without changing the grading model, we ship the whole product for free.

### D10 · CIT calculator invents a 20% SME rate — P0 DOMAIN — PHASE 2
`src/app/tool-interface-screen/components/CitCalculator.tsx:7, 39-40`

```js
const isSmeTurnover = turnoverNum < 400000000;
const effectiveRate = isSme || isSmeTurnover ? 0.20 : 0.28;
```

The 28% standard rate is right. The "SME rate 20% for turnover < RWF 400M" is the
problem. **I am flagging this as unverified-and-contradicting-the-constitution, not
asserting from my own authority that Rwanda has no such rule** — I hold no RRA
source either way (self-review note: the Phase 1 draft called it "invented", which
overstates what I can prove). What I *can* say: it is not in CLAUDE.md's verified
facts, and it contradicts them — CLAUDE.md's reduced CIT rates (20% / 25%) attach to
**newly listed companies** (≥40% / ≥30% public float) for 5 years, and the small
business regime there is a 3% lump sum on turnover for RWF 12M–20M, not a reduced
CIT rate. So a 20%-at-400M-turnover rule is at minimum unsupported by the project's
own source of truth, and needs an RRA citation before it can stay.

Why this is still P0 regardless of that citation — and this part *is* confirmed from
the code, not a legal judgement: the default form state (`turnover: 200000000`)
trips the threshold, so **the calculator opens showing 20% for a company the
constitution says owes 28%**, understating CIT by 8 points on the default. Even if
some SME relief exists, applying it silently by default with no user opt-in is wrong.

The same rule appears in `QuizZone.tsx:35` as the explanation to a question about
Law 051/2023: "SMEs with turnover below RWF 400 million may qualify for a reduced
rate of 20%." One root claim, two surfaces, and one of them is an exam-prep
explanation a candidate would carry into the exam — which is why it needs an RRA
ruling in the D21 pass, not a silent code patch.

Line 8's claim that "15% applies to companies in Special Economic Zones" also needs
an RRA citation; Rwanda's preferential 15% attaches to specified priority sectors
under the investment code, which is not the same framing. Grouping under **D21**.

### D11 · Billing model is USD and floating point — P0 MONEY — PHASE 5
`src/data/mockData.ts:372, 383-399, 404-424, 429-455`

- `MockSubscription.price_per_seat_usd: number` → `19`
- `MockInvoice.amount_usd: number` → `380.00`, `285.00`
- `MockPaymentMethod` models a **Visa card**: `card_type`, `last_four: '4242'`,
  `expiry_month`, `expiry_year`

Three separate CLAUDE.md violations: currency is USD not RWF, amounts are floats
not integers, and the pricing model is per-seat ($19/seat/month) — which does not
exist in the product. Real prices are packs at 1,000/2,000/2,500/3,000 RWF and
subscriptions at Candidate 5,000/mo, Professional 15,000/yr.

`docs/DATA-CONTRACT.md` already has this right (`invoices.amount_rwf` **INT**,
`payment_methods.provider (mtn/airtel)`, `masked_phone`). So the contract and the
mock disagree, and **the contract is correct**. The risk is that
`FirmSubscriptionClient.tsx` (464 lines) and `AccountManagementClient.tsx` (649
lines) are already built against the mock's shape, so Phase 5 is a UI rewrite of
the billing screens, not a data swap. Worth scoping now rather than discovering
in Phase 5.

Related decision: the homepage promises "MTN MoMo or Airtel Money"
(`page.tsx:103`) while the mock models a card. Confirming mobile money as the only
rail lets us delete the card UI rather than maintain both.

### D12 · A pack is priced at RWF 4,000 — P1 MONEY — DECIDE
*(Downgraded from P0 in self-review: an off-ladder price is a spec/pricing decision,
not a wrong computed charge. It still violates the fixed ladder in CLAUDE.md, so it
must be resolved — but it is not "wrong output or blocked deploy".)*
`src/data/tools.ts:124` (`tool-tax-filing-pack`)

Pack prices in the file are 1,000 ×1, 2,000 ×3, 2,500 ×2, 3,000 ×1, **4,000 ×1**.
CLAUDE.md fixes the ladder at 1,000 / 2,000 / 2,500 / 3,000. The Tax Filing Pack
Builder at 4,000 is off-ladder.

Either the ladder gains a 4,000 rung or this tool drops to 3,000. Your call — I am
not silently rounding a price.

Note the homepage compounds it: `page.tsx:57` advertises "RWF 1k–4k", so the 4,000
outlier is already in customer-facing copy.

### D13 · The homepage cannot have its own SEO metadata — P1 — PHASE 10 (prep in 2)
*(Downgraded from P0 in self-review: missing metadata is neither wrong output nor a
blocked deploy. It is high-value for the Phase 10 SEO goal, and the fix is nearly
free, but it is a P1.)*
`src/app/page.tsx:1`

`/` is marked `'use client'`, and Next.js forbids exporting `metadata` from a
client module. So the single most important page for organic search inherits only
the root layout's generic title and has no page-specific description, canonical,
or Open Graph tags. There is also no `sitemap.ts`, no `robots.ts`, and no JSON-LD
anywhere in `src/app/`.

The good news, and it corrects the premise in the brief: **the fix is nearly free.**
`HomePage` uses no hooks, no state and no browser APIs — it is pure JSX over two
local constant arrays (`GAP_ITEMS`, `PRICING`). The `'use client'` directive is
unnecessary; every child that needs interactivity already carries its own. Deleting
line 1 makes `/` a server component and unlocks `export const metadata`.

Detail for Phase 10: `docs/taxiq_repo_audit.md` records that Codebase B **already
had** server-rendered SEO pages with Article JSON-LD and a sitemap, listed under
"GOOD — keep doing this". That capability must be ported, not rebuilt.

### D14 · `package-lock.json` is gitignored — P1 DEPLOY — DECIDE (recommend fix)
*(Downgraded from P0 in self-review: a missing lockfile does not block deploy —
deploys succeed, just non-reproducibly. It is a latent reproducibility risk, which
the revised P1 definition now covers explicitly.)*
`.gitignore:3`

Hostinger runs `npm install` automatically on every deploy. With no lockfile in
the repo, each deploy resolves dependency ranges fresh — `^15.2.4`, `^19`, `^2.15.2`
and 20 more carets. Two deploys of identical source can produce different
`node_modules`, which means a build that works today can break on a redeploy you
did not change anything for, and it is unreproducible by construction.

The 309KB lockfile exists locally but will never reach the repo. There is also no
`engines` field, and Hostinger's own build-failure guide says the selected Node
version should match `engines` in `package.json` — so the runtime version is
unpinned too.

Recommend: delete the `package-lock.json` line from `.gitignore`, commit the
lockfile, add `"engines": { "node": "22.x" }`. I have not done this because it is a
deliberate change to your deploy inputs, not a config typo — and the Node version
is yours to choose from 18.x / 20.x / 22.x / 24.x.

### D15 · Access control is client-side and trivially spoofable — P0 SECURITY — PHASE 3
`src/lib/useAccessControl.ts:34-50` · `AuthPageClient.tsx:17-20, 61-66`

You flagged this in the brief background; registering it so it has an ID.

`useAccessControl` reads `localStorage['taxiq_user']` and derives the tier from it.
`localStorage.setItem('taxiq_user', '{"role":"firm"}')` in any console grants every
firm and premium tool. Login compares against `MOCK_CREDENTIALS`, three
hardcoded email/password pairs in the client bundle (`Student2026!`,
`Practitioner2026!`, `FirmAdmin2026!`), and the UI has click-to-fill buttons for them
(line 279).

For Phase 3 the load-bearing point is: gating must be enforced server-side at the
data boundary, not in a hook. `canAccess()` may stay for showing and hiding UI, but
a locked tool's *content* must never reach an unentitled client — same principle
as D9. Note also that Codebase B already has real JWT auth with bcrypt, so this
is a deletion, not a build.

### D16 · Stale counts and wrong prices in customer-facing copy — P1 — PHASE 2
- `src/app/tool-catalog/page.tsx:11` — "47 tools across 10 categories"
- `src/app/tool-catalog/components/ToolCatalogClient.tsx:60` — "Search 47 tools…"
- `src/app/page.tsx:69` — "All 47 tools"
- `src/app/page.tsx:57` — "RWF 1k–4k"
- `src/app/page.tsx:71` — Premium priced as "Custom"

Ground truth from `tools.ts`: **56 tools across 9 categories** (Calculate 9, Firm
Compliance 8, Exam Prep 8, CPD & License 7, Analyze 7, Getting Started 6,
Reference 5, Plan & Calendar 3, Learn 3) with gates free 35 / pack 8 / firm 8 /
premium 5. All of your brief's numbers check out; the app's own copy does not.

"Premium — Custom" contradicts CLAUDE.md's fixed 5,000/mo and 15,000/yr. Quoting
"Custom" to a candidate who could self-serve at 5,000 RWF loses the sale.

Fix properly by deriving counts from `ALL_TOOLS.length` and the category set rather
than retyping numbers, so this cannot drift again.

### D17 · Two incompatible tool-category taxonomies — P1 DATA — PHASE 2
`src/data/mockData.ts:49` vs `src/data/tools.ts`

`mockData.ts` declares `ToolCategory = 'Calculator' | 'Quiz' | 'Learning' |
'Compliance' | 'Research' | 'Payroll'` (6 values) and `MOCK_TOP_TOOLS` uses it.
`tools.ts` uses the 9 categories above. They share **no** common value —
"Calculator" vs "Calculate", "Learning" vs "Learn".

Meanwhile `MockToolUsage.tool_category` is a loose `string` carrying `'Calculate'`,
and `MockFirmToolAccess.tool_category` carries yet a third set (`'Tax'`,
`'Payroll'`, `'Research'`, `'Compliance'`, `'Learning'`).

Consequence for the migration: admin analytics and the tool catalog cannot be
joined on category. One canonical list belongs in the `tools` table, and
`admin_top_tools` should reference `tool_code`, never carry its own category string.

### D18 · `tool_id` is not unique per tool — P1 DATA — PHASE 2
`src/data/mockData.ts:201-206, 223-229, 351-359, 550-558`

`'tool-tax-calculator'` is used as the `tool_id` for PAYE, VAT, CIT **and** WHT
across `MOCK_RECENT_TOOL_USAGE`, `MOCK_CALC_HISTORY`, `MOCK_FIRM_TOOL_ACCESS` and
`MOCK_TOP_TOOLS`. `'tool-learning-modules'` similarly covers Quiz Zone, Study
Materials and Mock Exams.

This is faithful to `tools.ts`, where `tool-tax-calculator` is genuinely one
catalog entry with "7 sub-tabs: PAYE, VAT, CIT, WHT, PIT, Payslip, Provisional
CIT" (`tools.ts:86`). So the data is not wrong — the model is ambiguous: the
catalog's unit is a *tool*, but usage tracking, per-tool firm access and top-tools
analytics all need the *sub-tool*. `admin_top_tools` already lists "PAYE
Calculator" and "VAT Calculator" as separate rows under one `tool_id`, which no
query can reproduce.

Decide in Phase 2 whether sub-tabs become first-class rows in `tools`
(56 → ~68 entries) or a `tool_variants` child table. Until then, per-tool usage
counts and firm-level tool toggles cannot be implemented correctly.

### D19 · `firms` is referenced but never defined — P1 DATA — PHASE 2
`src/data/mockData.ts:281, 313, 341, 367, 406, 434, 566`

Seven interfaces carry `firm_id` documented as `FK → firms.id`, but there is no
`MockFirm` type, no firm fixture, and no `firms` row in the file's own TABLE MAP.
`docs/DATA-CONTRACT.md` inherits the gap — it maps `firm_members`, `firm_invites`
and `firm_tool_access` but never `firms` itself.

Firm name, plan, seat limit and billing owner have nowhere to live, yet
`FirmManagementClient.tsx` (881 lines) and `FirmDashboardClient.tsx` (480 lines)
render all of them from hardcoded literals. `FIRM_TOTAL_SEATS = 20`
(`mockData.ts:599`) is the seat limit as a module constant.

Add `firms` to the schema in Phase 2.

### D20 · The TABLE MAP is already out of sync with its own file — P1 DATA — PHASE 2
`src/data/mockData.ts:11-31`

The map claims to be authoritative ("Field names, types, and relationships are
locked so Claude Code can generate migrations directly"). It is not:
- `MockFirmAnalyticsMonth` / `firm_analytics_monthly` (line 564) is absent from the map.
- The map says `MockToolAccess`; the interface is `MockFirmToolAccess`.
- The map says `MockNotification → notifications (user_preferences)` — three names
  for one thing; the interface is `MockNotificationPreferences`, and
  DATA-CONTRACT.md settles on `notification_preferences`.
- `firms` is missing (D19).
- The header says "SUPABASE-READY" and every comment names Supabase tables; the
  target is MySQL.

Treat `docs/DATA-CONTRACT.md` as canonical and delete the TABLE MAP comment in
Phase 2 rather than maintaining two drifting maps.

### D21 · Tax treatments I will not rule on without a source — VERIFY
Four items where the code may be right and I cannot prove it either way. None is
covered by CLAUDE.md's verified facts, so I am not "fixing" any of them.

| Item | Location | What the code does | What I need |
|---|---|---|---|
| PAYE base | `PayeCalculator.tsx:9`, `PayrollRegister.tsx:23` | `taxable = gross − rssb_employee`, i.e. treats the employee pension contribution as deductible before PAYE | An RRA statement on whether the 6% employee pension contribution is deductible for PAYE. This changes every payroll figure, so it must be cited, not assumed. |
| Late-filing penalty | `PenaltyCalculator.tsx:42` | 10% of tax due, flat | My understanding is that Rwanda's late-filing/non-declaration penalty is a **fixed administrative fine tiered by turnover** (widely cited as 100,000 / 300,000 / 700,000 RWF), not a percentage of tax. If so this is a P0 and the calculator's whole input model is wrong (it needs turnover, not just tax). Needs the Law on Tax Procedures. |
| Late-payment interest | `PenaltyCalculator.tsx:43` | 1.5%/month | Needs the current MINECOFIN-set rate; the statutory basis is a published rate, not a fixed 1.5%. |
| CIT 15% preferential | `CitCalculator.tsx:8` | "applies to companies in Special Economic Zones" | Rwanda's 15% preferential rate attaches to specified priority sectors under the investment code. The SEZ framing may be wrong. |
| WHT coverage | `WhtCalculator.tsx:7-13` | 15% across 7 payment types, 10% if treaty | The 15% types look right, but the 3% public-tender and 5% import WHT regimes are absent entirely. Incomplete rather than wrong — confirm scope. |

All five belong in `tax_rate_sets` / `RW-2026.1` once sourced. Recommend they go
into the same RRA verification pass as D1/D2/D10 so we cite once and encode once.

### D22 · There is no light theme — P2 — PHASE 3
`src/styles/tailwind.css:7-33` and `35-57`

`:root` and `.dark` define **identical** values — same background `#0A0A0A`, same
foreground, same everything. `tailwind.config.js:6` sets `darkMode: 'class'`, and
four components read/write a `taxiq-dark-mode` localStorage key, so there is a
working toggle wired to a theme that does not differ. Toggling does nothing visible.

Either build a real light palette or remove the toggle. Given the audience —
accountants reading numbers in daylight offices — I would build the light theme,
but that is a design call and it pairs naturally with the D7 palette work.

### D23 · Three localStorage naming conventions — P2 — PHASE 3
`taxiq_user`, `taxiq-dark-mode`, `taxiq-country`, `taxiq-user-preferences`,
`cpa_saved_tools`, `cpa_recent_tools` — snake, kebab, and a `cpa_` prefix from an
earlier product name.

Cosmetic today, but four of these six become server-persisted rows in Phase 3
(`user_preferences`, `tool_usage`, saved tools). Worth settling the key names in
the same pass that migrates them, so the migration reads cleanly.

### D24 · Duplicate `UserRole` definition — P2 — PHASE 2
`src/lib/useAccessControl.ts:4` and `src/data/mockData.ts:36` both export
`type UserRole = 'free' | 'student' | 'practitioner' | 'firm'`. Identical today;
two places to forget tomorrow. One canonical definition when the types move
server-side.

### D25 · Fabricated data rendered as real analytics — P2 — PHASE 6
`PayeCalculator.tsx:68-74` · `PayrollRegister.tsx:65-71` · `CitCalculator.tsx:49-55`
and the other calculators.

Every calculator draws a 6-period trend chart by multiplying the single current
input by an invented ramp — e.g. `value: Math.round(profitNum * (0.7 + i * 0.08) *
effectiveRate)` labelled with real years 2021–2026, and monthly PAYE "history"
generated as `monthlyGross * (1 + (i - 2.5) * 0.02)`.

These are labelled as periods and years and look like the user's own history. They
are noise. Harmless in a mock, but an accountant could screenshot a fabricated
6-year CIT trend into a client file. Either wire them to `calculator_history` (real
past runs) or delete them. Flagging now so nobody mistakes them for a working
feature to preserve.

---

## Two decisions I need from you

1. **D7 — gate badge colours.** Send a screenshot of the catalog as you want it
   read, or name three hues for FREE / PACK / PREMIUM (FIRM is already violet
   `#A78BFA`). Related: is the collapsed lime palette intentional brand, or
   find-replace damage to be undone? That answer scopes D7 and D22 together.
2. **D12 — the RWF 4,000 pack.** Extend the ladder to include 4,000, or drop
   Tax Filing Pack Builder to 3,000?

And one recommendation to approve: **D14**, commit the lockfile and pin
`engines.node`. Tell me which Node version (18/20/22/24 are selectable; I suggest
22.x) and I will make that change.
