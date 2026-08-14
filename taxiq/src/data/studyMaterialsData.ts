// Study Materials Data — 18 CPA/CAT Papers × 4 Countries
// All downloads are static/frontend — content is generated as text blobs

export type Country = 'Rwanda' | 'Kenya' | 'Uganda' | 'Tanzania';
export type MaterialType = 'revision-guide' | 'formula-sheet' | 'practice-questions';
export type PaperLevel = 'foundation' | 'intermediate' | 'advanced';

export interface StudyMaterial {
  type: MaterialType;
  label: string;
  description: string;
  pages: number;
  content: string; // text content for download
}

export interface CpaPaper {
  id: string;
  code: string;
  name: string;
  level: PaperLevel;
  studyHours: number;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Very Hard';
  topics: string[];
  examTip: string;
  materials: Record<Country, StudyMaterial[]>;
}

// ─── Helper: generate material content ───────────────────────────────────────

function revisionGuide(
  paperName: string,
  code: string,
  country: Country,
  topics: string[],
  tip: string
): string {
  const body = topics
    .map(
      (t, i) => `
TOPIC ${i + 1}: ${t}
${'─'.repeat(50)}
Key Concepts:
• Definition and scope of ${t}
• Regulatory framework applicable in ${country}
• Common exam scenarios and how to approach them
• Worked example with step-by-step solution
• Common mistakes to avoid

Practice Checklist:
□ Can I define all key terms without notes?
□ Can I apply the concept to a numerical example?
□ Have I reviewed past exam questions on this topic?
`
    )
    .join('\n');

  return `TAXIQ AFRICA — REVISION GUIDE
${'═'.repeat(60)}
Paper: ${code} — ${paperName}
Country: ${country}
Generated: ${new Date().toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })}
${'═'.repeat(60)}

HOW TO USE THIS GUIDE
─────────────────────
This revision guide covers all examinable topics for ${code} as
per the ${country === 'Rwanda' ? 'ICPAR' : country === 'Kenya' ? 'KASNEB' : country === 'Uganda' ? 'ICPAU' : 'NBAA'} syllabus.
Work through each topic systematically. Tick off topics as you
master them. Revisit weak areas 48 hours before the exam.

EXAM TIP
─────────
${tip}

TOPIC BREAKDOWN
${'═'.repeat(60)}
${body}

FINAL REVISION CHECKLIST
${'═'.repeat(60)}
□ Reviewed all ${topics.length} topic areas
□ Attempted at least 2 past exam questions per topic
□ Reviewed examiner reports for common errors
□ Prepared summary notes (max 1 page per topic)
□ Completed at least one full mock exam under timed conditions

─────────────────────────────────────────────────────────────
TaxIQ Africa | taxiq.africa | Study Smart. Pass First Time.
─────────────────────────────────────────────────────────────`;
}

