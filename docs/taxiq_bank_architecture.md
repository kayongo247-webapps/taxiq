# TaxIQ Content Bank Architecture (v1.0)

Based on direct analysis of the live app (Quiz Zone: 30 items · Simulations: 5 · Learning Modules: 6 · CPA Exam Prep: new/empty · Audit Check · Bookkeeping Sandbox · Country Compare · DTA Calculator · 37 badges · points system).

## The problem with the current state
30 quiz items and 5 simulations cannot sustain a points/badges economy (37 badges chasing 30 questions = users exhaust content in one sitting) and CPA Exam Prep is launched in nav but has no bank behind it. The gamification layer is ahead of the content layer. These banks fix that.

---

## Bank 1 — QB-RWTAX · Rwanda Taxation Question Bank
**Feeds:** Quiz Zone, CPA Exam Prep (Rwanda Taxation paper), Learning Module end-quizzes (Taxation System, VAT & EBM, PAYE/WHT/CIT/PIT)
**Target size:** 300 items (launch: 120)
**Syllabus areas (10):** RW-PAYE, RW-RSSB, RW-VAT, RW-CIT, RW-WHT, RW-PIT, RW-PENALTIES, RW-ADMIN (registration/eTax/deadlines), RW-INCENTIVES, RW-SMALLBIZ (flat/lump-sum regimes)
**Mix:** 60% calculation, 30% rule/deadline, 10% scenario-judgment
**Critical dependency:** the 2026 rates config (CIT 28%, RSSB 12% pension, PAYE 0/10/20/30 bands) — see pilot seed file. Every item carries `rates_version: "RW-2026.1"` so when CIT moves toward 20%, you re-verify one config and flag affected items in one query.

## Bank 2 — QB-FA · Financial Accounting & Bookkeeping Bank
**Feeds:** Quiz Zone, Bookkeeping Fundamentals module, Bookkeeping Sandbox (guided cases), Trial Balance badge logic
**Target size:** 200 items (launch: 80)
**Areas:** double-entry logic, chart of accounts (your 1001–5600 CoA), journals, trial balance, contra-accounts, bank reconciliation, P&L construction, balance sheet equation, closing entries
**Special type:** `journal_case` — structured cases the Bookkeeping Sandbox can load as guided exercises (transactions + expected DR/CR lines + expected trial balance). This turns your free-play sandbox into a graded practice tool with zero new UI.

## Bank 3 — QB-AUDIT · Audit & Assurance Bank
**Feeds:** Audit Documentation module, Audit Check tool, CPA Audit paper prep
**Target size:** 150 items (launch: 60)
**Areas:** audit principles, working papers, evidence types, risk-based approach, report types/opinions, ISA basics, analytical procedures (ties into your Ratio Analyzer — questions that ask "current ratio fell from 2.1 to 0.9; which audit assertion is at risk?")

## Bank 4 — QB-EAC · Cross-Border & EAC Bank
**Feeds:** Country Compare, DTA Calculator, WHT comparison learning
**Target size:** 100 items (launch: 40)
**Areas:** EAC treaty rates, certificate of residence, PE concept, WHT on cross-border dividends/interest/royalties/management fees, DTA vs domestic rate logic
**Note:** every item pinned to the treaty-rate matrix already rendered in your DTA screen — single source of truth.

## Bank 5 — QB-ETHICS · Ethics Scenario Bank (new feature: Ethics Lab)
**Feeds:** new Ethics Lab (reuse Simulations engine), CPD-eligible mini-courses later
**Target size:** 40 branching scenarios (launch: 10)
**Format:** `scenario` type — situation → 3–4 decision points → consequences → IESBA-principle debrief (integrity, objectivity, confidentiality, professional behavior, competence)
**Rwanda-flavored contexts:** EBM invoice pressure, VAT understatement requests, RRA audit conflicts, small-firm independence.

## Bank 6 — SIM · Simulation Case Bank
**Feeds:** Simulations (currently 5 — the thinnest bank relative to its nav prominence)
**Target size:** 30 cases (launch: 12)
**Case archetypes:** month-end close for a Kigali trader, VAT return preparation from raw invoices, payroll run with 2026 RSSB rates, bank reconciliation with 5 discrepancies, CIT computation with add-backs, penalty exposure triage.

## Bank 7 — MOCK · CPA Constructed-Response Bank
**Feeds:** CPA Exam Prep (the "NEW" nav item that currently needs content most)
**Target size:** 4 full mock papers per CPA paper, starting with Rwanda Taxation (launch: 1 full 3-hour mock)
**Format:** `constructed_response` — multi-part question, model answer, marking rubric (marks per point), examiner-style commentary. This is what MCQ competitors don't have.

---

## Unified item schema (all banks)
```json
{
  "id": "RWTAX-CIT-0007",
  "bank": "QB-RWTAX",
  "type": "mcq | calc | journal_case | scenario | constructed_response",
  "syllabus_area": "RW-CIT",
  "icpar_paper": "Rwanda Taxation",
  "level": "foundation | intermediate | advanced",
  "difficulty": 1-5,
  "stem": "...",
  "options": [], "answer": "...", "explanation": "...",
  "rates_version": "RW-2026.1",
  "source_ref": "RRA / Law 051/2023",
  "confidence": "verified | needs_expert_review",
  "verified_date": "2026-07-06",
  "feeds": ["quiz_zone", "cpa_prep", "module:PAYE_WHT_CIT_PIT"]
}
```
The `confidence` flag is the review pipeline: I generate at volume, anything rate-sensitive ships only after a CPA flips it to `verified`. The `rates_version` field is your insurance against the exact CIT-28% class of bug found today.

## Build order (next 30 days)
1. **Week 1:** Fix CIT 28% across Tax Calculator + Country Compare. Ship rates config `RW-2026.1`. Load pilot seed (26 items) into Quiz Zone → doubles current bank instantly.
2. **Week 2:** QB-RWTAX to 120 items (I generate ~20/area/session; you review batches).
3. **Week 3:** QB-FA 80 items + 4 journal_cases into the Sandbox; QB-ETHICS first 5 scenarios into Simulations engine.
4. **Week 4:** First full Rwanda Taxation mock (MOCK bank) behind CPA Exam Prep → that nav item finally has a product.

Badge economy note: rebalance the 37 badges against real bank sizes (e.g., "VAT Master = 90% on 25 RW-VAT items" only works once RW-VAT has 40+ items).
