#!/usr/bin/env node
/**
 * Seeds the six Phase 10 articles into `articles` + `article_faqs`.
 *
 * Idempotent: upserts by slug, so re-running after an edit is safe.
 *
 *   node db/scripts/seed-articles.mjs
 *
 * ARTICLE 2 (ICPAR CPA Fees) ships as a DRAFT with fee CATEGORIES only, no
 * specific RWF figures. There is no verified source for ICPAR's actual
 * registration/exam/exemption/subscription fee amounts anywhere in this
 * codebase — the "Fees Estimator" tool referenced in the brief has no
 * implementing component, and these are not part of the RW-2026.1 tax rate
 * set. Rather than invent numbers for a public SEO article, this one stays
 * unpublished until real figures are supplied — see docs/SEO.md and the
 * Phase 10 report for the open question. Publish it from Super Admin once
 * the figures land; no code change needed, just the content edit + a status
 * flip (which requires step-up re-auth, same as any other publish).
 */
import mysql from 'mysql2/promise';

const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const conn = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

const ARTICLES = [
  {
    slug: 'how-to-become-a-cpa-in-rwanda',
    title: 'How to Become a CPA in Rwanda (2026 Guide)',
    seoTitle: 'How to Become a CPA in Rwanda (2026 Guide) | TaxIQ',
    metaDescription:
      'Every ICPAR entry route explained: with a degree, without one, and via exemptions. Documents, deadlines, and the exact papers you sit at each level.',
    primaryKeyword: 'how to become a CPA in Rwanda',
    excerpt:
      'The three ways in, what each of the three levels covers, the documents ICPAR asks for, and a realistic timeline — start to membership.',
    category: 'CPA Pathway',
    readMinutes: 6,
    relatedToolCode: 'tool-pathway-planner',
    relatedArticleSlug: 'cpa-vs-cat-rwanda',
    status: 'published',
    contentMd: `ICPAR runs two CPA sittings a year, June and December, and every one of the 18 papers across three levels sits between you and membership. If you are starting from zero, here is exactly how the path works — the three ways in, what each level covers, the documents you will be asked for, and roughly how long it takes.

## The three ways in — with a degree, without one, or by exemption

With a relevant degree — accounting, finance, business, or a related field from a recognised university — you enter at Foundation Level and work through all three levels in sequence. This is the most common route, and it assumes no prior professional accounting qualification: your degree gets you in the door, not partway through the syllabus.

Without a degree, ICPAR still has a route in through its own entry-level qualifications. You start further back than a degree-holder would, but the door is not closed — a non-degree candidate who completes the entry route lands on the same Foundation-to-Advanced ladder as everyone else, just with an earlier starting point. [TaxIQ's Pathway Planner](/tool-catalog/tool-pathway-planner) maps both routes side by side so you can see exactly where you would start rather than guessing from general ICPAR guidance.

By exemption, if you already hold a qualification from ACCA, KASNEB, or another recognised body, you can usually skip papers you have already passed elsewhere rather than resitting content you already know. Exemptions are assessed paper by paper, not qualification by qualification — two ACCA holders can land in different places on the CPA syllabus depending on which specific papers they sat and passed, not just which qualification they hold. This is also the slowest part of registration to get wrong: submitting an exemption claim without the right transcript evidence for each paper claimed is a common reason assessments come back incomplete.

If you started your CPA journey on the old syllabus before ICPAR's revamp, the revamped structure includes a mapping between old and new paper codes, so a transition does not mean starting over from Foundation. Check your specific old-syllabus papers against the new codes before assuming you need to resit something you already passed.

## Foundation, Intermediate, Advanced — what each level actually covers

CPA Rwanda is built on three levels, 18 papers total. Foundation covers the fundamentals — financial accounting, business law, and the underlying quantitative and business-environment knowledge everything else builds on. Intermediate moves into taxation, financial reporting, and audit — the papers where the syllabus stops being generic and starts testing Rwanda-specific rules. Advanced covers strategic and advanced technical papers, the level ICPAR expects you to be operating at closer to a qualified practitioner's judgment than a student's recall.

Each level has to be substantially completed before you move to the next — you cannot sit an Advanced paper while still carrying multiple unresolved Foundation papers, so a candidate's actual pace is set by their slowest level, not their fastest.

The taxation papers specifically draw on Rwanda's actual tax code — PAYE bands, VAT, corporate income tax — not a generic pan-African or textbook syllabus. If you want to see how those figures work in practice before you sit the paper, TaxIQ's [Tax Calculator](/tool-interface-screen) runs the same 2026 rates the exam is based on, so you can check your manual workings against a live tool rather than only against a textbook answer key.

## The documents ICPAR asks for at registration

At registration, expect to provide a passport-style photo, a copy of your National ID, proof of payment for the registration fee, and your academic certificates. If you are claiming exemptions, add the transcripts or certificates for the qualification you are claiming against — a generic "I hold ACCA" statement is not sufficient, ICPAR needs to see which specific papers you passed.

Missing any one of these is the single most common reason a registration gets held up rather than processed cleanly. Collect everything before you start the online form, not while you are filling it in — a registration submitted with a placeholder or a promise to "upload it later" tends to sit in a queue rather than move forward.

## Registration deadlines you cannot sit an exam without hitting

Registering for a sitting has its own deadline, separate from the exam date itself, and missing it pushes you to the next sitting regardless of how ready you are. For the June sitting, registration typically closes at the end of March; for the December sitting, it closes at the end of September — roughly ten weeks before each exam date. Treat the registration deadline as the real date that matters for planning, not the exam date itself, since the exam date is the one thing you can no longer act on once it arrives.

## How long it realistically takes

There is no fixed timeline, and treating one as gospel sets you up for frustration. It depends entirely on how many papers you can sit per sitting and how many sittings a year you use. ICPAR offers two sittings, June and December — six sittings a year is the ceiling only if you never miss one.

A candidate sitting three to four papers per sitting, twice a year, working through 18 papers — fewer if exemptions apply — is looking at a multi-year commitment, not a single-year sprint. Working professionals studying part-time typically move slower than full-time students, and that is normal, not a sign you are behind. The candidates who stall are usually the ones who set an aggressive target pace against a competitor or a forum post rather than their own actual study hours per week. Pace against your own schedule.

## What it costs

Registration, exemption assessment, per-paper exam fees, and the annual subscription you will pay every year after qualifying all add up, and the total looks different depending on which of the three entry routes above you take and how many exemptions you can claim. See [ICPAR CPA Fees in 2026](/articles/icpar-cpa-fees-2026) for the itemized breakdown once you know which route applies to you.`,
    faqs: [
      {
        question: 'Can I become a CPA in Rwanda without a university degree?',
        answer:
          'Yes. ICPAR has an entry route that does not require a degree — you start at a lower level and progress through the same 18-paper structure. The Pathway Planner shows exactly where you would begin.',
      },
      {
        question: 'How many papers does the CPA Rwanda qualification have?',
        answer: '18 papers across three levels: Foundation, Intermediate, and Advanced.',
      },
      {
        question: 'Can I get exemptions if I already hold ACCA or KASNEB?',
        answer:
          'Yes. Exemptions are assessed paper by paper against what you have already passed, not as a blanket pass for the whole qualification.',
      },
      {
        question: 'How many times a year can I sit CPA exams in Rwanda?',
        answer: 'Twice — ICPAR runs a June sitting and a December sitting each year.',
      },
    ],
  },
  {
    slug: 'icpar-cpa-fees-2026',
    title: 'ICPAR CPA Fees in 2026: The Full Cost, Itemized',
    seoTitle: 'ICPAR CPA Fees in 2026: The Full Cost | TaxIQ',
    metaDescription:
      'Registration, exemptions, per-paper exam fees, and the annual subscription — itemized in RWF so you know the real cost before you register with ICPAR.',
    primaryKeyword: 'ICPAR CPA fees',
    excerpt:
      'What actually goes into the cost of qualifying as a CPA in Rwanda, category by category — pending confirmed 2026 figures from ICPAR.',
    category: 'CPA Pathway',
    readMinutes: 5,
    relatedToolCode: 'tool-fees-estimator',
    relatedArticleSlug: 'how-to-become-a-cpa-in-rwanda',
    status: 'draft',
    contentMd: `DRAFT — PENDING CONFIRMED 2026 FEE FIGURES FROM ICPAR. Do not publish until real RWF amounts replace the placeholders below. See docs/SEO.md and the Phase 10 handoff note.

The cost of qualifying as a CPA in Rwanda breaks into four categories. Here is what each one covers — the exact 2026 RWF amounts will be added once confirmed against ICPAR's published fee schedule.

## Registration fee

A one-time fee paid when you first register with ICPAR, before you sit any papers.

## Per-paper exam fees, by level

Each paper you sit carries its own exam fee, and fees typically differ by level — Foundation, Intermediate, and Advanced papers are not priced the same.

## Exemption fees

If you are claiming exemptions from ACCA, KASNEB, or another recognised qualification, ICPAR charges an assessment fee per exemption claimed, separate from the exam fee you would have paid to sit that paper.

## The annual subscription you'll pay every year after

Once qualified, ICPAR members pay an annual subscription to remain in good standing — this is separate from, and continues after, the one-time registration and exam fees.

## What the total looks like, start to finish

Once the figures above are confirmed, this section totals a realistic start-to-finish cost for a candidate entering at Foundation level with no exemptions, and a second scenario for a candidate entering with ACCA exemptions, so the fee difference between the two paths is visible in RWF.`,
    faqs: [],
  },
  {
    slug: 'paye-rwanda-2026-bands-calculation-deadlines',
    title: 'PAYE in Rwanda 2026: Bands, Calculation and Deadlines',
    seoTitle: 'PAYE in Rwanda 2026: Bands & Deadlines | TaxIQ',
    metaDescription:
      'The current 0/10/20/30 PAYE bands, worked examples in RWF, RSSB rates, and the exact remittance date — replacing the old figures still copied around online.',
    primaryKeyword: 'PAYE Rwanda',
    excerpt:
      'The current four-band PAYE structure, a full worked example, RSSB on top, and the filing deadline — correcting the pre-2023 figures still floating around.',
    category: 'Tax Practice',
    readMinutes: 7,
    relatedToolCode: 'tool-tax-calculator',
    relatedArticleSlug: 'rwanda-tax-deadlines-2026',
    status: 'published',
    contentMd: `Your January payroll is due at RRA by 15 February. Here is exactly what to withhold, band by band.

## The current bands (and the old ones you may have seen elsewhere)

Since the 2023 reform, Rwanda's PAYE bands are:

- 0% on the first RWF 60,000 of monthly gross salary
- 10% on the next band, RWF 60,001–100,000
- 20% on RWF 100,001–200,000
- 30% on anything above RWF 200,000

If you have seen "0%, 20%, 30%" quoted somewhere, with a tax-free threshold of RWF 30,000 — a guide, a forum post, an old spreadsheet, even an in-app tutorial that hasn't been updated — that is the pre-2023 structure. It has not been current for years, but it still gets copied from source to source because whoever wrote it down once never had a reason to check it again. The nil band doubled from RWF 30,000 to RWF 60,000 and a new 10% band was inserted between it and the 20% band. Four bands, not three — and the difference is not cosmetic. On a mid-range salary it changes the actual tax owed by tens of thousands of RWF a month, not a rounding error.

## How to calculate PAYE, step by step

PAYE is calculated on gross salary directly — RSSB does not reduce the amount PAYE is calculated on. This trips people up because a lot of payroll intuition assumes a "taxable income" concept where a pension contribution comes off first, the way it does in some neighbouring countries' systems. Rwanda's current rate set does not work that way: gross salary is the base for all four PAYE bands, full stop, and RSSB is applied afterward as a separate deduction from what's left.

To calculate it by hand: take gross monthly salary, apply each of the four bands to the portion of income that falls inside it, and sum the four resulting amounts. Only the portion of salary that falls inside a given band is taxed at that band's rate — not the entire salary at whichever top rate it reaches. A salary that just crosses into the 30% band does not get taxed at 30% on everything; it gets taxed at 30% only on the slice above RWF 200,000.

## A worked example

An employee earning RWF 380,000 a month:

- First RWF 60,000: 0% = RWF 0
- Next RWF 40,000 (60,001–100,000): 10% = RWF 4,000
- Next RWF 100,000 (100,001–200,000): 20% = RWF 20,000
- Remaining RWF 180,000 (above 200,000): 30% = RWF 54,000
- Total PAYE: RWF 78,000 — an effective rate of about 20.5% of gross

A lower earner makes the band structure easier to see. At RWF 90,000 a month: RWF 60,000 is tax-free, and only the remaining RWF 30,000 is taxed, at 10% — RWF 3,000 total PAYE, an effective rate of just 3.3%. At the other end, a manager on RWF 950,000 a month owes RWF 249,000 in PAYE — most of that salary sits in the 30% band, so the effective rate climbs to roughly 26.2%, well above the top marginal rate looks like it should produce, because the earlier, lower-taxed bands are a shrinking share of a bigger salary.

Run your own number on the [Tax Calculator](/tool-interface-screen) rather than working this out by hand every month — it applies the same four-band logic, just faster and with less room for a manual arithmetic slip.

## RSSB on top of PAYE

RSSB pension is 6% from the employee and 6% from the employer, plus a 0.3% maternity contribution from each side — 6.3% comes off the employee's net pay, separately from PAYE and after it, not before it. The employer also pays a 2% occupational hazard contribution on top of its own 6.3%, which the employee never sees deducted from their own payslip but which is a real cost of employing them. For the RWF 380,000 example above, the RSSB employee deduction is RWF 23,940, leaving net take-home pay of RWF 278,060, while the employer's own RSSB contribution on that same salary is RWF 31,540 — meaning the true cost of employing that person is RWF 411,540, not the RWF 380,000 gross figure quoted in an offer letter.

Since the 2025 reform, the RSSB contribution base includes transport allowance, not just base salary — a detail that matters if your payroll structure pays a separate transport line item and your calculation is still excluding it.

## What payroll software still gets wrong

Three mistakes account for most of the PAYE errors that turn up in a payroll review. The first is the obvious one: software or a spreadsheet template still running the pre-2023 three-band structure, because nobody updated it when the reform happened. The second is subtler — treating RSSB as if it reduces the PAYE calculation base, a methodology that made sense under a different rate-set assumption but does not match how PAYE is actually computed under the current bands. The third is forgetting the employer side of RSSB entirely when quoting a "total cost of employment" figure to a client or a budget line, and quoting gross salary as if it were the full cost — it isn't, by a meaningful margin at higher salaries.

None of these three show up as an error message. The payroll runs, a number comes out, and it looks plausible unless you know what the correct number should have been. That's what makes them worth checking against a source that's actually current, not just trusting that last year's spreadsheet is still right.

## When it's due

PAYE withheld in a given month is due to RRA by the 15th of the following month — the same filing rhythm as VAT, which makes it easy to file both together if your accounting calendar is already built around the 15th. [Rwanda Tax Deadlines 2026](/articles/rwanda-tax-deadlines-2026) lists every recurring date in one place, PAYE included, so you're not cross-referencing two separate calendars for two deadlines that always land on the same day.`,
    faqs: [
      {
        question: "What are Rwanda's PAYE tax bands in 2026?",
        answer:
          '0% up to RWF 60,000, 10% from 60,001–100,000, 20% from 100,001–200,000, and 30% above 200,000.',
      },
      {
        question: 'Is PAYE calculated before or after RSSB is deducted?',
        answer:
          'Before. PAYE applies to gross salary directly; RSSB is a separate deduction taken from net pay, not from the PAYE calculation base.',
      },
      {
        question: 'When is PAYE due to RRA?',
        answer: 'By the 15th of the month following the payroll month.',
      },
      {
        question: 'Why do some sources still show 0%, 20%, 30% bands?',
        answer:
          'That was the pre-2023 structure. The 2023 reform raised the nil band to RWF 60,000 and added a 10% band; four bands have applied since.',
      },
    ],
  },
  {
    slug: 'rwanda-tax-deadlines-2026',
    title: 'Rwanda Tax Deadlines 2026: Every Date That Costs You Money',
    seoTitle: 'Rwanda Tax Deadlines 2026: Every Date | TaxIQ',
    metaDescription:
      'VAT, CIT, PAYE and RSSB deadlines for 2026 in one list, with what RRA charges you for missing each one. Bookmark this before your next filing date.',
    primaryKeyword: 'Rwanda tax deadlines 2026',
    excerpt:
      'Every recurring Rwanda filing date in one place — monthly VAT and PAYE, the annual CIT declaration, and what happens if you miss one.',
    category: 'Tax Practice',
    readMinutes: 5,
    relatedToolCode: 'tool-personalized-calendar',
    relatedArticleSlug: 'paye-rwanda-2026-bands-calculation-deadlines',
    status: 'published',
    contentMd: `Miss one of these and RRA charges you for it, every time, without exception. Here is every recurring Rwanda tax deadline for 2026 in one place.

## Monthly deadlines (VAT, PAYE, WHT)

VAT, PAYE, and withholding tax all share the same monthly rhythm: whatever you collected or withheld in a calendar month is due to RRA by the 15th of the following month. January's VAT and PAYE are due 15 February, February's due 15 March, and so on, every month, all year — twelve VAT filings and twelve PAYE filings if you run payroll, before anything else on this list.

This is the deadline most businesses actually miss, not the annual one. An annual date gets a calendar reminder set months in advance; a monthly date that repeats fifty-two times a year starts to blur together by the third quarter, especially for a small business owner filing it themselves alongside everything else the business needs that week.

## Annual deadlines (CIT declaration)

Corporate Income Tax works differently — it is an annual declaration, due three months after your company's financial year-end. For a company on a calendar financial year ending 31 December, that puts the CIT return due 31 March of the following year. If your financial year ends on a different date — some companies run April-to-March or July-to-June cycles — count three months forward from that actual date, not from 31 December out of habit.

Larger companies also make quarterly CIT prepayments through the year rather than settling the full liability in one go at the annual declaration — instalments paid against the year's expected liability, reconciled against the actual figure when the annual return is filed. If your company falls into this category, the quarterly prepayment dates sit on top of the annual declaration date, not instead of it.

## Who each deadline actually applies to

Not every deadline on this list applies to every business, which is part of why a generic calendar reminder doesn't work as well as one built against your own filing profile. VAT deadlines only apply once you're VAT-registered — mandatory above RWF 20,000,000 in annual turnover, voluntary below it. PAYE deadlines only apply if you run payroll — a sole trader with no employees has no PAYE to remit. Withholding tax deadlines depend on the specific payments you make. CIT deadlines apply to companies, not to individuals or to small businesses paying the turnover-based lump sum instead of standard CIT. Knowing which subset of this list is actually yours is most of the work; the dates themselves are simple once you know that.

## What happens if you miss one

RRA applies both a late-filing penalty and a separate late-payment charge that accrues for every month a balance stays unpaid. The exact percentages aren't independently confirmed against an official RRA source in TaxIQ's own Penalty Calculator, which flags them as indicative rather than final for exactly that reason — this article won't state a number it can't stand behind either. What is certain, and worth planning around regardless of the exact rate: the charge exists, it compounds the longer a balance stays unpaid, and it applies whether the deadline was missed by one day or one month. There is no grace period built into "I filed a day late" that makes the charge smaller than "I filed a month late" by much — the structure rewards filing close to on time almost as much as filing exactly on time, and punishes drifting into "I'll get to it next week" the same way it punishes ignoring it entirely.

## Building your own filing calendar from scratch

If you're setting this up for the first time rather than relying on a tool, start from your own actual obligations rather than a generic template. List which taxes apply to you specifically — VAT if registered, PAYE if you employ anyone, CIT if you're a company — then mark the recurring monthly date for each, plus the one annual CIT date calculated from your actual financial year-end, not an assumed calendar year. Put the registration deadline for anything new on the list the day it becomes true, not months later when you happen to think of it.

The failure mode worth planning around specifically is a financial-year-end change. A company that switches its year-end — a common step when aligning with a parent company or an investor's reporting calendar — needs to recalculate its CIT declaration date from the new date, not the old one. This is exactly the kind of one-off change a static spreadsheet is least likely to catch, because nothing about the spreadsheet itself changes to flag it.

## A simple way to never miss one again

Twelve monthly VAT dates, twelve monthly PAYE dates if you run payroll, quarterly CIT prepayments if your company makes them, one annual CIT declaration, plus withholding tax if it applies to you — that's a genuinely large number of dates to hold in your head across multiple clients, or across your own company's other priorities. A spreadsheet works until someone forgets to update it after a financial year-end changes or a new filing obligation starts. TaxIQ's [Personalized Calendar](/tool-catalog/tool-personalized-calendar) tracks these against your own filing profile — your actual financial year-end, your actual filing obligations — so a due date shows up before it becomes a missed one, not after you've already opened a letter from RRA about it.`,
    faqs: [
      {
        question: 'When is VAT due in Rwanda?',
        answer: 'By the 15th of the month following the month the VAT was collected.',
      },
      {
        question: 'When is the CIT declaration due?',
        answer:
          "Three months after your company's financial year-end — 31 March for a company on a calendar financial year.",
      },
      {
        question: 'What happens if I file PAYE late?',
        answer:
          'RRA applies a late-filing penalty and an additional late-payment charge that accrues monthly on the unpaid balance.',
      },
      {
        question: 'Are VAT and PAYE deadlines the same date?',
        answer:
          "Yes — both fall on the 15th of the following month, so they're usually filed together.",
      },
    ],
  },
  {
    slug: 'cpa-vs-cat-rwanda',
    title: 'CPA vs CAT in Rwanda: Which Should You Start With?',
    seoTitle: 'CPA vs CAT in Rwanda: Which to Start With? | TaxIQ',
    metaDescription:
      'CPA and CAT lead to the same ICPAR membership by different roads. Entry requirements, paper counts, and which one actually fits where you are now.',
    primaryKeyword: 'CPA vs CAT Rwanda',
    excerpt:
      "Two ICPAR routes, two different starting points. What CAT actually is, how it compares to CPA, and whether you can move between them.",
    category: 'CPA Pathway',
    readMinutes: 6,
    relatedToolCode: 'tool-pathway-planner',
    relatedArticleSlug: 'how-to-become-a-cpa-in-rwanda',
    status: 'published',
    contentMd: `CPA and CAT both end at the same ICPAR membership. They start in very different places, and the right one to start with depends less on which is "better" and more on where you actually are right now.

## What CAT actually is

CAT — Certified Accounting Technician — is ICPAR's entry-level qualification, built for people who want a recognised accounting credential faster than the full CPA track, or who want a stepping stone into CPA without committing to all 18 papers up front. It is a real, standalone qualification in its own right, not a watered-down preview of CPA — a CAT holder is employable as an accounting technician on the strength of CAT alone, whether or not they ever go on to CPA.

The confusion candidates run into is treating CAT as a mandatory first step. It isn't. Someone with a relevant degree can go straight into CPA at Foundation level and never touch CAT. CAT exists for the candidates for whom that direct route isn't available yet, or isn't the right call for other reasons — time, cost, or simply wanting a credential sooner rather than later.

## Entry requirements, side by side

CPA assumes a higher starting point — typically a relevant degree from a recognised university, or ICPAR's own non-degree entry route for candidates who don't have one. CAT is built to be reachable without a degree from the outset, which is the main reason candidates choose it as a starting point rather than a final destination: it doesn't ask you to already have the qualification-adjacent credential that CPA's non-degree entry route still expects.

In practice this means the decision often isn't "CPA vs CAT" in the abstract — it's "do I have degree-level entry right now, or don't I." If you do, the comparison is really about pace and cost, covered below. If you don't, CAT is frequently the more direct route into the profession than waiting to qualify for CPA's non-degree entry requirements first.

## Paper count and time to completion

CPA runs 18 papers across three levels — Foundation, Intermediate, Advanced. CAT is a smaller syllabus focused on the practical accounting and bookkeeping skills a technician role actually needs day to day: recording transactions, preparing basic financial statements, and the working knowledge a technician-level role in a finance team requires, rather than the strategic and advanced technical material CPA's Advanced level covers.

Because the syllabus is smaller, CAT takes meaningfully less time to complete than the full CPA track under the same exam-sitting constraints — the same two sittings a year, June and December, apply to both qualifications, so the difference in time-to-completion comes almost entirely from having fewer papers to clear, not from a faster pace per paper.

## Can you move from CAT to CPA later?

Yes. CAT is designed as a progression route, not a dead end, and this is the detail that makes it a genuinely low-risk starting point rather than a fork in the road you can't undo. Papers already passed at CAT level typically carry exemption weight into the equivalent CPA Foundation papers, so moving up later isn't starting from zero — you're not repaying the two years you spent qualifying as a CAT holder, you're building on them.

This progression path is also why "start with CAT" is a reasonable answer even for someone who ultimately wants full CPA membership: it gets you a recognised, employable credential and income sooner, while the CPA door stays open behind you rather than closing.

## A concrete way to think about it

Picture two candidates. The first has a business degree, no professional accounting exposure yet, and wants to end up as a fully qualified CPA managing a finance function. Going straight into CPA Foundation is the direct route — nothing about CAT would get them there faster, since they already clear the entry bar CAT exists to work around.

The second left school after secondary level, is already working in a bookkeeping or accounts-assistant role, and wants a credential that reflects the practical skill they're already using day to day, without waiting years for a CPA-length qualification to catch up to where their career already is. CAT is built for exactly this case — a real, employable credential on a shorter timeline, with CPA still available afterward if their goals change.

Most real candidates sit somewhere between these two extremes, which is exactly why "it depends" is the honest answer rather than a dodge — but it depends on knowable things: your current entry qualification, your timeline, and whether you want a credential sooner or the largest possible qualification eventually.

## Which one fits you

If you know you want full CPA membership and have — or can get — degree-level entry, going straight to CPA skips a step that would otherwise just delay the qualification you actually want. If you want to start working and earning as an accounting technician sooner, or you don't have degree-level entry yet, CAT gets you qualified faster and leaves the CPA door open for later. Neither answer is wrong — they're solving for different constraints, time versus final destination.

Run both routes through [TaxIQ's Pathway Planner](/tool-catalog/tool-pathway-planner) before deciding — seeing your own timeline for each, side by side, against your actual starting qualifications, is more useful than a general rule of thumb that doesn't know what you're starting from. Once you've picked a route, [How to Become a CPA in Rwanda](/articles/how-to-become-a-cpa-in-rwanda) walks through the registration process in detail.`,
    faqs: [
      {
        question: 'Is CAT easier than CPA?',
        answer:
          "CAT covers a smaller syllabus focused on practical accounting skills, so it's faster to complete — but that isn't the same as being a shortcut version of CPA content.",
      },
      {
        question: 'Do I need a degree to start CAT?',
        answer: "No. CAT is ICPAR's entry-level qualification and doesn't require degree-level entry.",
      },
      {
        question: 'Can CAT papers count toward CPA?',
        answer:
          'Yes — papers passed at CAT level typically carry exemption weight into equivalent CPA Foundation papers.',
      },
      {
        question: 'Which is faster, CPA or CAT?',
        answer: "CAT, because it's a smaller syllabus. CPA is the larger 18-paper qualification.",
      },
    ],
  },
  {
    slug: 'rwanda-corporate-tax-rate-28-percent',
    title: "Rwanda's Corporate Tax Is 28%, Not 30%: What Changed",
    seoTitle: 'Rwanda Corporate Tax Is 28%, Not 30% | TaxIQ',
    metaDescription:
      'Rwanda cut its standard corporate tax rate to 28% under Law No. 051/2023. Most calculators and guides still say 30% — here is what actually changed.',
    primaryKeyword: 'Rwanda corporate income tax rate',
    excerpt:
      "Rwanda's standard CIT rate is 28%, not 30% — what the law changed, why the old figure is still everywhere, and who actually pays a different rate.",
    category: 'Tax Practice',
    readMinutes: 5,
    relatedToolCode: 'tool-tax-calculator',
    relatedArticleSlug: 'rwanda-tax-deadlines-2026',
    status: 'published',
    contentMd: `Rwanda's standard corporate income tax rate is 28%. If you've seen 30% quoted — in a guide, a comparison table, an old calculator — that number is out of date.

## What changed, and when

Law No. 051/2023 set Rwanda's standard Corporate Income Tax rate at 28%, effective from 2024 income. Before that, the standard rate was 30% — the same headline figure most of Rwanda's neighbours still use. This isn't a special incentive rate, a temporary discount, or a reduced rate reserved for qualifying companies. 28% is the standard rate every ordinary company pays, the same way 30% used to be before the law changed. Nothing about qualifying for it — no application, no election, no minimum investment. If your company files a normal CIT return in Rwanda, 28% is the rate that applies to it.

The law also left two other CIT-adjacent rules unchanged, which matters for anyone modelling a full year's liability rather than just the headline rate: losses can still be carried forward for five years, and the annual CIT return is still due three months after your company's financial year-end. The rate moved; the surrounding mechanics didn't.

## Why 30% is still everywhere online

Tax guides, comparison tables, and calculators get written once and rarely revisited. A page published before 2024 that said "Rwanda CIT: 30%" was correct when it was written and has simply never been updated since — nobody goes back and re-verifies a fact that already ranks well in search results, because there's no obvious signal that it's gone stale. And because that page ranks well, newer content copies the figure from it rather than checking the original law, and the error propagates forward into content that was written after the change actually happened.

The regional comparison makes this worse, not better. Kenya, Uganda, and Tanzania all still apply a 30% standard corporate tax rate, so a "CIT rates across East Africa" table that lists Rwanda at 30% alongside its neighbours doesn't look wrong at a glance — it looks consistent. That internal consistency is exactly what lets an outdated figure survive: nothing about the table contradicts itself, it just quietly contradicts the actual law. Rwanda is now the one country in that four-way comparison where the number moved, which is precisely the kind of change a static, unmaintained table is least likely to catch.

## Why this matters beyond the number itself

A two-point rate difference sounds small until it's applied to an actual profit figure across a full financial year, and it compounds further when it factors into an investment decision that compares Rwanda against a neighbouring country. A regional investor modelling after-tax returns across Rwanda, Kenya, Uganda, and Tanzania using a stale 30% figure for Rwanda is systematically understating how attractive Rwanda's after-tax position actually is relative to its neighbours — the kind of quiet analytical error that doesn't announce itself, because 30% is still a perfectly plausible-looking number for the region.

## Who actually pays a different rate

Newly listed companies get a genuine incentive rate, distinct from the 28% standard: 20% for five years if at least 40% of the company's shares are publicly held, or 25% for five years at 30% public float. These are real, named incentives tied to a specific condition — going public on the exchange — not a general "effective rate" every company can claim through generic tax planning.

Small businesses under RWF 20 million turnover pay a 3% lump sum on turnover instead of standard CIT entirely. This is worth being precise about: it isn't a discounted CIT rate, it's a different tax base altogether — turnover instead of taxable profit — so comparing "3%" against "28%" as if they're the same kind of number is comparing the wrong things.

Outside these specific, named categories — newly listed companies and small businesses under the turnover threshold — 28% is the number for an ordinary Rwandan company.

## The line that matters more than the headline rate

For a company close to the RWF 20,000,000 turnover threshold, the more consequential decision usually isn't the CIT rate at all — it's whether the business falls under the small-business 3% turnover-based regime or under standard CIT in the first place. A company just below the threshold pays 3% of turnover regardless of profit margin; a company just above it pays 28% of taxable profit, which can be a smaller or larger number than the turnover-based figure depending entirely on how profitable that specific business actually is. Comparing "3%" to "28%" as though the lower number always wins misses that they're taxing two completely different bases — a low-margin, high-turnover business can genuinely owe more under the 3% regime than it would under 28% of a thin profit margin.

## What this means for your CIT return

If you're preparing a CIT declaration, filing software, a client proposal, or a comparison against another East African country, 28% is the figure to cite for a standard Rwandan company — not 30%, and not an "effective rate after incentives" framing that implies 28% is something a company has to qualify for or plan its way into. It's the baseline rate, full stop, the same way 30% used to be the baseline before Law No. 051/2023 took effect.

Run your own numbers on TaxIQ's [Tax Calculator](/tool-interface-screen) rather than carrying a headline figure in your head across client conversations, and see [Rwanda Tax Deadlines 2026](/articles/rwanda-tax-deadlines-2026) for exactly when that return is due once you know the rate that applies to it.`,
    faqs: [
      {
        question: "Is Rwanda's corporate tax rate 28% or 30%?",
        answer:
          '28% — the standard rate since Law No. 051/2023 took effect for 2024 income. 30% was the rate before that.',
      },
      {
        question: 'Do all companies in Rwanda pay 28% CIT?',
        answer:
          'Most do. Newly listed companies get 20% or 25% for five years depending on public float, and small businesses under RWF 20 million turnover pay a 3% turnover-based lump sum instead.',
      },
      {
        question: "How does Rwanda's CIT rate compare to its neighbours?",
        answer:
          'Lower. Kenya, Uganda, and Tanzania all currently apply a 30% standard corporate tax rate.',
      },
      {
        question: 'Where is the 28% rate legally set?',
        answer: 'Law No. 051/2023, effective for income earned from 2024 onward.',
      },
    ],
  },
];