function formulaSheet(paperName: string, code: string, country: Country, topics: string[]): string {
  const countryTax = {
    Rwanda: { vat: '18%', cit: '28%', paye_top: '30%', currency: 'RWF', authority: 'RRA' },
    Kenya: { vat: '16%', cit: '30%', paye_top: '35%', currency: 'KES', authority: 'KRA' },
    Uganda: { vat: '18%', cit: '30%', paye_top: '40%', currency: 'UGX', authority: 'URA' },
    Tanzania: { vat: '18%', cit: '30%', paye_top: '30%', currency: 'TZS', authority: 'TRA' },
  }[country];

  return `TAXIQ AFRICA — FORMULA SHEET & QUICK REFERENCE
${'═'.repeat(60)}
Paper: ${code} — ${paperName}
Country: ${country} | Authority: ${countryTax.authority}
${'═'.repeat(60)}

${country.toUpperCase()} TAX RATES (Current Sitting)
─────────────────────────────────────────────────────
VAT Standard Rate .............. ${countryTax.vat}
Corporate Income Tax ........... ${countryTax.cit}
PAYE Top Marginal Rate ......... ${countryTax.paye_top}
Currency ...................... ${countryTax.currency}

CORE FINANCIAL FORMULAS
─────────────────────────────────────────────────────
Net Present Value (NPV)
  NPV = Σ [CFt / (1 + r)^t] − Initial Investment

Internal Rate of Return (IRR)
  IRR = r where NPV = 0
  Interpolation: IRR = L + [NPVl / (NPVl − NPVh)] × (H − L)

Payback Period
  Payback = Initial Investment / Annual Cash Flow

Accounting Rate of Return (ARR)
  ARR = (Average Annual Profit / Average Investment) × 100

Working Capital
  Current Ratio = Current Assets / Current Liabilities
  Quick Ratio = (Current Assets − Inventory) / Current Liabilities
  Working Capital = Current Assets − Current Liabilities

Profitability
  Gross Profit Margin = (Gross Profit / Revenue) × 100
  Net Profit Margin = (Net Profit / Revenue) × 100
  ROCE = (EBIT / Capital Employed) × 100
  EPS = (Profit after tax − Preference dividends) / Weighted avg shares

COST ACCOUNTING FORMULAS
─────────────────────────────────────────────────────
Contribution = Selling Price − Variable Cost
Break-Even Point (units) = Fixed Costs / Contribution per unit
Break-Even Point (revenue) = Fixed Costs / C/S Ratio
Margin of Safety = (Actual Sales − BEP Sales) / Actual Sales × 100
Absorption Rate = Budgeted Overheads / Budgeted Activity Level

VARIANCE ANALYSIS
─────────────────────────────────────────────────────
Material Price Variance = (SP − AP) × AQ purchased
Material Usage Variance = (SQ − AQ) × SP
Labour Rate Variance = (SR − AR) × AH worked
Labour Efficiency Variance = (SH − AH) × SR
Fixed OH Volume Variance = (Actual output × Std rate) − Budgeted OH

TAXATION FORMULAS (${country})
─────────────────────────────────────────────────────
VAT Payable = Output VAT − Input VAT
PAYE = Gross Pay × Applicable Band Rate − Tax Credits
CIT = Taxable Profit × ${countryTax.cit}
WHT = Gross Payment × Applicable WHT Rate
Penalty (late filing) = Fixed Penalty + % of Tax Due

TOPICS COVERED IN THIS PAPER
─────────────────────────────────────────────────────
${topics.map((t, i) => `${i + 1}. ${t}`).join('\n')}

─────────────────────────────────────────────────────────────
TaxIQ Africa | taxiq.africa | Formula Sheet — Keep for Exam Prep
─────────────────────────────────────────────────────────────`;
}

function practiceQuestions(
  paperName: string,
  code: string,
  country: Country,
  topics: string[]
): string {
  const authority = { Rwanda: 'ICPAR', Kenya: 'KASNEB', Uganda: 'ICPAU', Tanzania: 'NBAA' }[
    country
  ];
  const currency = { Rwanda: 'RWF', Kenya: 'KES', Uganda: 'UGX', Tanzania: 'TZS' }[country];

  const questions = topics
    .map(
      (topic, i) => `
QUESTION ${i + 1} — ${topic.toUpperCase()}
${'─'.repeat(50)}
(${i % 2 === 0 ? '20' : '15'} Marks)

${
  i % 3 === 0
    ? `
(a) Define "${topic}" and explain its significance in the context of ${country} professional practice.
    (5 marks)

(b) ${currency === 'RWF' ? 'RwandaCo Ltd' : currency === 'KES' ? 'KenyaCo Ltd' : currency === 'UGX' ? 'UgandaCo Ltd' : 'TanzaniaCo Ltd'} has the following data for the year ended 31 December 2024:
    [Relevant financial data would be provided in the actual exam]
    Required: Calculate and comment on the ${topic} implications.
    (10 marks)

(c) Discuss TWO challenges facing ${authority} members when applying ${topic} principles.
    (5 marks)
`
    : i % 3 === 1
      ? `
(a) Explain the regulatory framework governing ${topic} in ${country}.
    (6 marks)

(b) A client approaches you with the following scenario relating to ${topic}:
    [Scenario details would be provided in the actual exam]
    Required: Advise the client, citing relevant legislation.
    (9 marks)
`
      : `
(a) Compare and contrast the treatment of ${topic} under ${authority} standards versus international best practice.
    (8 marks)

(b) Prepare the relevant ${topic} workings for the following entity:
    [Data would be provided in the actual exam]
    (7 marks)
`
}

SUGGESTED ANSWER APPROACH:
• Read the requirement carefully before attempting
• Show all workings — marks are awarded for method
• Reference relevant legislation/standards where applicable
• Time allocation: approximately ${i % 2 === 0 ? '36' : '27'} minutes
`
    )
    .join('\n');

  return `TAXIQ AFRICA — PRACTICE QUESTIONS
${'═'.repeat(60)}
Paper: ${code} — ${paperName}
Country: ${country} | Body: ${authority}
Total Questions: ${topics.length} | Estimated Time: ${topics.length * 30} minutes
${'═'.repeat(60)}

INSTRUCTIONS TO CANDIDATES
─────────────────────────────────────────────────────
1. Answer ALL questions unless otherwise instructed.
2. Show all workings clearly — marks are awarded for method.
3. Where calculations are required, use ${currency} unless stated.
4. Reference relevant ${country} legislation and ${authority} standards.
5. Time yourself strictly — exam conditions apply.

${'═'.repeat(60)}
SECTION A — COMPULSORY QUESTIONS
${'═'.repeat(60)}
${questions}

${'═'.repeat(60)}
MARKING GUIDANCE
${'═'.repeat(60)}
Pass Mark: 50% | Distinction: 70%+
Review your answers against the ${authority} model answers.
Focus on areas where you lost marks — these are your exam risks.

NEXT STEPS
─────────────────────────────────────────────────────
□ Mark your answers honestly
□ Identify weak topics (< 50% score per question)
□ Re-read revision guide for weak areas
□ Attempt a full mock exam under timed conditions
□ Review ${authority} examiner reports for this paper

─────────────────────────────────────────────────────────────
TaxIQ Africa | taxiq.africa | Practice Questions — ${code}
─────────────────────────────────────────────────────────────`;
}

