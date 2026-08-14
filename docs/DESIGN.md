# Design Direction — TaxIQ Africa, Phase 9

Date: 2026-08-06 · Status: **proposal — awaiting your references and confirmation before any code changes**

Per the brief: this document comes first, and nothing in Phases 9(b)–(h) starts
until you've confirmed the direction below and I've had a chance to look at
whatever references you send. Everything stated as "current state" here was
verified against the running code today, not assumed from the brief.

---

## 1. What's actually wrong (verified, not assumed)

| # | Claim | Verified |
|---|---|---|
| 1 | Near-black + neon-green is a recognizable AI-generation signature | Confirmed by inspection: `--background:#0A0A0A`, `--primary:#A3E635` (lime), the exact palette. This is the "dev-tool dark mode" template used by a large fraction of AI-scaffolded SaaS UIs in 2025–2026. |
| 2 | `--free`, `--premium`, `--success` are identical | **Confirmed exactly**: all three are `#A3E635` in `src/styles/tailwind.css`. `GateBadge.tsx` distinguishes FREE from PREMIUM by text and a star glyph alone — the color gives zero signal. This is a comprehension bug: a colorblind user, a low-brightness phone screen, or a quick glance all fail to tell "free" from "premium" apart. |
| 3 | All 56 tools use emoji icons | Confirmed: `src/data/tools.ts` has `icon: '🗺️'`, `'💰'`, `'📋'`, etc. `GateBadge.tsx` uses literal `🏢` and `★` characters. Bonus finding: the `pack` badge's copy currently reads **"FREE · PACK RWF 2,000"** — a pack-gated tool's badge literally contains the word FREE, which is actively confusing, not just unstyled. Fixing this is now folded into (b) as a copy bug, not just a color one. |
| 4 | `--muted-foreground` contrast needs auditing, not trusting the nominal ratio | Not yet audited pixel-by-pixel — this is real work for the implementation phase, flagged here so it isn't forgotten. |
| 5 | 65/87 components are `'use client'` | Stated in the brief; will be re-counted precisely during (f). |
| 6 | No PWA layer | Confirmed: no `manifest.webmanifest`, no service worker registration anywhere in `src/app`. |
| 7 | Build checks suppressed | Confirmed in `next.config.mjs`: `typescript.ignoreBuildErrors: true`, `eslint.ignoreDuringBuilds: true`. |
| 8 | Source maps shipped publicly | Confirmed: `productionBrowserSourceMaps: true`. |
| — | `package.json` `"start"` script | **Already fixed** — it already reads `"next start"`, not `"next dev"`. This was corrected in Phase 1 (D3). Nothing to do here in (h); noting it so I don't re-touch it for no reason. |
| — | `app_logo.png` size | Confirmed 411,854 bytes (402 KB) — a single static logo file, uncompressed, well beyond what a 40×40–512×512 icon needs. |
| — | Icon library choice | Confirmed: 53 files already import `@heroicons/react`; **zero** files import `lucide-react` despite it being an installed dependency. |
| — | Icon data model | The `tools` table already has an unused `icon_name VARCHAR(48)` column sitting next to the live `icon_emoji VARCHAR(16)` column — Phase 2's own schema comment reads *"icon_name — populated in Phase 9"* and *"icon_emoji — current emoji from tools.ts; retired in Phase 9."* This phase was anticipated two builds ago. Good — it means the data-layer half of (c) is a migration into a slot that's already there, not new design. |

---

## 2. What I'm explicitly rejecting, and why

The brief names three template signatures to avoid. Stating my reasoning for
each, because "avoid X" without a reason is just a different flavor of
guessing:

**Rejected: near-black + neon accent.** This is what's currently built. It
reads as "developer tool" or "trading terminal," not "the software an
accountant opens to file a client's return." It also has a real, non-aesthetic
cost for this specific audience: OLED dark UIs lose local contrast in direct
sunlight, and a meaningful share of this audience is reading a phone screen
outdoors, at a market stall, on a boda, in Kigali's equatorial sun — not in a
dim office. Dark mode is a legitimate *choice*; it should not be the forced
default for a compliance tool used outdoors.