let published = 0;
let drafted = 0;

for (const a of ARTICLES) {
  const [existing] = await conn.execute(`SELECT id FROM articles WHERE slug = ? LIMIT 1`, [a.slug]);

  const publishedAtSql = a.status === 'published' ? 'NOW()' : 'NULL';

  if (existing.length > 0) {
    await conn.execute(
      `UPDATE articles SET title=?, seo_title=?, meta_description=?, primary_keyword=?, excerpt=?,
              content_md=?, category=?, read_minutes=?, related_tool_code=?, related_article_slug=?,
              status=?, published_at = COALESCE(published_at, ${a.status === 'published' ? 'NOW()' : 'NULL'})
        WHERE slug = ?`,
      [
        a.title, a.seoTitle, a.metaDescription, a.primaryKeyword, a.excerpt,
        a.contentMd, a.category, a.readMinutes, a.relatedToolCode, a.relatedArticleSlug,
        a.status, a.slug,
      ]
    );
  } else {
    await conn.execute(
      `INSERT INTO articles
         (slug, title, seo_title, meta_description, primary_keyword, excerpt, content_md,
          category, read_minutes, related_tool_code, related_article_slug, status, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${publishedAtSql})`,
      [
        a.slug, a.title, a.seoTitle, a.metaDescription, a.primaryKeyword, a.excerpt, a.contentMd,
        a.category, a.readMinutes, a.relatedToolCode, a.relatedArticleSlug, a.status,
      ]
    );
  }

  const [[row]] = await conn.query(`SELECT id FROM articles WHERE slug = ? LIMIT 1`, [a.slug]);
  await conn.execute(`DELETE FROM article_faqs WHERE article_id = ?`, [row.id]);
  let order = 0;
  for (const faq of a.faqs) {
    await conn.execute(
      `INSERT INTO article_faqs (article_id, question, answer, sort_order) VALUES (?, ?, ?, ?)`,
      [row.id, faq.question, faq.answer, order++]
    );
  }

  if (a.status === 'published') published++;
  else drafted++;
  console.log(`  ${a.status === 'published' ? 'published' : 'draft    '} — ${a.slug}`);
}

console.log(`\nSeeded ${ARTICLES.length} articles: ${published} published, ${drafted} draft.`);
await conn.end();