// ─── Build materials for a paper ─────────────────────────────────────────────

function buildMaterials(
  paperName: string,
  code: string,
  topics: string[],
  tip: string
): Record<Country, StudyMaterial[]> {
  const countries: Country[] = ['Rwanda', 'Kenya', 'Uganda', 'Tanzania'];
  const result = {} as Record<Country, StudyMaterial[]>;
  for (const country of countries) {
    result[country] = [
      {
        type: 'revision-guide',
        label: 'Revision Guide',
        description: `Comprehensive topic-by-topic revision notes for ${code} — ${country} syllabus`,
        pages: topics.length * 4 + 2,
        content: revisionGuide(paperName, code, country, topics, tip),
      },
      {
        type: 'formula-sheet',
        label: 'Formula Sheet',
        description: `Key formulas, tax rates, and quick-reference data for ${country}`,
        pages: 3,
        content: formulaSheet(paperName, code, country, topics),
      },
      {
        type: 'practice-questions',
        label: 'Practice Questions',
        description: `${topics.length} exam-style questions with marking guidance — ${country} context`,
        pages: topics.length * 2 + 3,
        content: practiceQuestions(paperName, code, country, topics),
      },
    ];
  }
  return result;
}

// ─── 18 CPA/CAT Papers ───────────────────────────────────────────────────────

