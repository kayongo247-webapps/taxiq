# CLAUDE.md — TaxIQ Africa

## What this is
Tax + CPA/CAT exam-prep platform for East African accountants (Rwanda, Kenya,
Uganda, Tanzania). Next.js 15 App Router, React 19, TypeScript, Tailwind 3.4.
56 tools across 9 categories, gated by 4 access tiers.

## Hosting reality (do not assume a VPS)
- Hostinger Cloud Startup: managed cloud via hPanel, NOT root SSH.
- Deploys run through hPanel's Node.js app (GitHub connect or ZIP upload);
  npm install/build run automatically on deploy and CANNOT be run over SSH.
- No hand-edited Nginx, no PM2 ecosystem file, no systemd.
- MySQL is Hostinger-managed (phpMyAdmin + remote MySQL). 30-min query timeout.
- Never write code that assumes local disk persists across a redeploy until
  Phase 1 verifies it. Uploads and generated PDFs are the risk.

## Non-negotiable domain facts (verified against RRA, Jul 2026)
- Rwanda PAYE monthly bands: 0% up to 60,000 | 10% 60,001–100,000 |
  20% 100,001–200,000 | 30% above 200,000. The old 0/20/30 at 30k/100k
  structure is PRE-2023 and must never appear in code.
- Rwanda CIT standard rate: 28% (Law No. 051/2023, from 2024 income).
  Never 30%. Newly listed: 20% (≥40% public) / 25% (≥30% public), 5 years.
- Rwanda VAT: 18%; registration threshold RWF 20,000,000/yr; return + payment
  due 15th of following month.
- RSSB 2026: pension 6% employee + 6% employer; maternity 0.3% + 0.3%;
  occupational hazard 2% employer only. Contribution base includes transport
  allowance since the 2025 reform.
- Small business: 3% lump sum on turnover for RWF 12M–20M. Micro (<12M): flat
  bands. Loss carry-forward: 5 years. Annual CIT return: 3 months after FY end.
- ALL of the above live in the `tax_rate_sets`/`tax_rates` tables, version
  `RW-2026.1`, never hardcoded in components.

## Money rules
- Integer RWF only. No floats for currency anywhere.
- Pack prices: 1,000 / 2,000 / 2,500 / 3,000 RWF. Subscriptions: Candidate
  5,000/mo, Professional 15,000/yr.
- Never trust a client-supplied `paid` flag. Payment state comes from the
  provider webhook only, and webhooks must be idempotent.

## Security rules
- Correct answers (`is_correct`) never leave the server for an unauthenticated
  request, never appear in a static bundle, and never enter localStorage,
  IndexedDB, or a service-worker cache.
- No SQL string interpolation. Parameterized queries only.
- Secrets only in hPanel environment variables. Never committed.

## Copy voice
Calm, exact, second person. Short sentences. Concrete numbers.
BANNED: unlock, elevate, empower, seamless, supercharge, effortless,
game-changer, revolutionize, cutting-edge, "Let's", "In today's fast-paced world".
Allowed: dry precision ("2,000 RWF. Instant PDF. No surprises."), occasional
Kinyarwanda where natural ("Murakoze — your pack is ready").
Example names: Aline, Uwase, Mugisha, Nyarugenge Supplies Ltd, Gasabo Foods.
Never John Doe or Acme Corp.

## Process
- Read the file before you edit it. Minimal diffs. No drive-by refactors.
- Ask me for a screenshot or reference link when a design decision would
  otherwise be a guess.
- After finishing a task list, STOP and ask before starting the next phase.