**Rejected: cream / serif / terracotta.** This is the other current AI
signature — the "warm, human, editorial" overcorrection to the first cliché.
It's wrong for a different reason: it borrows the visual register of a
lifestyle blog or a wellness brand. Nothing about filing a CIT return or
sitting the ICPAR exam benefits from feeling like a magazine. I'm also
deliberately not reaching for "African print pattern" motifs — applied to a
tax-compliance fintech by someone outside that visual tradition, that reads as
costume, not identity. A real identity has to come from what this *product*
actually is, not from decorating it after the fact.

**Rejected: centered hero → three feature cards → testimonial carousel.**
Nothing here has real testimonials yet, and inventing them would violate the
same anti-fabrication rule that governs every number in this app (CLAUDE.md,
and the project's own established practice — see Phase 6's refusal to invent
mock-exam dates). A feature-card grid describing "seamless" and
"AI-powered" abstractions is exactly the copy CLAUDE.md's banned-word list
exists to prevent. The homepage needs a structure built from what the product
actually does, not marketing-template furniture with the words swapped out.

---

## 3. The direction: **Umurongo** — the ruled ledger

*Umurongo* is Kinyarwanda for "line" — a line of writing, a line on a form, a
queue. I'm using it as this document's internal name for the direction, not
necessarily user-facing branding; that's a separate decision and not mine to
make unilaterally.

**The one sentence:** *TaxIQ should look like the working paper of a
meticulous Rwandan accountant — ruled, columned, precise, on paper, not like a
trading terminal or a lifestyle app.*

### Why this is the right reference, specifically for this product