export const CPA_PAPERS_WITH_MATERIALS: CpaPaper[] = [
  // ── FOUNDATION LEVEL 1 (4 papers) ──────────────────────────────────────────
  {
    id: 'f1-1',
    code: 'F1.1',
    name: 'Business Mathematics & Quantitative Methods',
    level: 'foundation',
    studyHours: 80,
    difficulty: 'Medium',
    topics: [
      'Arithmetic & Algebra',
      'Statistics & Probability',
      'Financial Mathematics',
      'Linear Programming',
    ],
    examTip: 'Focus on probability distributions and financial math — highest exam weighting.',
    materials: buildMaterials(
      'Business Mathematics & Quantitative Methods',
      'F1.1',
      [
        'Arithmetic & Algebra',
        'Statistics & Probability',
        'Financial Mathematics',
        'Linear Programming',
      ],
      'Focus on probability distributions and financial math — highest exam weighting.'
    ),
  },
  {
    id: 'f1-2',
    code: 'F1.2',
    name: 'Introduction to Law',
    level: 'foundation',
    studyHours: 60,
    difficulty: 'Easy',
    topics: ['Contract Law', 'Business Law', 'Agency Law', 'Employment Law'],
    examTip: 'Memorize key case law principles. Country-specific legislation tested heavily.',
    materials: buildMaterials(
      'Introduction to Law',
      'F1.2',
      ['Contract Law', 'Business Law', 'Agency Law', 'Employment Law'],
      'Memorize key case law principles. Country-specific legislation tested heavily.'
    ),
  },
  {
    id: 'f1-3',
    code: 'F1.3',
    name: 'Financial Accounting',
    level: 'foundation',
    studyHours: 100,
    difficulty: 'Hard',
    topics: [
      'Double Entry Bookkeeping',
      'Trial Balance & Adjustments',
      'Financial Statements',
      'IAS Standards Basics',
    ],
    examTip: 'Most failed Foundation paper. Practice journal entries daily. IFRS basics essential.',
    materials: buildMaterials(
      'Financial Accounting',
      'F1.3',
      [
        'Double Entry Bookkeeping',
        'Trial Balance & Adjustments',
        'Financial Statements',
        'IAS Standards Basics',
      ],
      'Most failed Foundation paper. Practice journal entries daily. IFRS basics essential.'
    ),
  },
  {
    id: 'f1-4',
    code: 'F1.4',
    name: 'Business Management, Ethics & Entrepreneurship',
    level: 'foundation',
    studyHours: 60,
    difficulty: 'Easy',
    topics: [
      'Management Theories',
      'Ethics Frameworks',
      'Entrepreneurship',
      'Corporate Governance',
    ],
    examTip: 'Ethics scenarios are application-based. Read the professional body Code of Ethics.',
    materials: buildMaterials(
      'Business Management, Ethics & Entrepreneurship',
      'F1.4',
      ['Management Theories', 'Ethics Frameworks', 'Entrepreneurship', 'Corporate Governance'],
      'Ethics scenarios are application-based. Read the professional body Code of Ethics.'
    ),
  },
  // ── FOUNDATION LEVEL 2 (4 papers) ──────────────────────────────────────────
  {
    id: 'f2-1',
    code: 'F2.1',
    name: 'Management Accounting',
    level: 'foundation',
    studyHours: 90,
    difficulty: 'Medium',
    topics: [
      'Cost Classification',
      'Budgeting & Forecasting',
      'Variance Analysis',
      'Decision Making',
    ],
    examTip: 'Master variance analysis — always tested. Link to F1.3 Financial Accounting.',
    materials: buildMaterials(
      'Management Accounting',
      'F2.1',
      ['Cost Classification', 'Budgeting & Forecasting', 'Variance Analysis', 'Decision Making'],
      'Master variance analysis — always tested. Link to F1.3 Financial Accounting.'
    ),
  },
  {
    id: 'f2-2',
    code: 'F2.2',
    name: 'Economics & Business Environment',
    level: 'foundation',
    studyHours: 70,
    difficulty: 'Medium',
    topics: ['Microeconomics', 'Macroeconomics', 'Market Structures', 'EAC Economic Environment'],
    examTip:
      'Regional and country-specific context questions are common. Follow central bank policy.',
    materials: buildMaterials(
      'Economics & Business Environment',
      'F2.2',
      ['Microeconomics', 'Macroeconomics', 'Market Structures', 'EAC Economic Environment'],
      'Regional and country-specific context questions are common. Follow central bank policy.'
    ),
  },
  {
    id: 'f2-3',
    code: 'F2.3',
    name: 'Information Systems',
    level: 'foundation',
    studyHours: 55,
    difficulty: 'Easy',
    topics: [
      'IS Concepts & Architecture',
      'Database Systems',
      'IT Controls & Governance',
      'Cybersecurity Basics',
    ],
    examTip: 'Conceptual paper — understand IS controls and audit trail concepts.',
    materials: buildMaterials(
      'Information Systems',
      'F2.3',
      [
        'IS Concepts & Architecture',
        'Database Systems',
        'IT Controls & Governance',
        'Cybersecurity Basics',
      ],
      'Conceptual paper — understand IS controls and audit trail concepts.'
    ),
  },
  {
    id: 'f2-4',
    code: 'F2.4',
    name: 'Taxation',
    level: 'foundation',
    studyHours: 85,
    difficulty: 'Hard',
    topics: [
      'Tax System Overview',
      'PAYE & Employment Income',
      'VAT & EBM',
      'Corporate Income Tax',
      'Withholding Tax',
    ],
    examTip:
      'Use TaxIQ calculators to practice. Know current tax bands and rates for your country.',
    materials: buildMaterials(
      'Taxation',
      'F2.4',
      [
        'Tax System Overview',
        'PAYE & Employment Income',
        'VAT & EBM',
        'Corporate Income Tax',
        'Withholding Tax',
      ],
      'Use TaxIQ calculators to practice. Know current tax bands and rates for your country.'
    ),
  },
  // ── INTERMEDIATE (4 papers) ─────────────────────────────────────────────────
  {
    id: 'i1-1',
    code: 'I1.1',
    name: 'Managerial Finance',
    level: 'intermediate',
    studyHours: 95,
    difficulty: 'Hard',
    topics: [
      'Capital Budgeting',
      'Working Capital Management',
      'Cost of Capital',
      'Business Valuation',
    ],
    examTip: 'NPV/IRR calculations always tested. Practice under timed conditions.',
    materials: buildMaterials(
      'Managerial Finance',
      'I1.1',
      ['Capital Budgeting', 'Working Capital Management', 'Cost of Capital', 'Business Valuation'],
      'NPV/IRR calculations always tested. Practice under timed conditions.'
    ),
  },
  {
    id: 'i1-2',
    code: 'I1.2',
    name: 'Financial Reporting',
    level: 'intermediate',
    studyHours: 110,
    difficulty: 'Hard',
    topics: [
      'IFRS Standards',
      'Group Consolidation',
      'Financial Instruments (IFRS 9)',
      'Revenue Recognition (IFRS 15)',
    ],
    examTip: 'Most challenging Intermediate paper. IFRS 9, 15, 16 are key. Past papers essential.',
    materials: buildMaterials(
      'Financial Reporting',
      'I1.2',
      [
        'IFRS Standards',
        'Group Consolidation',
        'Financial Instruments (IFRS 9)',
        'Revenue Recognition (IFRS 15)',
      ],
      'Most challenging Intermediate paper. IFRS 9, 15, 16 are key. Past papers essential.'
    ),
  },
  {
    id: 'i1-3',
    code: 'I1.3',
    name: 'Company Law',
    level: 'intermediate',
    studyHours: 65,
    difficulty: 'Medium',
    topics: [
      'Company Formation & Constitution',
      'Directors Duties & Liability',
      'Shares & Debentures',
      'Insolvency & Winding Up',
    ],
    examTip: 'Know the Companies Act for your country. Director liability rules are always tested.',
    materials: buildMaterials(
      'Company Law',
      'I1.3',
      [
        'Company Formation & Constitution',
        'Directors Duties & Liability',
        'Shares & Debentures',
        'Insolvency & Winding Up',
      ],
      'Know the Companies Act for your country. Director liability rules are always tested.'
    ),
  },
  {
    id: 'i1-4',
    code: 'I1.4',
    name: 'Auditing',
    level: 'intermediate',
    studyHours: 90,
    difficulty: 'Hard',
    topics: [
      'Audit Risk & Planning',
      'ISA Standards',
      'Audit Evidence & Procedures',
      'Audit Reporting',
    ],
    examTip:
      'ISA 315, 330, 700 series are most tested. Link risk assessment to evidence procedures.',
    materials: buildMaterials(
      'Auditing',
      'I1.4',
      ['Audit Risk & Planning', 'ISA Standards', 'Audit Evidence & Procedures', 'Audit Reporting'],
      'ISA 315, 330, 700 series are most tested. Link risk assessment to evidence procedures.'
    ),
  },
  // ── ADVANCED (6 papers) ─────────────────────────────────────────────────────
  {
    id: 'a2-1',
    code: 'A2.1',
    name: 'Strategic Management',
    level: 'advanced',
    studyHours: 80,
    difficulty: 'Medium',
    topics: [
      'Strategic Analysis (PESTEL/SWOT)',
      'Competitive Strategy',
      'Strategy Implementation',
      'Change Management',
    ],
    examTip: 'Application-based paper. Use real-world business context in answers.',
    materials: buildMaterials(
      'Strategic Management',
      'A2.1',
      [
        'Strategic Analysis (PESTEL/SWOT)',
        'Competitive Strategy',
        'Strategy Implementation',
        'Change Management',
      ],
      'Application-based paper. Use real-world business context in answers.'
    ),
  },
  {
    id: 'a2-2',
    code: 'A2.2',
    name: 'Advanced Financial Reporting',
    level: 'advanced',
    studyHours: 120,
    difficulty: 'Very Hard',
    topics: [
      'Complex Group Consolidations',
      'Business Combinations (IFRS 3)',
      'Financial Instruments',
      'Sustainability Reporting',
    ],
    examTip: 'Most difficult CPA paper. Group accounts and IFRS 3 always tested. Practice daily.',
    materials: buildMaterials(
      'Advanced Financial Reporting',
      'A2.2',
      [
        'Complex Group Consolidations',
        'Business Combinations (IFRS 3)',
        'Financial Instruments',
        'Sustainability Reporting',
      ],
      'Most difficult CPA paper. Group accounts and IFRS 3 always tested. Practice daily.'
    ),
  },
  {
    id: 'a2-3',
    code: 'A2.3',
    name: 'Advanced Taxation',
    level: 'advanced',
    studyHours: 100,
    difficulty: 'Hard',
    topics: [
      'International Taxation',
      'Transfer Pricing',
      'Tax Planning & Avoidance',
      'Double Tax Agreements',
    ],
    examTip: "DTA and transfer pricing are growing exam areas. Know your country's treaty network.",
    materials: buildMaterials(
      'Advanced Taxation',
      'A2.3',
      [
        'International Taxation',
        'Transfer Pricing',
        'Tax Planning & Avoidance',
        'Double Tax Agreements',
      ],
      "DTA and transfer pricing are growing exam areas. Know your country's treaty network."
    ),
  },
  {
    id: 'a2-4',
    code: 'A2.4',
    name: 'Advanced Audit & Assurance',
    level: 'advanced',
    studyHours: 90,
    difficulty: 'Hard',
    topics: [
      'Quality Control (ISQM 1 & 2)',
      'Group Audits',
      'Forensic Audit',
      'Audit of Public Interest Entities',
    ],
    examTip:
      'ISQM 1 & 2 now examinable. Know the audit quality framework for your professional body.',
    materials: buildMaterials(
      'Advanced Audit & Assurance',
      'A2.4',
      [
        'Quality Control (ISQM 1 & 2)',
        'Group Audits',
        'Forensic Audit',
        'Audit of Public Interest Entities',
      ],
      'ISQM 1 & 2 now examinable. Know the audit quality framework for your professional body.'
    ),
  },
  {
    id: 'a2-5',
    code: 'A2.5',
    name: 'Public Sector Accounting & Finance',
    level: 'advanced',
    studyHours: 85,
    difficulty: 'Medium',
    topics: [
      'IPSAS Standards',
      'Public Budget Cycle',
      'Government Financial Reporting',
      'Public Sector Audit',
    ],
    examTip:
      "IPSAS 1, 2, 3 are foundation. Know your country's public finance management legislation.",
    materials: buildMaterials(
      'Public Sector Accounting & Finance',
      'A2.5',
      [
        'IPSAS Standards',
        'Public Budget Cycle',
        'Government Financial Reporting',
        'Public Sector Audit',
      ],
      "IPSAS 1, 2, 3 are foundation. Know your country's public finance management legislation."
    ),
  },
  {
    id: 'a2-6',
    code: 'A2.6',
    name: 'Case Study',
    level: 'advanced',
    studyHours: 150,
    difficulty: 'Very Hard',
    topics: [
      'Integration of All Papers',
      'Professional Judgment',
      'Report & Memo Writing',
      'Ethics Application',
    ],
    examTip: 'Sit all other Advanced papers first. Integrative — practice with past case studies.',
    materials: buildMaterials(
      'Case Study',
      'A2.6',
      [
        'Integration of All Papers',
        'Professional Judgment',
        'Report & Memo Writing',
        'Ethics Application',
      ],
      'Sit all other Advanced papers first. Integrative — practice with past case studies.'
    ),
  },
];

