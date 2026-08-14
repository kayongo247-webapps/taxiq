# SEO — TaxIQ Africa, Phase 10

Date: 2026-08-09 · Six articles, the structured-data layer, and the technical
SEO scaffolding that ships around them.

---

## 0. A correction made before any of this was written

While pulling the verified RW-2026.1 figures to check article accuracy against
them, three **live, currently-shipping** content bugs turned up that directly
contradicted CLAUDE.md's own non-negotiable facts:

- `AnnouncementBanner.tsx`'s ticker read "PAYE bands unchanged for 2026 — 0%,
  20%, 30%" — the exact pre-2023 structure CLAUDE.md says must never appear —
  and "RSSB employer contribution: 5% — employee: 3%" (real: 6%/6%).
- `toolDetailData.ts` stated Rwanda's CIT as "30% standard rate" in the Tax
  Calculator's own documentation, and a scenario walkthrough said "Rwanda: CIT
  30%, effective rate 28% (with incentives)" — inverting the actual fact
  (28% *is* the standard rate, not an incentive-only exception).
- `tutorialData.ts`'s PAYE Calculator and Payroll Register tutorials — the
  in-app walkthroughs shown when a user clicks "Tutorial & Guide" — taught the
  old three-band structure with worked examples computed on the wrong bands,
  the wrong RSSB percentages, and a taxable-base methodology (gross minus
  RSSB) that doesn't match how `computePAYE()` actually works (`basis:
  'gross'` — RSSB does not reduce the PAYE base under RW-2026.1).

All four files fixed and re-typechecked before writing article 3 ("PAYE in
Rwanda 2026") or article 6 ("Rwanda's Corporate Tax Is 28%, Not 30%") — an
article correcting a public myth would have been directly contradicted by the
app's own tutorial modal. See the session's earlier commit-equivalent edits;
not re-detailed here since it's a prerequisite fix, not part of the SEO layer
itself.

---

## 1. Platform primary keyword

**"CPA Rwanda"** — the site's core identity ("Every Tool for Your Accounting
Career") spans tax calculators and CPA/CAT exam prep, but the CPA-career
intent is what has real search volume and real commercial competition (course
providers, ICPAR itself, forums). The tax-tool side is served better by
per-tool longtails (below) than by chasing "Rwanda tax calculator" as a single
head term — that phrase is dominated by generic multi-country calculator
sites with no Rwanda specificity to lose to.

Three of six articles anchor to the CPA-career cluster (1, 2, 5); three anchor
to the practical-tax cluster (3, 4, 6). Each cluster reinforces the other
through internal links, so the site earns topical authority on "CPA Rwanda"
*and* "Rwanda tax" without the two competing against each other in the SERPs.

---

## 2. Per-article keyword map

No two articles target the same primary keyword or the same search intent —
checked pairwise below.

| # | Primary keyword | Longtails | Intent | Funnel link (tool) | Second link (article) |
|---|---|---|---|---|---|
| 1 | how to become a CPA in Rwanda | CPA Rwanda requirements 2026 · ICPAR entry requirements · CPA Rwanda without a degree · ICPAR registration documents · CPA Rwanda syllabus levels · how long does CPA take in Rwanda | Informational, top-of-funnel — deciding/starting the journey, wants the full roadmap | Pathway Planner | → #5 (CPA vs CAT) |
| 2 | ICPAR CPA fees | CPA Rwanda cost 2026 · ICPAR registration fee · CPA exam fees Rwanda · ICPAR annual subscription · cost of becoming a CPA in Rwanda · ICPAR exemption fee | Commercial investigation, mid-funnel — budgeting before committing | Fees Estimator | → #1 (How to Become a CPA) |
| 3 | PAYE Rwanda | PAYE calculator Rwanda 2026 · PAYE tax bands Rwanda · how to calculate PAYE in Rwanda · RSSB contribution rates 2026 · Rwanda PAYE bands 2026 · net salary calculator Rwanda | Practical/tool intent, plus correction-seeking (old bands still widely repeated) | Tax Calculator | → #4 (Tax Deadlines) |
| 4 | Rwanda tax deadlines 2026 | VAT filing deadline Rwanda · CIT declaration deadline · PAYE remittance date · RRA penalty for late filing · when is VAT due in Rwanda · Rwanda tax calendar 2026 | Urgent/practical, seasonal — close to a filing date, wants exact dates fast | Personalized Calendar | → #3 (PAYE Rwanda) |
| 5 | CPA vs CAT Rwanda | CAT Rwanda requirements · difference between CPA and CAT · ICPAR CAT qualification · CAT to CPA progression · which is easier CPA or CAT Rwanda · CAT Rwanda syllabus | Comparison/decision-stage — choosing a pathway before registering | Pathway Planner | → #1 (How to Become a CPA) |
| 6 | Rwanda corporate income tax rate | CIT rate Rwanda 2026 · Law 051/2023 · Rwanda company tax 28% · SME tax rate Rwanda · is Rwanda CIT 28 or 30 percent · corporate tax Rwanda vs Kenya | Correction/authority-seeking — conflicting numbers exist online, wants the citable current truth | Tax Calculator | → #4 (Tax Deadlines) |

Reciprocal pairs (1↔5, 3↔4) plus two one-way links (2→1, 6→4) keep the link
graph connected without forcing every article to link every other one.

---

## 3. Articles

Slugs, title tags (≤60 chars, counted not eyeballed), meta descriptions
(146–156 chars), outline, and target word count. Full copy lives in the seed
script (`db/scripts/seed-articles.mjs`) and the `articles` table, not as
hardcoded page content — see §6.

### 1. `how-to-become-a-cpa-in-rwanda`
**Title (50 chars):** How to Become a CPA in Rwanda (2026 Guide) | TaxIQ
**Meta (148 chars):** Every ICPAR entry route explained: with a degree, without one, and via exemptions. Documents, deadlines, and the exact papers you sit at each level.
**Outline:**
- H1: How to Become a CPA in Rwanda (2026 Guide)
- H2: The three ways in — with a degree, without one, or by exemption
- H2: Foundation, Intermediate, Advanced — what each level actually covers
- H2: The documents ICPAR asks for at registration
- H2: How long it realistically takes
- H2: What it costs (link to article 2)
- H2: FAQ (schema-eligible)
- CTA → Pathway Planner
**Word count:** 1,011 (published)

### 2. `icpar-cpa-fees-2026`
**Title (45 chars):** ICPAR CPA Fees in 2026: The Full Cost | TaxIQ
**Meta (150 chars):** Registration, exemptions, per-paper exam fees, and the annual subscription — itemized in RWF so you know the real cost before you register with ICPAR.
**Outline:**
- H1: ICPAR CPA Fees in 2026: The Full Cost, Itemized
- H2: Registration fee
- H2: Per-paper exam fees, by level
- H2: Exemption fees (if you're coming from ACCA/KASNEB/a degree)
- H2: The annual subscription you'll pay every year after
- H2: What the total looks like, start to finish
- H2: FAQ
- CTA → Fees Estimator
**Word count:** 240 (draft, unpublished) — see §7. This article is blocked on
real ICPAR fee figures; the fee *categories* are drafted, but no RWF amount
is published anywhere until a verified source lands.

### 3. `paye-rwanda-2026-bands-calculation-deadlines`
**Title (46 chars):** PAYE in Rwanda 2026: Bands & Deadlines | TaxIQ
**Meta (156 chars):** The current 0/10/20/30 PAYE bands, worked examples in RWF, RSSB rates, and the exact remittance date — replacing the old figures still copied around online.
**Outline:**
- H1: PAYE in Rwanda 2026: Bands, Calculation and Deadlines
- H2: The current bands (and the old ones you may have seen elsewhere)
- H2: How to calculate PAYE, step by step
- H2: A worked example
- H2: RSSB on top of PAYE
- H2: When it's due
- H2: FAQ
- CTA → Tax Calculator
**Word count:** 998 (published) — this is the correction piece for the old
0/20/30 structure, so the "current vs. old" section is explicit and citable.

### 4. `rwanda-tax-deadlines-2026`
**Title (45 chars):** Rwanda Tax Deadlines 2026: Every Date | TaxIQ
**Meta (147 chars):** VAT, CIT, PAYE and RSSB deadlines for 2026 in one list, with what RRA charges you for missing each one. Bookmark this before your next filing date.
**Outline:**
- H1: Rwanda Tax Deadlines 2026: Every Date That Costs You Money
- H2: Monthly deadlines (VAT, PAYE, WHT)
- H2: Annual deadlines (CIT declaration)
- H2: What happens if you miss one
- H2: A simple way to never miss one again
- H2: FAQ
- CTA → Personalized Calendar
**Word count:** 903 (published) — deliberately scannable, this is a lookup
page, not an essay.

### 5. `cpa-vs-cat-rwanda`
**Title (50 chars):** CPA vs CAT in Rwanda: Which to Start With? | TaxIQ
**Meta (146 chars):** CPA and CAT lead to the same ICPAR membership by different roads. Entry requirements, paper counts, and which one actually fits where you are now.
**Outline:**
- H1: CPA vs CAT in Rwanda: Which Should You Start With?
- H2: What CAT actually is
- H2: Entry requirements, side by side
- H2: Paper count and time to completion
- H2: Can you move from CAT to CPA later?
- H2: Which one fits you
- H2: FAQ
- CTA → Pathway Planner
**Word count:** 918 (published)

### 6. `rwanda-corporate-tax-rate-28-percent`
**Title (44 chars):** Rwanda Corporate Tax Is 28%, Not 30% | TaxIQ
**Meta (148 chars):** Rwanda cut its standard corporate tax rate to 28% under Law No. 051/2023. Most calculators and guides still say 30% — here is what actually changed.
**Outline:**
- H1: Rwanda's Corporate Tax Is 28%, Not 30%: What Changed
- H2: What changed, and when
- H2: Why 30% is still everywhere online
- H2: Who actually pays a different rate
- H2: What this means for your CIT return
- H2: FAQ
- CTA → Tax Calculator
**Word count:** 922 (published) — the flag-plant piece; leads with the
correction in the first two sentences per the brief's example register.

---

## 4. Rate figures used (source of truth: `src/lib/rates/data.ts`, RW-2026.1)

Locked here so drafting doesn't drift from the calculator:

- **PAYE**: 0% to 60,000 · 10% from 60,001–100,000 · 20% from 100,001–200,000
  · 30% above 200,000. Basis is **gross** — RSSB does not reduce the PAYE base.
- **RSSB**: 6% employee pension + 6% employer pension · 0.3% maternity each
  side · 2% occupational hazard, employer only. Employee total 6.3%, employer
  total 8.3%.
- **VAT**: 18% standard · registration threshold RWF 20,000,000/yr · filing
  and payment due the 15th of the following month.
- **CIT**: 28% standard (Law No. 051/2023, from 2024 income — never 30%) ·
  20% for newly listed companies with ≥40% public float, 25% for ≥30%, both
  for 5 years · loss carry-forward 5 years · annual return due 3 months after
  financial year-end.
- **Small business**: 3% lump sum on turnover RWF 12M–20M.

Figures marked `verified: false` in `data.ts` (WHT specifics, penalty
percentages, CIT SME/SEZ/microfinance sub-rates) are **not** used as
headline claims in any article — where a longtail requires the topic (e.g.
"RRA penalty for late filing" in article 4), the article states that a
penalty applies and directs the reader to RRA/the calculator rather than
asserting an unconfirmed percentage as fact. This matches the confidence
level the Penalty Calculator itself shows in-app.

---

## 5. Internal linking rules applied

- Every article links to its funnel tool (table in §2) and to exactly one
  other article.
- Every one of the six funnel-target tool pages links back to its matching
  article (Tax Calculator → both #3 and #6, since two articles funnel there;
  Pathway Planner → both #1 and #5; Fees Estimator → #2; Personalized
  Calendar → #4).
- The homepage `ArticlesSection` now renders these six real articles instead
  of the six mock entries it shipped with.

---

## 6. Where the content actually lives

Per rule (h): articles are rows in the `articles` table (migration
`026_articles.sql`), not hardcoded page files. `db/scripts/seed-articles.mjs`
seeds the six pieces above. `/articles/[slug]/page.tsx` is a server component
that reads from the DB (`src/lib/data/articles.ts`) at request time and
renders Markdown-lite content server-side — nothing article-shaped ships as
a client component. Editing happens through Super Admin → Articles
(`PATCH /api/admin/articles/:slug`), not a deploy.

---

## 7. Open item — article 2 is blocked on real ICPAR fee figures

Five of six articles are seeded and published. Article 2, "ICPAR CPA Fees in
2026," ships as a **draft** — visible in Super Admin, not live on the site —
because no verified ICPAR registration/exam/exemption/subscription fee
amounts exist anywhere in this codebase to write into a public page. These
are not part of the RW-2026.1 tax rate set (that covers PAYE/VAT/CIT/RSSB
only), and the "Fees Estimator" tool referenced as the funnel target has no
implementing component or fee data — it is a catalog entry, not a working
calculator.

Rather than invent RWF amounts for a page whose whole premise is "the real
cost, itemized," the draft states the four fee *categories* (registration,
per-paper exam fees, exemption fees, annual subscription) with no numbers
attached, and is ready to receive real figures the moment they're supplied.
Publishing it needs: the actual 2026 fee schedule (or a link to ICPAR's
published one), then a content edit + a status flip in Super Admin — no code
change required.