Every accountant in this audience already works with a physical object this
design can legitimately reference: **columnar ledger paper** — faint ruled
lines, debit/credit columns, a straightedge discipline that exists because the
numbers have to be right. It's not a costume borrowed from outside the
profession; it's the actual tool of the actual trade this app serves. It also
happens to solve real problems this app has: the whole product is built around
tabular figures (already set in JetBrains Mono with `tabular-nums` — a good
instinct that's currently fighting a neon-on-black backdrop that undercuts it),
and a ruled-paper structural language is something CSS renders as hairline
borders, not images — which is *free* under the performance budget this phase
also has to hit.

### The one genuine risk

**Flipping the primary/default theme from dark to light**, keeping dark mode
as a fully supported, real alternative behind the existing toggle — not
deleting it, not degrading it, just no longer the default a new visitor lands
on.

This is a real bet, not a safe tweak, and I want to be honest about the case
against it before you weigh in:

- The whole app was built dark-first across eight phases. Every screen's
  contrast, every chart color, every badge was chosen against `#0A0A0A`.
  Flipping the default touches every screen, not a palette variable.
- Users who've already used the app and prefer dark keep it — but a returning
  user's *first* impression, and every new signup's first impression, changes.
- Dark mode is currently fashionable, and fashionable is a safer choice to
  ship than "materially different from what's expected."

The case for it, stated plainly: a compliance tool's job is to be trusted, and
"looks like a ledger" reads as trustworthy in exactly the way "looks like a
dev tool" doesn't, for this specific non-technical professional audience. And
the sunlight-legibility argument above is a genuine usability point, not just
a taste preference — dark UIs measurably lose usable contrast outdoors on the
mid-range Android glass common in this market.

**I want your reaction to this specifically before I touch a single file.**
If you'd rather keep dark-mode-first and apply the ledger language *within*
the dark palette (hairline rules, real accent colors, still ruled/columned,
just against `#0A0A0A` instead of paper), that is a smaller, safer version of
the same idea and I can do that instead — say so and I will not spend the
risk budget on the theme flip.

### Everything else stays disciplined around that one risk

**Background** (light mode, if confirmed): a cool, neutral near-white —
`#FAFAF9`-ish, explicitly *not* warm cream (`#F5F0E8`-style tones are the
rejected cliché from §2). Cards a fractionally different neutral white from
the page background, separated by a **hairline rule**, not a shadow. Shadows
are themselves a generic-SaaS tell when used as the primary depth cue; a
1px `--border` line is cheaper to paint, matches the ledger reference, and
is already the language `--border:#222222` was reaching for in dark mode.

**Text**: soft ink-black (`#14171A`-ish), not pure `#000000` — the same
"printed ink, not screen-black" logic as the background choice.

**Accent palette — this directly fixes bug (2), not just restyles it.** Four
gate tiers need to be distinguishable by more than hue (brief's own
requirement), so:

| Gate | Color | Shape/fill | Reasoning |
|---|---|---|---|
| Free | Neutral grey, outline only, no fill | Outline, no icon | "Costs nothing" should look like the *absence* of a badge treatment, not another color competing for attention |
| Pack | Ochre/amber, filled | Filled, price-tag icon | Ties to "you pay per item"; warm color reads as "priced," distinct hue from the other two paid tiers |
| Premium | Deep ink-blue (the new primary), filled | Filled, star or check icon | The flagship paid tier gets the brand's actual primary color — currently PREMIUM shares its color with FREE, which is backwards |
| Firm | Deep wine/seal red, filled | Filled, building icon | An official-seal reference (wax seal, ink stamp) fits "institutional/firm" better than the current lavender, and is unambiguously distinct from blue and amber even in greyscale or for a colorblind viewer |

`--success` (currently *also* `#A3E635`, tangled up with FREE and PREMIUM)
gets its own real green, used *only* for pass/success states — a quiz pass, a
completed payment — never for a gate badge. That single change is most of
bug (2)'s fix by itself.

**Primary/brand accent**: a deep ink-blue, not lime-green, not purple. Used
*sparingly* — primary buttons, links, focus rings — which is itself part of
the fix for "one neon color used everywhere" being a large part of what makes
a palette read as generated rather than designed. Restraint is the point, not
just the hue swap.

**Typography — deliberately NOT touching this.** The existing three-font
system (Plus Jakarta Sans / DM Sans / JetBrains Mono) is already
well-differentiated by role and isn't itself the signature the brief is
pointing at — the palette is. I considered swapping the display font (Plus
Jakarta Sans is a common "AI startup" display choice right now, alongside
Space Grotesk and Manrope) and decided against spending a second risk on it.
One deliberate bet, not two — that restraint is the "keep everything else
disciplined" the brief asked for. If you disagree and want the display
typeface reconsidered too, say so.

**Structural motif**: hairline horizontal rules used as the primary section
divider across dashboards and lists — literally the ruled-paper reference,
rendered as `border-top`, not an image or a texture asset. Free under the
performance budget, and reinforces the metaphor everywhere without adding
weight.

**Homepage structure** (replacing the rejected template): lead with a real,
interactive tool — a working mini-calculator a visitor can actually use before
being asked to sign in — instead of a hero headline over an abstract
illustration. Organize the 56-tool catalog as the primary navigational
structure (a real index, ledger-style, sortable/filterable) rather than a
curated "three features" card grid. Use the existing real RRA-update ticker
and real dated facts as the credibility signal instead of a testimonial
carousel that would otherwise have to be invented.

**Motion**: minimal by default, exists only to confirm a state change (data
loaded, answer submitted) — never decorative background motion. This is both
a "disciplined, not flashy" choice and a direct implementation of (g)'s
`prefers-reduced-motion` requirement; the two are the same decision, not two
separate ones.

**Icons (item c, decided here since it's identity-level, not just
implementation)**: **Heroicons**, not Lucide. 53 files already use it; zero
use Lucide despite the dependency existing. Heroicons is authored by the
Tailwind CSS team, which means its visual weight and grid are already tuned
to match a Tailwind-built interface — this app's interface. Migrating 53
files to an unused second library to save nothing would be motion without
reason. Lucide gets removed from `package.json` in the implementation phase.
The `icon_name` column Phase 2 already reserved on `tools` will hold Heroicons
component names (e.g. `"CalculatorIcon"`), replacing `icon_emoji` — which
matches exactly what that column's own two-phase-old comment already
anticipated.

---

## 4. What I need from you before I finalize this

1. **The theme-flip decision from §3** — light-primary-with-dark-toggle, or
   keep dark-primary and apply the ledger language inside the dark palette
   instead. This is the one thing that changes the size of this phase's work.
2. **Any reference screenshots or links** — sites, apps, or physical documents
   (an actual RRA form, an actual columnar ledger page, Irembo, anything else
   you have in mind) that either match or specifically *don't* match what
   you're picturing. I don't have confirmed knowledge of RRA's or ICPAR's
   official brand colors and am not assuming or inventing them here — if
   there's an existing institutional palette you want this to gesture toward
   or deliberately stay clear of, tell me which.
3. **Whether "Umurongo" as an internal/design-system name is welcome**, stays
   internal-only, or you'd rather I use a plain English working name instead.
4. Confirmation to proceed once (1)–(3) are settled — nothing in (b) through
   (h) starts before that.