export const COUNTRIES: Country[] = ['Rwanda', 'Kenya', 'Uganda', 'Tanzania'];

export const COUNTRY_CONFIG: Record<
  Country,
  { flag: string; authority: string; currency: string; color: string; bg: string }
> = {
  Rwanda: {
    flag: '🇷🇼',
    authority: 'ICPAR',
    currency: 'RWF',
    color: 'text-blue-600 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
  },
  Kenya: {
    flag: '🇰🇪',
    authority: 'KASNEB',
    currency: 'KES',
    color: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
  },
  Uganda: {
    flag: '🇺🇬',
    authority: 'ICPAU',
    currency: 'UGX',
    color: 'text-yellow-600 dark:text-yellow-400',
    bg: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800',
  },
  Tanzania: {
    flag: '🇹🇿',
    authority: 'NBAA',
    currency: 'TZS',
    color: 'text-green-600 dark:text-green-400',
    bg: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
  },
};

export const MATERIAL_CONFIG: Record<MaterialType, { icon: string; color: string; bg: string }> = {
  'revision-guide': { icon: '📖', color: 'text-primary', bg: 'bg-primary/10 border-primary/20' },
  'formula-sheet': { icon: '🔢', color: 'text-accent', bg: 'bg-accent/10 border-accent/20' },
  'practice-questions': {
    icon: '✏️',
    color: 'text-success',
    bg: 'bg-success/10 border-success/20',
  },
};

export const LEVEL_LABELS: Record<PaperLevel, string> = {
  foundation: 'Foundation',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};
