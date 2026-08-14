export interface UseCase {
  title: string;
  description: string;
}

export interface Scenario {
  title: string;
  context: string;
  steps: string[];
  outcome: string;
}

export interface Review {
  author: string;
  role: string;
  rating: number;
  comment: string;
  date: string;
}

export interface ToolDetail {
  id: string;
  overview: string;
  documentation: string[];
  useCases: UseCase[];
  prerequisites: string[];
  scenarios: Scenario[];
  reviews: Review[];
  keyFeatures: string[];
  legalBasis?: string;
  lastUpdated: string;
}

export const TOOL_DETAILS: Record<string, ToolDetail> = {
  'tool-pathway-planner': {
    id: 'tool-pathway-planner',
    overview:
      'The Pathway Planner helps students and aspiring accountants map their complete CPA/CAT journey from eligibility assessment through to full ICPAR membership. It covers old-to-revamped syllabus transitions, exemption routes, and training centre handoffs.',
    documentation: [
      'Supports CPA, CAT and PFM qualification pathways under ICPAR Rwanda.',
      'Handles old-to-revamped syllabus transition mapping with module code equivalences.',
      'Generates a personalised step-by-step roadmap based on your current qualifications and experience.',
      'Integrates with the Fees Estimator to show total cost projections at each stage.',
      'Provides official exemption evidence requirements and application guidance.',
      'Links directly to ICPAR-accredited training providers and exam centres.',
    ],
    useCases: [
      {
        title: 'New Student Onboarding',
        description:
          'A fresh university graduate wants to understand which CPA level to enter and what documents to prepare.',
      },
      {
        title: 'Syllabus Transition',
        description:
          'An existing student on the old syllabus needs to understand which papers they must still sit under the revamped curriculum.',
      },
      {
        title: 'Exemption Mapping',
        description:
          'A holder of ACCA or KASNEB qualifications wants to know which CPA papers they can claim exemptions for.',
      },
      {
        title: 'Career Planning',
        description:
          'A practitioner wants to upgrade from CAT to CPA and needs a clear progression timeline.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'University Graduate Starting CPA',
        context:
          'Amina holds a Bachelor of Commerce from University of Rwanda and wants to become a CPA.',
        steps: [
          'Select qualification: CPA Rwanda (ICPAR)',
          'Enter current education: Bachelor of Commerce',
          'Tool confirms Foundation Level entry eligibility',
          'Review 8 Foundation papers with recommended study order',
          'See estimated timeline: 2–3 years to CPA membership',
          'Download personalised roadmap PDF',
        ],
        outcome:
          'Amina receives a clear 3-year roadmap showing Foundation → Intermediate → Advanced, with exam sitting dates and training centre options near Kigali.',
      },
      {
        title: 'Old Syllabus Transition',
        context:
          'Jean-Pierre passed 4 papers under the old ICPAR syllabus and is unsure which new papers he still needs.',
        steps: [
          'Select "Old Syllabus Transition" mode',
          'Enter completed papers from old curriculum',
          'Tool maps equivalences to revamped syllabus',
          'Shows remaining papers required',
          'Generates transition completion plan',
        ],
        outcome:
          'Jean-Pierre discovers he only needs 3 more papers under the new syllabus and can sit them in the next two exam sittings.',
      },
    ],
    reviews: [
      {
        author: 'Claudine M.',
        role: 'CPA Student',
        rating: 5,
        comment:
          'This tool saved me hours of confusion. I finally understand exactly what I need to do to complete my CPA.',
        date: 'Jun 2026',
      },
      {
        author: 'Eric N.',
        role: 'Accounting Graduate',
        rating: 4,
        comment:
          'Very helpful for mapping the old to new syllabus. Would love more detail on exemption evidence requirements.',
        date: 'May 2026',
      },
      {
        author: 'Diane K.',
        role: 'CAT Student',
        rating: 5,
        comment: 'The personalised roadmap feature is excellent. Shared it with my study group.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      'Qualification pathway mapping',
      'Syllabus transition tool',
      'Exemption eligibility checker',
      'Training centre handoff',
      'Downloadable roadmap',
    ],
    legalBasis:
      'ICPAR Rwanda — CPA/CAT Examination Regulations 2024; Revamped Syllabus Implementation Guidelines July 2025',
    lastUpdated: 'Jul 2026',
  },

  'tool-fees-estimator': {
    id: 'tool-fees-estimator',
    overview:
      'Calculate the total cost of your CPA/CAT qualification journey including registration fees, exam fees per sitting, annual subscription costs, and study material estimates. Supports all four ICPAR qualification levels.',
    documentation: [
      'Covers ICPAR registration fees, exam entry fees per paper, and annual subscription rates.',
      'Calculates costs across Foundation, Intermediate, and Advanced levels.',
      'Includes optional study material and revision class cost estimates.',
      'Shows cumulative cost projection over your estimated qualification timeline.',
      'All fees sourced from ICPAR Rwanda official fee schedule, last verified Jul 2026.',
    ],
    useCases: [
      {
        title: 'Budget Planning',
        description:
          'A student wants to plan their finances before committing to the CPA qualification.',
      },
      {
        title: 'Employer Sponsorship Request',
        description:
          'A practitioner needs a cost breakdown to present to their employer for study sponsorship.',
      },
      {
        title: 'Scholarship Application',
        description:
          'A student applying for the ICPAR Student Fund needs to demonstrate total qualification costs.',
      },
    ],
    prerequisites: ['tool-pathway-planner'],
    scenarios: [
      {
        title: 'Full CPA Cost Projection',
        context:
          'Patrick wants to know the total cost of completing all 18 CPA papers over 3 years.',
        steps: [
          'Select qualification: CPA (all 3 levels)',
          'Enter estimated papers per sitting: 2',
          'Select study mode: Self-study + revision classes',
          'Tool calculates registration, exam, subscription, and material costs',
          'View year-by-year cost breakdown',
        ],
        outcome:
          'Patrick sees a total estimated cost of RWF 485,000 over 3 years, with a year-by-year payment schedule he can share with his employer.',
      },
    ],
    reviews: [
      {
        author: 'Solange U.',
        role: 'CPA Student',
        rating: 5,
        comment:
          'Exactly what I needed to plan my study budget. The year-by-year breakdown is very useful.',
        date: 'Jun 2026',
      },
      {
        author: 'Thierry B.',
        role: 'Accounting Lecturer',
        rating: 4,
        comment: 'I recommend this to all my students at the start of their CPA journey.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Registration fee calculator',
      'Per-paper exam fee breakdown',
      'Annual subscription costs',
      'Study material estimates',
      'Multi-year projection',
    ],
    legalBasis: 'ICPAR Rwanda Official Fee Schedule 2025/2026',
    lastUpdated: 'Jul 2026',
  },

  'tool-app-pack-builder': {
    id: 'tool-app-pack-builder',
    overview:
      'Generate a personalised ICPAR registration document checklist with step-by-step guidance. The tool adapts the checklist based on your qualification type, entry route, and exemption claims.',
    documentation: [
      'Produces a tailored document checklist for CPA, CAT, or PFM registration.',
      'Covers passport photo specifications, National ID requirements, academic certificate authentication, and payment slip formats.',
      'Includes exemption evidence requirements for holders of other professional qualifications.',
      'Provides submission instructions for both online and physical application routes.',
      'Checklist items are linked to official ICPAR guidance notes.',
    ],
    useCases: [
      {
        title: 'First-Time Registration',
        description:
          'A new student preparing their ICPAR registration application for the first time.',
      },
      {
        title: 'Exemption Application',
        description:
          'A holder of ACCA qualifications preparing an exemption claim with supporting evidence.',
      },
      {
        title: 'Re-registration',
        description:
          'A student who lapsed their registration and needs to re-register with updated documents.',
      },
    ],
    prerequisites: ['tool-pathway-planner', 'tool-fees-estimator'],
    scenarios: [
      {
        title: 'New CPA Registration',
        context: 'Grace is applying for CPA Foundation Level registration for the first time.',
        steps: [
          'Select: New registration, CPA Foundation',
          "Enter entry qualification: Bachelor's degree",
          'Tool generates 12-item document checklist',
          'Each item shows format requirements and where to obtain it',
          'Download checklist as PDF for reference',
        ],
        outcome:
          'Grace has a complete, personalised checklist with all documents needed, saving multiple trips to the ICPAR office.',
      },
    ],
    reviews: [
      {
        author: 'Innocent R.',
        role: 'CPA Applicant',
        rating: 5,
        comment:
          'This prevented me from submitting an incomplete application. Very thorough checklist.',
        date: 'Jun 2026',
      },
      {
        author: 'Marie-Claire H.',
        role: 'Student',
        rating: 4,
        comment: 'Clear and easy to follow. The exemption section is particularly helpful.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      'Personalised document checklist',
      'Exemption evidence guide',
      'Photo and ID specifications',
      'Submission instructions',
      'Downloadable PDF checklist',
    ],
    legalBasis: 'ICPAR Rwanda Registration Requirements 2025; Accountants Act No. 11/2008',
    lastUpdated: 'Jul 2026',
  },

  'tool-exam-reg-assistant': {
    id: 'tool-exam-reg-assistant',
    overview:
      'A step-by-step checklist tool for CPA/CAT exam registration each sitting. Covers passport photo, National ID, payment slip, academic certificates, and online portal submission steps.',
    documentation: [
      'Guides students through the exam entry process for each ICPAR sitting (June and December).',
      'Covers all required documents: passport photo, National ID, payment confirmation, and registration form.',
      'Includes deadline reminders for each sitting with countdown timers.',
      'Supports both online (ICPAR portal) and physical submission routes.',
      'Flags common errors that cause exam entry rejections.',
    ],
    useCases: [
      {
        title: 'First Exam Entry',
        description: 'A newly registered student preparing for their first exam sitting.',
      },
      {
        title: 'Deadline Management',
        description:
          'A busy practitioner-student who needs reminders for exam registration deadlines.',
      },
      {
        title: 'Error Prevention',
        description:
          'A student who had a previous application rejected and wants to ensure compliance this time.',
      },
    ],
    prerequisites: ['tool-app-pack-builder'],
    scenarios: [
      {
        title: 'June Sitting Registration',
        context:
          'Olivier wants to sit 2 Foundation papers in the June sitting and needs to register by the deadline.',
        steps: [
          'Select sitting: June 2026',
          'Enter papers to sit: FA1, FA2',
          'Tool shows registration deadline: 15 April 2026',
          'Generates document checklist for exam entry',
          'Step-by-step portal submission guide',
          'Confirmation checklist before submission',
        ],
        outcome:
          'Olivier submits his exam entry on time with all required documents, avoiding the late entry surcharge.',
      },
    ],
    reviews: [
      {
        author: 'Vestine A.',
        role: 'Foundation Student',
        rating: 5,
        comment:
          'The deadline countdown is a lifesaver. I almost missed the registration window last sitting.',
        date: 'Jun 2026',
      },
      {
        author: 'Pacifique M.',
        role: 'CPA Student',
        rating: 5,
        comment: 'Very clear step-by-step process. No confusion about what to submit.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Sitting-specific checklists',
      'Deadline countdown',
      'Document requirements',
      'Portal submission guide',
      'Common error warnings',
    ],
    legalBasis: 'ICPAR Rwanda Examination Regulations 2024',
    lastUpdated: 'Jul 2026',
  },

  'tool-paper-mapper': {
    id: 'tool-paper-mapper',
    overview:
      'A visual map of all 18 CPA/CAT papers across Foundation, Intermediate, and Advanced levels. Tracks prerequisites, shows your progress, and highlights which papers give access to the next level.',
    documentation: [
      'Displays all 18 ICPAR CPA papers organised by level: 8 Foundation, 4 Intermediate, 6 Advanced.',
      'Shows prerequisite relationships between papers with visual dependency arrows.',
      'Tracks your personal progress: Not Started, In Progress, Passed, Failed.',
      'Highlights which papers must be completed before advancing to the next level.',
      'Includes paper codes, full names, and syllabus topic summaries.',
      'Syncs with Quiz Zone and Mock Exams for integrated progress tracking.',
    ],
    useCases: [
      {
        title: 'Study Planning',
        description:
          'A student planning which papers to sit in the next two sittings based on prerequisites.',
      },
      {
        title: 'Progress Review',
        description:
          'A student reviewing their overall CPA completion percentage and remaining papers.',
      },
      {
        title: 'Advisor Tool',
        description:
          'A training provider using the mapper to advise students on optimal paper sequencing.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'Intermediate Level Planning',
        context:
          'Chantal has passed all 8 Foundation papers and is planning her Intermediate level strategy.',
        steps: [
          'Mark all 8 Foundation papers as Passed',
          'View available Intermediate papers',
          'See recommended study sequence for Intermediate 4 papers',
          'Check which Advanced papers each Intermediate paper leads to',
          'Export progress map as PDF',
        ],
        outcome:
          'Chantal sees a clear visual path through Intermediate and can plan her next 4 sittings strategically.',
      },
    ],
    reviews: [
      {
        author: 'Faustin N.',
        role: 'CPA Student',
        rating: 5,
        comment: 'The visual map is brilliant. I can see exactly where I am and what comes next.',
        date: 'Jun 2026',
      },
      {
        author: 'Josephine K.',
        role: 'Training Provider',
        rating: 5,
        comment: 'We use this with all our students during orientation. Highly recommended.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Visual paper dependency map',
      'Progress tracking',
      'Level progression indicators',
      'Syllabus topic summaries',
      'PDF export',
    ],
    legalBasis: 'ICPAR Rwanda CPA Syllabus 2024 (Revamped)',
    lastUpdated: 'Jul 2026',
  },

  'tool-scholarships-hub': {
    id: 'tool-scholarships-hub',
    overview:
      'Aggregates all available scholarships, ICPAR Student Fund opportunities, Talent Programme applications, revision class subsidies, and application deadlines in one place with eligibility filters.',
    documentation: [
      'Lists active ICPAR Student Fund grants with eligibility criteria and application deadlines.',
      'Covers the ICPAR Talent Programme for high-performing students.',
      'Aggregates external scholarships relevant to accounting and finance students in Rwanda.',
      'Includes revision class subsidies and fee waiver programmes.',
      'Sends deadline reminders for open applications.',
      'Eligibility filter by level, income bracket, and academic performance.',
    ],
    useCases: [
      {
        title: 'Financial Aid Search',
        description:
          'A student from a low-income background looking for funding to support their CPA studies.',
      },
      {
        title: 'Talent Programme Application',
        description: 'A high-performing student wanting to apply for the ICPAR Talent Programme.',
      },
      {
        title: 'Deadline Tracking',
        description:
          'A student managing multiple scholarship applications and needing deadline reminders.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'Student Fund Application',
        context:
          'Esperance is a Foundation Level student who cannot afford exam fees for the December sitting.',
        steps: [
          'Filter by: Foundation Level, Financial Need',
          'View ICPAR Student Fund eligibility criteria',
          'Check application deadline: 30 September 2026',
          'Download application form and requirements',
          'Set deadline reminder',
        ],
        outcome:
          'Esperance applies for the Student Fund grant in time and receives partial fee coverage for her December sitting.',
      },
    ],
    reviews: [
      {
        author: 'Aline U.',
        role: 'Foundation Student',
        rating: 5,
        comment:
          'I had no idea about the Student Fund until I found this tool. Got a grant for my exam fees!',
        date: 'Jun 2026',
      },
      {
        author: 'Bosco T.',
        role: 'CPA Student',
        rating: 4,
        comment:
          'Great aggregation of opportunities. Would love more external scholarships listed.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      'Scholarship aggregator',
      'Eligibility filters',
      'Deadline reminders',
      'Student Fund guide',
      'Talent Programme info',
    ],
    legalBasis: 'ICPAR Rwanda Student Support Policy 2025',
    lastUpdated: 'Jul 2026',
  },

  'tool-tax-calculator': {
    id: 'tool-tax-calculator',
    overview:
      'The flagship TaxIQ calculator with 7 sub-tabs covering PAYE, VAT, CIT, WHT, PIT, Payslip, and Provisional CIT. Supports multi-country East Africa rates for Rwanda, Kenya, Uganda, and Tanzania.',
    documentation: [
      'PAYE: Calculates monthly and annual PAYE using 2026 Rwanda tax bands. Includes RSSB employee and employer contributions.',
      'VAT: Standard 18% VAT computation with zero-rated and exempt supply handling.',
      'CIT: Corporate Income Tax at 28% standard rate (Law No. 051/2023) with SME and preferential rate options.',
      'WHT: Withholding tax rates for dividends, interest, royalties, and services.',
      'PIT: Personal Income Tax for self-employed individuals and sole traders.',
      'Payslip: Full payslip generator with gross-to-net calculation.',
      'Provisional CIT: Quarterly provisional tax instalment calculator.',
      'All rates sourced from RRA Rwanda, KRA Kenya, URA Uganda, TRA Tanzania — last verified Jul 2026.',
    ],
    useCases: [
      {
        title: 'Employee Tax Planning',
        description:
          'An employee wants to understand their net take-home pay after PAYE and RSSB deductions.',
      },
      {
        title: 'Business Tax Compliance',
        description:
          'A company accountant calculating quarterly CIT instalments and annual tax liability.',
      },
      {
        title: 'Cross-Border Transactions',
        description: 'A firm computing WHT on payments to non-resident service providers.',
      },
      {
        title: 'VAT Return Preparation',
        description:
          'A practitioner calculating output VAT and input VAT for a monthly VAT return.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'Monthly Payroll PAYE Calculation',
        context:
          'A company has 5 employees with different salary levels and needs to calculate monthly PAYE.',
        steps: [
          'Select tab: PAYE',
          'Enter gross monthly salary for each employee',
          'System applies 2026 Rwanda PAYE bands automatically',
          'RSSB contributions (6% employee, 6% employer pension) calculated',
          'Net pay and total employer cost displayed',
          'Export payroll summary',
        ],
        outcome:
          'The accountant gets accurate PAYE and RSSB figures for all 5 employees, ready for the monthly payroll run.',
      },
      {
        title: 'WHT on Consultancy Payment',
        context:
          'A Rwandan company is paying a Kenyan consultant RWF 2,000,000 for services rendered.',
        steps: [
          'Select tab: WHT',
          'Select payment type: Services',
          'Select recipient country: Kenya',
          'Enter gross payment amount',
          'System applies applicable WHT rate',
          'Shows net payment and WHT to remit to RRA',
        ],
        outcome:
          'The company correctly withholds 15% WHT (RWF 300,000) and knows the exact amount to remit to RRA by the 15th of the following month.',
      },
    ],
    reviews: [
      {
        author: 'Jean-Paul M.',
        role: 'Tax Practitioner',
        rating: 5,
        comment:
          "The most accurate PAYE calculator I've found for Rwanda. Saves me hours every month.",
        date: 'Jun 2026',
      },
      {
        author: 'Immaculée N.',
        role: 'Finance Manager',
        rating: 5,
        comment:
          'We use this for all our WHT calculations. The multi-country feature is invaluable.',
        date: 'May 2026',
      },
      {
        author: 'Théogène B.',
        role: 'CPA Student',
        rating: 4,
        comment:
          'Excellent for exam practice. The CIT tab helped me understand provisional tax instalments.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      '7 tax calculation tabs',
      'Multi-country EAC rates',
      '2026 Rwanda PAYE bands',
      'RSSB integration',
      'Payslip generator',
      'WHT treaty rates',
    ],
    legalBasis:
      'RRA Rwanda Income Tax Law No. 016/2018; VAT Law No. 037/2012; RSSB Law No. 45/2010',
    lastUpdated: 'Jul 2026',
  },

  'tool-penalty-calculator': {
    id: 'tool-penalty-calculator',
    overview:
      'Estimates late-filing and late-payment penalties per RRA Rwanda rules. Computes total tax liability including principal tax, interest, and penalties based on months overdue.',
    documentation: [
      'Calculates late-filing penalties: 10% of tax due for the first month, 2% per additional month.',
      'Computes late-payment interest at the RRA prescribed rate (currently 1.5% per month).',
      'Handles multiple tax types: PAYE, VAT, CIT, WHT, PIT.',
      'Shows breakdown: principal tax, penalty, interest, and total liability.',
      'Includes RRA amnesty period adjustments where applicable.',
      'All penalty rates sourced from RRA Rwanda Tax Procedures Law, last verified Jul 2026.',
    ],
    useCases: [
      {
        title: 'Penalty Estimation',
        description:
          'A taxpayer who missed a filing deadline wants to know their total liability before approaching RRA.',
      },
      {
        title: 'Voluntary Disclosure',
        description:
          'A company preparing a voluntary disclosure wants to calculate the full amount owed.',
      },
      {
        title: 'Client Advisory',
        description:
          'A tax practitioner advising a client on the cost of non-compliance vs the cost of remediation.',
      },
    ],
    prerequisites: ['tool-tax-calculator'],
    scenarios: [
      {
        title: 'Late VAT Return',
        context: 'A company filed its Q1 2026 VAT return 3 months late with RWF 500,000 VAT due.',
        steps: [
          'Select tax type: VAT',
          'Enter tax due: RWF 500,000',
          'Enter months late: 3',
          'System calculates: 10% first month + 2% × 2 additional months',
          'Interest calculated at 1.5% per month for 3 months',
          'Total liability displayed with breakdown',
        ],
        outcome:
          'The company sees a total liability of RWF 594,500 (principal RWF 500,000 + penalty RWF 70,000 + interest RWF 22,500) and can plan their payment.',
      },
    ],
    reviews: [
      {
        author: 'Alphonse K.',
        role: 'Tax Consultant',
        rating: 5,
        comment:
          'Essential tool for client advisory. The breakdown between penalty and interest is very clear.',
        date: 'Jun 2026',
      },
      {
        author: 'Rosine M.',
        role: 'Finance Director',
        rating: 4,
        comment: 'Helped us understand our exposure before the RRA audit. Very accurate.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Late-filing penalty calculator',
      'Late-payment interest',
      'Multi-tax type support',
      'Detailed liability breakdown',
      'Amnesty period adjustments',
    ],
    legalBasis:
      'RRA Rwanda Tax Procedures Law No. 025/2005 as amended; Administrative Penalties Regulations',
    lastUpdated: 'Jul 2026',
  },

  'tool-dta-calculator': {
    id: 'tool-dta-calculator',
    overview:
      "Calculates cross-border withholding tax with and without double tax treaty relief. Compares treaty vs non-treaty rates for Rwanda's network of DTAs with EAC and other partner countries.",
    documentation: [
      "Covers Rwanda's active DTAs: Belgium, Mauritius, Morocco, Singapore, South Africa, UAE, and EAC partner states.",
      'Shows standard WHT rate vs reduced treaty rate side by side.',
      'Calculates treaty benefit amount (tax saved) for each transaction.',
      'Covers dividends, interest, royalties, technical services, and management fees.',
      'Includes treaty eligibility conditions (beneficial ownership, LOB clauses).',
      'Source: RRA Rwanda DTA Register, last verified Jul 2026.',
    ],
    useCases: [
      {
        title: 'Cross-Border Payment Planning',
        description:
          'A company paying dividends to a Mauritius holding company wants to apply the reduced DTA rate.',
      },
      {
        title: 'Treaty Benefit Quantification',
        description:
          "A CFO wants to quantify the annual tax saving from Rwanda's DTA with Singapore.",
      },
      {
        title: 'Compliance Check',
        description:
          'A tax practitioner verifying whether a client qualifies for treaty benefits under the beneficial ownership test.',
      },
    ],
    prerequisites: ['tool-tax-calculator'],
    scenarios: [
      {
        title: 'Dividend Payment to Mauritius Holding Company',
        context:
          'A Rwandan subsidiary is paying USD 100,000 in dividends to its Mauritius parent company.',
        steps: [
          'Select payment type: Dividends',
          'Select recipient country: Mauritius',
          'Enter gross payment: USD 100,000',
          'System shows standard rate: 15% vs DTA rate: 0%',
          'Treaty benefit: USD 15,000 saved',
          'Confirm beneficial ownership conditions',
        ],
        outcome:
          'The company correctly applies the 0% DTA rate, saving USD 15,000 in WHT, and documents the treaty claim for RRA compliance.',
      },
    ],
    reviews: [
      {
        author: 'Didier N.',
        role: 'International Tax Advisor',
        rating: 5,
        comment:
          'The treaty vs non-treaty comparison is exactly what clients need to see. Excellent tool.',
        date: 'Jun 2026',
      },
      {
        author: 'Sandrine U.',
        role: 'CFO',
        rating: 5,
        comment:
          'We used this to quantify our DTA benefits for the board. Very clear presentation.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      'DTA rate comparison',
      'Treaty benefit calculator',
      'Multi-country coverage',
      'Beneficial ownership guidance',
      'All payment types covered',
    ],
    legalBasis: 'Rwanda DTA Network; RRA WHT Regulations; OECD Model Tax Convention',
    lastUpdated: 'Jul 2026',
  },

  'tool-tax-filing-pack': {
    id: 'tool-tax-filing-pack',
    overview:
      'Builds a personalised tax return checklist from your taxpayer type, tax registrations, fiscal year-end, and filing period. Produces a document request list, readiness score, and official filing links.',
    documentation: [
      'Supports all RRA-registered taxpayer types: individual, company, partnership, NGO, public entity.',
      'Adapts checklist based on active tax registrations: VAT, PAYE, CIT, WHT, PIT.',
      'Covers all filing periods: monthly (VAT, PAYE), quarterly (provisional CIT), annual (CIT, PIT).',
      'Generates a readiness score (0–100%) based on document completeness.',
      'Includes direct links to RRA e-tax portal for each return type.',
      'Flags common filing errors and missing documents.',
    ],
    useCases: [
      {
        title: 'Annual CIT Filing',
        description:
          'A company preparing its annual Corporate Income Tax return with all supporting schedules.',
      },
      {
        title: 'Monthly Compliance',
        description: 'A practitioner managing monthly VAT and PAYE filings for multiple clients.',
      },
      {
        title: 'New Business Setup',
        description:
          'A newly registered company understanding all its tax filing obligations from day one.',
      },
    ],
    prerequisites: ['tool-tax-calculator', 'tool-penalty-calculator'],
    scenarios: [
      {
        title: 'Annual CIT Return Preparation',
        context:
          'A manufacturing company with December year-end is preparing its 2025 CIT return due 31 March 2026.',
        steps: [
          'Select taxpayer type: Company',
          'Select active registrations: CIT, VAT, PAYE, WHT',
          'Enter fiscal year-end: December',
          'Tool generates CIT return checklist: 18 items',
          'Readiness score: 67% (12/18 items ready)',
          'Shows 6 missing items with guidance',
        ],
        outcome:
          'The company has a clear action list of 6 missing documents to gather before the 31 March deadline, avoiding late filing penalties.',
      },
    ],
    reviews: [
      {
        author: 'Celestin M.',
        role: 'Tax Manager',
        rating: 5,
        comment:
          'The readiness score is a great feature. My team now uses this before every filing deadline.',
        date: 'Jun 2026',
      },
      {
        author: 'Odette N.',
        role: 'Practitioner',
        rating: 4,
        comment:
          'Saves significant time in client onboarding. The document checklist is comprehensive.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Personalised filing checklist',
      'Readiness score',
      'Multi-tax registration support',
      'RRA portal links',
      'Missing document alerts',
    ],
    legalBasis: 'RRA Rwanda Tax Procedures Law; Income Tax Law No. 016/2018; VAT Law No. 037/2012',
    lastUpdated: 'Jul 2026',
  },

  'tool-ebm-validator': {
    id: 'tool-ebm-validator',
    overview:
      'Checks invoice completeness, VAT arithmetic, EBM references, and buyer/seller field compliance against RRA Rwanda EBM regulations. Flags errors with specific rule citations.',
    documentation: [
      'Validates all mandatory EBM invoice fields: taxpayer name, TIN, EBM serial number, invoice number, date, items, VAT amount.',
      'Checks VAT arithmetic: verifies that VAT = taxable amount × 18% within rounding tolerance.',
      'Validates EBM reference format and sequence.',
      'Checks buyer TIN format for B2B transactions.',
      'Flags zero-rated and exempt supplies for correct VAT treatment.',
      'Each error flag includes the specific RRA regulation reference.',
    ],
    useCases: [
      {
        title: 'Invoice Review',
        description: 'A practitioner reviewing client invoices before VAT return submission.',
      },
      {
        title: 'EBM Compliance Check',
        description: 'A company ensuring all issued invoices comply with RRA EBM requirements.',
      },
      {
        title: 'Input VAT Claim Validation',
        description: 'A taxpayer verifying that supplier invoices are valid for input VAT claims.',
      },
    ],
    prerequisites: ['tool-tax-calculator'],
    scenarios: [
      {
        title: 'Batch Invoice Validation',
        context: 'A company wants to validate 50 supplier invoices before claiming input VAT.',
        steps: [
          'Enter invoice details for each supplier invoice',
          'Tool checks all mandatory fields',
          'VAT arithmetic verified for each invoice',
          'EBM reference format validated',
          'Report shows: 45 valid, 5 flagged with specific errors',
          'Download validation report',
        ],
        outcome:
          'The company identifies 5 invalid invoices (missing EBM reference, incorrect VAT calculation) and requests corrected invoices from suppliers before filing.',
      },
    ],
    reviews: [
      {
        author: 'Francine U.',
        role: 'VAT Specialist',
        rating: 5,
        comment:
          'The specific rule citations for each error are invaluable. No more guessing which regulation applies.',
        date: 'Jun 2026',
      },
      {
        author: 'Gaspard K.',
        role: 'Finance Controller',
        rating: 4,
        comment:
          'Caught several EBM reference errors before our VAT return. Saved us from a potential audit issue.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Mandatory field validation',
      'VAT arithmetic check',
      'EBM reference validation',
      'Rule citation for each error',
      'Batch validation support',
    ],
    legalBasis: 'RRA EBM Regulations 2013 as amended; VAT Law No. 037/2012',
    lastUpdated: 'Jul 2026',
  },

  'tool-vat-recon': {
    id: 'tool-vat-recon',
    overview:
      'Reconciles sales ledger, EBM output, VAT return, and GL totals. Highlights unmatched documents, period differences, and duplicate invoices to ensure VAT compliance.',
    documentation: [
      'Four-way reconciliation: Sales Ledger vs EBM Output vs VAT Return vs General Ledger.',
      'Identifies unmatched invoices, period mismatches, and duplicate EBM references.',
      'Calculates unexplained VAT differences with drill-down capability.',
      'Generates a reconciliation statement suitable for RRA audit purposes.',
      'Supports monthly and quarterly reconciliation periods.',
      'For Firms only — requires firm-level subscription.',
    ],
    useCases: [
      {
        title: 'Pre-Filing Reconciliation',
        description:
          "A firm reconciling a client's VAT position before submitting the monthly return.",
      },
      {
        title: 'Audit Preparation',
        description:
          'A company preparing for an RRA VAT audit by producing a clean reconciliation statement.',
      },
      {
        title: 'Discrepancy Investigation',
        description:
          'A finance team investigating why the VAT return figure differs from the GL balance.',
      },
    ],
    prerequisites: ['tool-tax-calculator', 'tool-ebm-validator'],
    scenarios: [
      {
        title: 'Monthly VAT Reconciliation',
        context: "A firm is reconciling a client's March 2026 VAT position before filing.",
        steps: [
          'Import sales ledger totals for March',
          'Import EBM output report for March',
          'Enter VAT return figures',
          'Enter GL VAT account balance',
          'Tool identifies RWF 45,000 unexplained difference',
          'Drill down reveals 3 invoices posted in wrong period',
        ],
        outcome:
          'The firm corrects the period posting errors before filing, avoiding a VAT discrepancy that would have triggered an RRA query.',
      },
    ],
    reviews: [
      {
        author: 'Léonidas M.',
        role: 'Audit Partner',
        rating: 5,
        comment:
          "This is the tool we've been waiting for. The four-way reconciliation catches issues that manual checks miss.",
        date: 'Jun 2026',
      },
      {
        author: 'Yvonne N.',
        role: 'Tax Manager',
        rating: 5,
        comment:
          'Essential for any firm managing multiple VAT clients. The duplicate detection is particularly useful.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Four-way VAT reconciliation',
      'Duplicate invoice detection',
      'Period mismatch identification',
      'Audit-ready statement',
      'Drill-down capability',
    ],
    legalBasis: 'RRA VAT Law No. 037/2012; EBM Regulations 2013',
    lastUpdated: 'Jul 2026',
  },

  'tool-tax-clearance': {
    id: 'tool-tax-clearance',
    overview:
      'Pre-clearance readiness checker that reviews filing periods, payment evidence, unresolved liabilities, and registration data before a tax clearance certificate request. Generates a prioritised action list.',
    documentation: [
      'Checks all filing periods are up to date across all registered tax types.',
      'Verifies payment evidence for all outstanding liabilities.',
      'Identifies unresolved objections, appeals, or payment arrangements.',
      'Reviews registration data accuracy (address, directors, activities).',
      'Generates a readiness score and prioritised action list.',
      'Does not issue or guarantee a tax clearance certificate — for self-assessment only.',
    ],
    useCases: [
      {
        title: 'Tender Preparation',
        description:
          'A company preparing a government tender bid that requires a valid tax clearance certificate.',
      },
      {
        title: 'Pre-Clearance Check',
        description:
          "A practitioner checking a client's tax position before applying for clearance.",
      },
      {
        title: 'Annual Compliance Review',
        description: 'A company doing an annual tax health check to maintain clearance readiness.',
      },
    ],
    prerequisites: ['tool-tax-calculator', 'tool-penalty-calculator', 'tool-tax-filing-pack'],
    scenarios: [
      {
        title: 'Tender Bid Clearance Check',
        context:
          'A construction company needs a tax clearance certificate for a government tender closing in 2 weeks.',
        steps: [
          'Enter all active tax registrations',
          'Check filing status for last 12 months',
          'Enter payment evidence for each tax type',
          'Tool identifies: 2 months PAYE not filed, 1 outstanding CIT instalment',
          'Generates action list with deadlines',
          'Estimated clearance readiness: 14 days if actions completed',
        ],
        outcome:
          'The company files the 2 outstanding PAYE returns and pays the CIT instalment within 5 days, achieving clearance readiness before the tender deadline.',
      },
    ],
    reviews: [
      {
        author: 'Augustin B.',
        role: 'Tax Consultant',
        rating: 5,
        comment: 'Saved a client from a failed tender bid. The action list is very practical.',
        date: 'Jun 2026',
      },
      {
        author: 'Chantal U.',
        role: 'Finance Manager',
        rating: 4,
        comment: 'We now run this check quarterly to stay clearance-ready at all times.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      'Filing period status check',
      'Payment evidence review',
      'Readiness score',
      'Prioritised action list',
      'Multi-tax type coverage',
    ],
    legalBasis: 'RRA Tax Clearance Certificate Regulations; Tax Procedures Law No. 025/2005',
    lastUpdated: 'Jul 2026',
  },

  'tool-tax-audit-workspace': {
    id: 'tool-tax-audit-workspace',
    overview:
      'Tracks RRA information requests, evidence submissions, assessment dates, objection deadlines, and correspondence throughout a tax audit or objection process.',
    documentation: [
      'Manages the full tax audit lifecycle: notification, information requests, field audit, assessment, objection, appeal.',
      'Tracks deadlines for each stage with automated countdown alerts.',
      'Stores evidence documents and links them to specific information requests.',
      'Calculates objection and appeal deadlines from assessment date.',
      'Generates a case chronology export for legal or management review.',
      'For Firms only — requires firm-level subscription.',
    ],
    useCases: [
      {
        title: 'Active Audit Management',
        description:
          'A firm managing an RRA audit for a client with multiple information requests outstanding.',
      },
      {
        title: 'Objection Filing',
        description:
          'A company preparing a formal objection to an RRA assessment within the 30-day deadline.',
      },
      {
        title: 'Multi-Client Audit Tracking',
        description: 'A tax firm tracking audit status across 10 clients simultaneously.',
      },
    ],
    prerequisites: ['tool-tax-calculator', 'tool-penalty-calculator'],
    scenarios: [
      {
        title: 'Managing an RRA Information Request',
        context: 'A company receives an RRA information request with a 14-day response deadline.',
        steps: [
          'Log information request with receipt date',
          'System calculates response deadline: 14 days',
          'Assign evidence items to each question',
          'Track evidence collection progress',
          'Set reminder 3 days before deadline',
          'Log submission and confirmation',
        ],
        outcome:
          'The company responds to all 12 information request items on time, with a complete evidence trail documented for future reference.',
      },
    ],
    reviews: [
      {
        author: 'Théophile M.',
        role: 'Tax Partner',
        rating: 5,
        comment:
          'This has transformed how we manage audit engagements. The deadline tracking alone is worth it.',
        date: 'Jun 2026',
      },
      {
        author: 'Nadège K.',
        role: 'Senior Tax Manager',
        rating: 5,
        comment:
          'The case chronology export is excellent for management reporting and legal proceedings.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Audit lifecycle tracking',
      'Deadline management',
      'Evidence document linking',
      'Objection deadline calculator',
      'Case chronology export',
    ],
    legalBasis: 'RRA Tax Procedures Law No. 025/2005; Objection and Appeal Regulations',
    lastUpdated: 'Jul 2026',
  },

  'tool-payroll-register': {
    id: 'tool-payroll-register',
    overview:
      'Multi-employee payroll register with 2026 PAYE and RSSB calculations. Generates individual payslips and a payroll summary report for monthly payroll processing.',
    documentation: [
      'Supports unlimited employees with individual salary configurations.',
      '2026 Rwanda PAYE bands applied automatically: 0%, 10%, 20%, 30%.',
      'RSSB contributions: 6% employee pension, 6% employer pension, 0.3% maternity each side.',
      'Handles allowances, deductions, overtime, and bonuses.',
      'Generates individual payslips and consolidated payroll summary.',
      'Export to CSV for accounting system import.',
    ],
    useCases: [
      {
        title: 'Monthly Payroll Processing',
        description: 'An HR/Finance team running monthly payroll for 20–100 employees.',
      },
      {
        title: 'New Employee Setup',
        description: "Adding a new employee and calculating their first month's net pay.",
      },
      {
        title: 'Bonus Calculation',
        description: 'Calculating the net effect of an annual bonus on PAYE liability.',
      },
    ],
    prerequisites: ['tool-tax-calculator'],
    scenarios: [
      {
        title: 'Monthly Payroll for 10 Employees',
        context:
          'A company processes payroll for 10 employees with salaries ranging from RWF 150,000 to RWF 800,000.',
        steps: [
          'Enter employee details and gross salaries',
          'System applies 2026 PAYE bands for each employee',
          'RSSB contributions calculated automatically',
          'Net pay computed for each employee',
          'Generate individual payslips',
          'Download payroll summary for accounting',
        ],
        outcome:
          'The payroll is processed in 15 minutes with accurate PAYE and RSSB figures, and individual payslips ready for distribution.',
      },
    ],
    reviews: [
      {
        author: 'Sylvie N.',
        role: 'HR Manager',
        rating: 5,
        comment: 'We replaced our manual Excel payroll with this tool. Saves 3 hours every month.',
        date: 'Jun 2026',
      },
      {
        author: 'Emmanuel K.',
        role: 'Accountant',
        rating: 5,
        comment: 'The RSSB calculation is spot-on. The payslip format is professional and clear.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Multi-employee payroll',
      '2026 PAYE bands',
      'RSSB calculations',
      'Payslip generator',
      'Payroll summary report',
      'CSV export',
    ],
    legalBasis: 'RRA Income Tax Law No. 016/2018 (PAYE); RSSB Law No. 45/2010',
    lastUpdated: 'Jul 2026',
  },

  'tool-financial-statements': {
    id: 'tool-financial-statements',
    overview:
      'Full financial statements builder covering P&L, Balance Sheet, and Cash Flow Statement with comparative periods, notes mapping, and basic consistency checks.',
    documentation: [
      'Income Statement (P&L): Revenue, cost of sales, gross profit, operating expenses, EBIT, finance costs, PBT, tax, PAT.',
      'Balance Sheet: Non-current assets, current assets, equity, non-current liabilities, current liabilities.',
      'Cash Flow Statement: Operating, investing, and financing activities (indirect method).',
      'Comparative periods: current year vs prior year side by side.',
      'Consistency checks: ensures Balance Sheet balances, Cash Flow reconciles to opening/closing cash.',
      'Notes mapping: links line items to disclosure notes.',
    ],
    useCases: [
      {
        title: 'Annual Financial Statements',
        description: 'A company preparing its annual financial statements for audit and filing.',
      },
      {
        title: 'Management Accounts',
        description: 'A finance team producing monthly management accounts for the board.',
      },
      {
        title: 'Exam Practice',
        description:
          'A CPA student practising financial statement preparation for the Advanced Level exam.',
      },
    ],
    prerequisites: ['tool-trial-balance'],
    scenarios: [
      {
        title: 'SME Annual Financial Statements',
        context:
          'A small manufacturing company needs to prepare its 2025 annual financial statements.',
        steps: [
          'Enter trial balance figures',
          'Map accounts to financial statement line items',
          'System generates P&L, Balance Sheet, Cash Flow',
          'Consistency check: Balance Sheet balances ✓',
          'Add comparative 2024 figures',
          'Export formatted statements',
        ],
        outcome:
          'The company produces IFRS-compliant financial statements in 2 hours, ready for the external auditor.',
      },
    ],
    reviews: [
      {
        author: 'Bernadette M.',
        role: 'Finance Manager',
        rating: 5,
        comment:
          'The consistency checks caught a Balance Sheet error I would have missed. Excellent tool.',
        date: 'Jun 2026',
      },
      {
        author: 'Clément N.',
        role: 'CPA Student',
        rating: 4,
        comment: 'Great for exam practice. The cash flow indirect method is well explained.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      'P&L, Balance Sheet, Cash Flow',
      'Comparative periods',
      'Consistency checks',
      'Notes mapping',
      'IFRS-aligned format',
    ],
    legalBasis: 'IAS 1 Presentation of Financial Statements; IAS 7 Statement of Cash Flows',
    lastUpdated: 'Jul 2026',
  },

  'tool-fixed-asset': {
    id: 'tool-fixed-asset',
    overview:
      'Maintains asset classes, additions, disposals, book depreciation, and tax depreciation/capital allowances with reconciliation between book and tax values.',
    documentation: [
      'Asset classes: land, buildings, plant & machinery, motor vehicles, furniture, computers, intangibles.',
      'Depreciation methods: straight-line, reducing balance, units of production.',
      'Tax capital allowances per RRA Rwanda rates: 5%, 10%, 25%, 33.3%.',
      'Book vs tax depreciation reconciliation for CIT deferred tax purposes.',
      'Disposal gain/loss calculation with tax implications.',
      'Annual depreciation schedule and asset register export.',
    ],
    useCases: [
      {
        title: 'Annual Depreciation Run',
        description:
          'A company calculating annual depreciation for financial statements and tax purposes.',
      },
      {
        title: 'Asset Disposal',
        description:
          'Recording the disposal of a motor vehicle and calculating the book and tax gain/loss.',
      },
      {
        title: 'Deferred Tax Calculation',
        description:
          'Reconciling book and tax depreciation to calculate the deferred tax liability.',
      },
    ],
    prerequisites: ['tool-financial-statements'],
    scenarios: [
      {
        title: 'Annual Depreciation Calculation',
        context:
          'A company has 45 assets across 6 classes and needs to calculate annual depreciation.',
        steps: [
          'Enter asset register with cost, date acquired, class',
          'Select depreciation method per class',
          'System calculates book depreciation for each asset',
          'Tax capital allowances calculated per RRA rates',
          'Book vs tax reconciliation generated',
          'Export depreciation schedule',
        ],
        outcome:
          'The company has accurate depreciation figures for financial statements and a tax capital allowance schedule for the CIT return.',
      },
    ],
    reviews: [
      {
        author: 'Pacifique N.',
        role: 'Accountant',
        rating: 4,
        comment:
          'The book vs tax reconciliation is very useful for CIT preparation. Saves significant time.',
        date: 'Jun 2026',
      },
      {
        author: 'Jeanne M.',
        role: 'Finance Controller',
        rating: 5,
        comment:
          'Replaced our complex Excel model. The disposal calculation is particularly accurate.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Multi-class asset register',
      'Book and tax depreciation',
      'Disposal gain/loss',
      'Deferred tax reconciliation',
      'Annual depreciation schedule',
    ],
    legalBasis: 'IAS 16 Property, Plant and Equipment; RRA Capital Allowances Regulations',
    lastUpdated: 'Jul 2026',
  },

  'tool-bank-recon': {
    id: 'tool-bank-recon',
    overview:
      'Enter bank and ledger lines, match transactions, identify outstanding items, and export a formal bank reconciliation statement.',
    documentation: [
      'Import or manually enter bank statement lines and cash book entries.',
      'Automated matching of transactions by amount and date proximity.',
      'Manual match override for non-standard transactions.',
      'Identifies outstanding deposits, unpresented cheques, and bank charges.',
      'Generates a formal bank reconciliation statement.',
      'Supports multiple bank accounts and currencies.',
    ],
    useCases: [
      {
        title: 'Monthly Bank Reconciliation',
        description: "An accountant reconciling the company's main operating account at month-end.",
      },
      {
        title: 'Audit Evidence',
        description: 'Producing a bank reconciliation statement as audit evidence.',
      },
      {
        title: 'Exam Practice',
        description: 'A CPA student practising bank reconciliation for the Foundation Level exam.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'Month-End Bank Reconciliation',
        context:
          'An accountant needs to reconcile the March 2026 bank statement with the cash book.',
        steps: [
          'Import bank statement (CSV or manual entry)',
          'Enter cash book balance',
          'System auto-matches 85% of transactions',
          'Manually match remaining 15%',
          'Identify 3 unpresented cheques, 2 outstanding deposits',
          'Generate reconciliation statement',
        ],
        outcome:
          'The bank reconciliation is completed in 20 minutes with a formal statement showing the reconciled balance, ready for the audit file.',
      },
    ],
    reviews: [
      {
        author: 'Théodore B.',
        role: 'Accountant',
        rating: 5,
        comment:
          'The auto-matching feature is excellent. Reduced my reconciliation time from 2 hours to 20 minutes.',
        date: 'Jun 2026',
      },
      {
        author: 'Angélique M.',
        role: 'CPA Student',
        rating: 4,
        comment:
          'Perfect for exam practice. The reconciliation statement format matches the exam requirements.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      'Auto-transaction matching',
      'Manual match override',
      'Outstanding items identification',
      'Formal reconciliation statement',
      'Multi-account support',
    ],
    legalBasis: 'IAS 7 Statement of Cash Flows; ICPAR Foundation Level Syllabus',
    lastUpdated: 'Jul 2026',
  },

  'tool-trial-balance': {
    id: 'tool-trial-balance',
    overview:
      'Accepts a trial balance and checks for balance, sign convention errors, control account anomalies, and suspicious mappings. Proposes a financial statement mapping and exception report.',
    documentation: [
      'Validates that debits equal credits within the trial balance.',
      'Checks sign conventions: assets should be debit, liabilities credit.',
      'Identifies control account anomalies: debtors credit balance, creditors debit balance.',
      'Flags unusual account mappings and potential misclassifications.',
      'Proposes a financial statement mapping (P&L vs Balance Sheet).',
      'Generates an exception report with recommended corrections.',
    ],
    useCases: [
      {
        title: 'Pre-Audit Trial Balance Review',
        description: "An auditor reviewing a client's trial balance before starting the audit.",
      },
      {
        title: 'Financial Statement Preparation',
        description: 'An accountant using the health check before preparing financial statements.',
      },
      {
        title: 'Bookkeeping Quality Check',
        description: 'A firm reviewing the quality of bookkeeping before taking on a new client.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'Pre-Audit Trial Balance Check',
        context:
          "An audit team receives a client's trial balance and needs to identify issues before starting fieldwork.",
        steps: [
          'Import trial balance (CSV or manual entry)',
          'System checks: debits = credits ✓',
          'Sign convention check: 3 anomalies found',
          'Control account check: debtors credit balance flagged',
          'Mapping proposal generated',
          'Exception report with 5 items for client clarification',
        ],
        outcome:
          'The audit team identifies 5 issues before starting fieldwork, saving time and ensuring the financial statements are built on a clean trial balance.',
      },
    ],
    reviews: [
      {
        author: 'Félicien K.',
        role: 'Audit Manager',
        rating: 5,
        comment:
          'The control account anomaly detection is very useful. Catches issues that manual review misses.',
        date: 'Jun 2026',
      },
      {
        author: 'Cécile M.',
        role: 'Accountant',
        rating: 4,
        comment: 'The mapping proposal saves significant time in financial statement preparation.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Balance validation',
      'Sign convention check',
      'Control account anomaly detection',
      'Financial statement mapping',
      'Exception report',
    ],
    legalBasis: 'IAS 1 Presentation of Financial Statements; ICPAR Auditing Standards',
    lastUpdated: 'Jul 2026',
  },

  'tool-learning-modules': {
    id: 'tool-learning-modules',
    overview:
      '6 structured learning modules covering Taxation, VAT & EBM, PAYE/WHT/CIT/PIT, Bookkeeping, Bank Reconciliation, and Audit Documentation. Each module includes theory, worked examples, and self-assessment questions.',
    documentation: [
      'Module 1 — Taxation Fundamentals: Rwanda tax system overview, RRA structure, taxpayer obligations.',
      'Module 2 — VAT & EBM: VAT registration, EBM requirements, input/output VAT, returns.',
      'Module 3 — PAYE/WHT/CIT/PIT: Employment taxes, withholding obligations, corporate and personal income tax.',
      'Module 4 — Bookkeeping: Double-entry principles, journal entries, ledger accounts, trial balance.',
      'Module 5 — Bank Reconciliation: Reconciliation process, outstanding items, bank errors.',
      'Module 6 — Audit Documentation: Working papers, audit evidence, documentation standards.',
      'Each module: 45–90 minutes, includes worked examples and 10-question self-assessment.',
    ],
    useCases: [
      {
        title: 'CPA Exam Preparation',
        description:
          'A student preparing for Foundation Level papers using structured learning modules.',
      },
      {
        title: 'Professional Development',
        description: 'A practitioner refreshing their knowledge of Rwanda tax rules.',
      },
      {
        title: 'New Staff Training',
        description: 'A firm using the modules to onboard new accounting staff.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'Foundation Level Exam Preparation',
        context:
          'A student is preparing for the FA1 (Financial Accounting) Foundation Level paper.',
        steps: [
          'Select Module 4: Bookkeeping',
          'Complete theory section: 30 minutes',
          'Work through 5 journal entry examples',
          'Complete 10-question self-assessment',
          'Score: 7/10 — review flagged topics',
          'Proceed to Module 5: Bank Reconciliation',
        ],
        outcome:
          'The student builds a solid foundation in bookkeeping and bank reconciliation, directly relevant to the FA1 exam.',
      },
    ],
    reviews: [
      {
        author: 'Honorine N.',
        role: 'Foundation Student',
        rating: 5,
        comment: 'The worked examples are excellent. Much better than reading the textbook alone.',
        date: 'Jun 2026',
      },
      {
        author: 'Désiré M.',
        role: 'Accounting Lecturer',
        rating: 4,
        comment: 'I recommend these modules to all my students as supplementary material.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      '6 structured modules',
      'Worked examples',
      'Self-assessment questions',
      'Progress tracking',
      'Rwanda-specific content',
    ],
    legalBasis: 'ICPAR Rwanda CPA/CAT Syllabus 2024; RRA Rwanda Tax Laws',
    lastUpdated: 'Jul 2026',
  },

  'tool-study-materials': {
    id: 'tool-study-materials',
    overview:
      'Per-paper study guides for all 18 CPA/CAT papers across Foundation, Intermediate, and Advanced levels. Includes syllabus summaries, key topic notes, formula sheets, and past paper links.',
    documentation: [
      'Covers all 18 ICPAR CPA papers: 8 Foundation, 4 Intermediate, 6 Advanced.',
      'Each paper: syllabus summary, key topics, learning outcomes, recommended study hours.',
      'Formula sheets for quantitative papers (tax, financial management, financial reporting).',
      'Links to official ICPAR past papers and model answers.',
      'Study tips and common exam mistakes for each paper.',
      'Downloadable PDF study guides for offline use.',
    ],
    useCases: [
      {
        title: 'Paper-Specific Revision',
        description: 'A student revising for a specific CPA paper using the targeted study guide.',
      },
      {
        title: 'Formula Reference',
        description: 'A student using the formula sheet during revision for a quantitative paper.',
      },
      {
        title: 'Syllabus Coverage Check',
        description: 'A student checking which topics are examinable for an upcoming sitting.',
      },
    ],
    prerequisites: ['tool-paper-mapper'],
    scenarios: [
      {
        title: 'Advanced Level Tax Paper Revision',
        context: 'A student is preparing for the Advanced Taxation paper in the December sitting.',
        steps: [
          'Select paper: Advanced Taxation',
          'Review syllabus summary and key topics',
          'Download formula sheet: tax rates, bands, allowances',
          'Review common exam mistakes section',
          'Access past paper links for last 3 sittings',
          'Download PDF study guide for offline revision',
        ],
        outcome:
          'The student has a comprehensive revision package for Advanced Taxation, covering all examinable topics with formula references.',
      },
    ],
    reviews: [
      {
        author: 'Laetitia K.',
        role: 'Advanced Level Student',
        rating: 5,
        comment: 'The formula sheets are exactly what I needed. Saved me hours of note-making.',
        date: 'Jun 2026',
      },
      {
        author: 'Norbert M.',
        role: 'CPA Student',
        rating: 4,
        comment:
          'Very comprehensive. The common mistakes section is particularly useful for exam technique.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'All 18 CPA papers covered',
      'Formula sheets',
      'Syllabus summaries',
      'Past paper links',
      'Downloadable PDF guides',
    ],
    legalBasis: 'ICPAR Rwanda CPA/CAT Syllabus 2024',
    lastUpdated: 'Jul 2026',
  },

  'tool-tax-watch': {
    id: 'tool-tax-watch',
    overview:
      'Weekly digest of RRA, ICPAR, and IFRS changes. Shows previous rule vs new rule, effective date, affected users, required action, and which TaxIQ tools have been updated.',
    documentation: [
      'Covers regulatory changes from: RRA Rwanda, ICPAR, IASB (IFRS), IAASB (ISA), IPSASB.',
      'Each update shows: previous rule, new rule, effective date, affected taxpayer/user types.',
      'Required action section: what practitioners and students need to do in response.',
      'Links to primary source documents for each change.',
      'Shows which TaxIQ tools have been recalculated or updated following the change.',
      'Weekly digest delivered every Monday; urgent changes flagged immediately.',
    ],
    useCases: [
      {
        title: 'Regulatory Monitoring',
        description:
          'A practitioner staying current with Rwanda tax law changes affecting client work.',
      },
      {
        title: 'CPD Evidence',
        description:
          'A practitioner using the digest as evidence of ongoing professional development.',
      },
      {
        title: 'Exam Preparation',
        description: 'A student tracking recent IFRS and ISA changes that may appear in exams.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'New PAYE Band Announcement',
        context: 'RRA announces revised PAYE bands effective 1 January 2027.',
        steps: [
          'Tax Watch flags: PAYE Band Change — Effective 1 Jan 2027',
          'Shows: Previous bands vs New bands side by side',
          'Impact assessment: affects all employers and employees',
          'Required action: update payroll systems by 31 December 2026',
          'TaxIQ tools updated: Tax Calculator, Payroll Register',
          'Primary source: RRA Ministerial Order linked',
        ],
        outcome:
          'Practitioners are alerted to the PAYE change 6 weeks before it takes effect, giving time to update payroll systems and advise clients.',
      },
    ],
    reviews: [
      {
        author: 'Gérard N.',
        role: 'Tax Partner',
        rating: 5,
        comment:
          'The previous vs new rule comparison is exactly what I need to brief clients quickly.',
        date: 'Jun 2026',
      },
      {
        author: 'Violette M.',
        role: 'CPA Student',
        rating: 4,
        comment: 'Very useful for staying current with IFRS changes for the Advanced papers.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Previous vs new rule comparison',
      'Effective date tracking',
      'Required action guidance',
      'Primary source links',
      'TaxIQ tool update notifications',
    ],
    legalBasis: 'RRA Rwanda; ICPAR; IASB; IAASB — multiple sources, each update individually cited',
    lastUpdated: 'Jul 2026',
  },

  'tool-quiz-zone': {
    id: 'tool-quiz-zone',
    overview:
      '785 questions across all CPA/CAT papers and levels. Free access: 100 questions. Premium: full bank with performance analytics, weak area identification, and spaced repetition.',
    documentation: [
      '785 questions covering all 18 CPA/CAT papers across Foundation, Intermediate, and Advanced.',
      'Question types: multiple choice, true/false, short calculation.',
      'Free tier: 100 questions across Foundation Level papers.',
      'Premium: full 785-question bank with per-paper filtering.',
      'Performance analytics: score by paper, topic, and difficulty level.',
      'Weak area identification: flags topics where score < 60%.',
      'Spaced repetition: re-serves incorrectly answered questions at optimal intervals.',
    ],
    useCases: [
      {
        title: 'Daily Practice',
        description: 'A student doing 20 questions per day as part of their revision routine.',
      },
      {
        title: 'Weak Area Focus',
        description: 'A student targeting their weakest topics based on analytics.',
      },
      {
        title: 'Pre-Exam Assessment',
        description: 'A student doing a full paper quiz to assess readiness before the sitting.',
      },
    ],
    prerequisites: ['tool-paper-mapper'],
    scenarios: [
      {
        title: 'Foundation Level Exam Readiness Check',
        context:
          'A student is 2 weeks from their Foundation Level sitting and wants to assess readiness.',
        steps: [
          'Select: Foundation Level, All Papers',
          'Set: 50 questions, timed mode',
          'Complete quiz in 45 minutes',
          'Score: 68% overall',
          'Analytics show: weak in VAT (45%) and PAYE (52%)',
          'System recommends: focus revision on VAT and PAYE topics',
        ],
        outcome:
          'The student identifies their two weakest areas 2 weeks before the exam and focuses revision accordingly, improving their pass probability.',
      },
    ],
    reviews: [
      {
        author: 'Prisca N.',
        role: 'Foundation Student',
        rating: 5,
        comment:
          'The weak area analytics are brilliant. I knew exactly where to focus my last 2 weeks of revision.',
        date: 'Jun 2026',
      },
      {
        author: 'Valentin M.',
        role: 'CPA Student',
        rating: 5,
        comment: '785 questions is an incredible resource. The spaced repetition really works.',
        date: 'May 2026',
      },
      {
        author: 'Aimée K.',
        role: 'Advanced Student',
        rating: 4,
        comment: 'Great question quality. Would love more Advanced Level questions in the bank.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      '785-question bank',
      'Per-paper filtering',
      'Performance analytics',
      'Weak area identification',
      'Spaced repetition',
      'Timed and untimed modes',
    ],
    legalBasis: 'ICPAR Rwanda CPA/CAT Syllabus 2024',
    lastUpdated: 'Jul 2026',
  },

  'tool-mock-exams': {
    id: 'tool-mock-exams',
    overview:
      'Full 3-hour CPA paper mock exams with model answers. CBE Simulator mode replicates the computer-based exam environment. Includes timed/untimed practice and a marking workflow.',
    documentation: [
      'Full 3-hour mock exams for all 18 CPA/CAT papers.',
      'CBE Simulator mode: replicates the ICPAR computer-based exam interface.',
      'Timed mode: strict 3-hour countdown with auto-submit.',
      'Untimed mode: for learning and review without time pressure.',
      'Model answers with mark allocation and examiner commentary.',
      'Marking workflow: self-mark against model answers with score recording.',
      'Performance tracking: score history per paper across multiple attempts.',
    ],
    useCases: [
      {
        title: 'Pre-Exam Simulation',
        description:
          'A student doing a full 3-hour mock exam under exam conditions 2 weeks before the sitting.',
      },
      {
        title: 'CBE Familiarisation',
        description:
          'A student unfamiliar with the CBE format practising navigation and time management.',
      },
      {
        title: 'Model Answer Study',
        description: 'A student reviewing model answers to understand examiner expectations.',
      },
    ],
    prerequisites: ['tool-quiz-zone', 'tool-paper-mapper'],
    scenarios: [
      {
        title: 'Full Mock Exam Under Exam Conditions',
        context:
          'A student sits a full 3-hour Advanced Taxation mock exam 2 weeks before the December sitting.',
        steps: [
          'Select: Advanced Taxation, CBE Simulator mode, Timed',
          'Complete 3-hour exam under exam conditions',
          'Submit at end of 3 hours',
          'Self-mark against model answers',
          'Score: 58% (pass mark: 50%)',
          'Review examiner commentary on weak questions',
        ],
        outcome:
          'The student passes the mock with 58% and identifies 3 topic areas where examiner technique needs improvement before the actual sitting.',
      },
    ],
    reviews: [
      {
        author: 'Régine M.',
        role: 'Advanced Student',
        rating: 5,
        comment:
          'The CBE Simulator is exactly like the real exam. It completely removed my exam anxiety.',
        date: 'Jun 2026',
      },
      {
        author: 'Sylvestre N.',
        role: 'CPA Student',
        rating: 5,
        comment:
          'The model answers with examiner commentary are invaluable. Much better than just seeing the answer.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Full 3-hour mock exams',
      'CBE Simulator mode',
      'Timed and untimed practice',
      'Model answers with commentary',
      'Score history tracking',
    ],
    legalBasis: 'ICPAR Rwanda CPA/CAT Examination Format 2024',
    lastUpdated: 'Jul 2026',
  },

  'tool-bookkeeping-sandbox': {
    id: 'tool-bookkeeping-sandbox',
    overview:
      'Practice double-entry journal entries with a live trial balance that updates in real time. Includes error detection, T-account visualisation, and scenario-based exercises.',
    documentation: [
      'Double-entry journal entry practice with debit/credit validation.',
      'Live trial balance updates with each journal entry.',
      'T-account visualisation for each ledger account.',
      "Error detection: flags entries that don't balance or use incorrect accounts.",
      'Scenario-based exercises: 20 pre-built business scenarios from simple to complex.',
      'Covers: sales, purchases, payments, receipts, accruals, prepayments, depreciation.',
    ],
    useCases: [
      {
        title: 'Foundation Level Exam Practice',
        description: 'A student practising journal entries for the FA1 Financial Accounting paper.',
      },
      {
        title: 'Bookkeeping Skills Development',
        description: 'A new accounting staff member building double-entry skills.',
      },
      {
        title: 'Accruals and Prepayments',
        description: 'A student practising the more complex adjusting entries.',
      },
    ],
    prerequisites: ['tool-learning-modules'],
    scenarios: [
      {
        title: 'Month-End Adjusting Entries',
        context:
          'A student is practising month-end adjusting entries including accruals and prepayments.',
        steps: [
          'Select scenario: Month-End Adjustments',
          'Enter accrual for electricity: Dr Electricity Expense, Cr Accruals',
          'Live trial balance updates immediately',
          'Enter prepayment reversal: Dr Prepayments, Cr Insurance Expense',
          'System validates each entry',
          'View T-accounts for all affected ledger accounts',
        ],
        outcome:
          'The student correctly processes all 6 adjusting entries and sees the impact on the trial balance, building confidence for the exam.',
      },
    ],
    reviews: [
      {
        author: 'Clarisse N.',
        role: 'Foundation Student',
        rating: 5,
        comment:
          'The live trial balance is brilliant. I can immediately see the impact of each journal entry.',
        date: 'Jun 2026',
      },
      {
        author: 'Fidèle M.',
        role: 'Accounting Trainee',
        rating: 5,
        comment: 'The T-account visualisation finally made double-entry click for me.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      'Live trial balance',
      'T-account visualisation',
      'Error detection',
      '20 scenario exercises',
      'Debit/credit validation',
    ],
    legalBasis: 'ICPAR Foundation Level FA1 Syllabus; IAS 1',
    lastUpdated: 'Jul 2026',
  },

  'tool-simulations': {
    id: 'tool-simulations',
    overview:
      'Branching scenarios for tax, audit, and ethics dilemmas. Free: 2 scenarios. Premium: full library of 20+ scenarios covering real-world professional judgement situations.',
    documentation: [
      'Branching scenario engine: each decision leads to different outcomes and consequences.',
      'Tax scenarios: client advisory, aggressive tax planning, disclosure decisions.',
      'Audit scenarios: risk assessment, evidence evaluation, going concern judgements.',
      'Ethics scenarios: ICPAR Code of Ethics dilemmas, independence threats, confidentiality.',
      'Free tier: 2 introductory scenarios.',
      'Premium: 20+ scenarios across all categories with detailed debrief notes.',
      'Each scenario includes: ICPAR Code of Ethics references, learning points, alternative approaches.',
    ],
    useCases: [
      {
        title: 'Ethics Exam Preparation',
        description:
          'A student preparing for the Professional Ethics paper using realistic dilemma scenarios.',
      },
      {
        title: 'CPD Ethics Training',
        description: 'A practitioner completing CPD hours in professional ethics.',
      },
      {
        title: 'Team Training',
        description: 'A firm using scenarios for team ethics training and discussion.',
      },
    ],
    prerequisites: ['tool-learning-modules'],
    scenarios: [
      {
        title: 'Client Tax Aggressive Planning Dilemma',
        context:
          'A client asks their CPA to implement a tax structure that is technically legal but aggressive.',
        steps: [
          'Select scenario: Aggressive Tax Planning Request',
          'Read client briefing and proposed structure',
          'Decision point 1: Accept, decline, or seek more information?',
          'Choose: Seek more information',
          'Decision point 2: Client confirms structure is designed to avoid tax',
          'Choose: Decline and explain ICPAR ethical obligations',
          'Debrief: correct approach, ICPAR Code references, alternative advisory approach',
        ],
        outcome:
          'The student understands the ethical framework for handling aggressive tax planning requests and can apply it in real client situations.',
      },
    ],
    reviews: [
      {
        author: 'Joséphine N.',
        role: 'Advanced Student',
        rating: 5,
        comment:
          'The ethics scenarios are very realistic. Much better preparation than reading the Code of Ethics alone.',
        date: 'Jun 2026',
      },
      {
        author: 'Théophile K.',
        role: 'Audit Manager',
        rating: 4,
        comment:
          'Used these for team training. The branching format generates excellent discussion.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Branching scenario engine',
      'Tax, audit, and ethics scenarios',
      'ICPAR Code of Ethics references',
      'Detailed debrief notes',
      '20+ premium scenarios',
    ],
    legalBasis: 'ICPAR Code of Ethics 2024; IESBA Code of Ethics for Professional Accountants',
    lastUpdated: 'Jul 2026',
  },

  'tool-revision-planner': {
    id: 'tool-revision-planner',
    overview:
      'Schedule planner synced with ICPAR June and December exam sittings. Generates a week-by-week study calendar per paper based on your available study hours and sitting date.',
    documentation: [
      'Synced with ICPAR exam sitting dates: June and December each year.',
      'Input: papers to sit, available study hours per week, sitting date.',
      'Output: week-by-week study calendar with topic allocation per paper.',
      'Includes revision weeks, mock exam weeks, and rest days.',
      'Adjusts plan dynamically if study hours change.',
      'Export to calendar (ICS format) or PDF.',
    ],
    useCases: [
      {
        title: 'Sitting Preparation',
        description: 'A student planning their study schedule for a 3-paper sitting 12 weeks away.',
      },
      {
        title: 'Work-Study Balance',
        description: 'A working professional planning study around work commitments.',
      },
      {
        title: 'Multi-Paper Planning',
        description:
          'A student sitting 3 papers and needing to allocate study time across all three.',
      },
    ],
    prerequisites: ['tool-paper-mapper'],
    scenarios: [
      {
        title: '3-Paper December Sitting Plan',
        context:
          'A student is sitting 3 Foundation papers in December and has 15 study hours per week available.',
        steps: [
          'Select sitting: December 2026',
          'Select papers: FA1, FA2, MA1',
          'Enter available hours: 15 per week',
          'System generates 12-week study plan',
          'Week 1–4: FA1 core topics',
          'Week 5–8: FA2 core topics, FA1 revision',
          'Week 9–10: MA1 core topics, FA1/FA2 revision',
          'Week 11: Mock exams for all 3 papers',
          'Week 12: Final revision and rest',
        ],
        outcome:
          'The student has a structured 12-week plan that covers all 3 papers systematically, with built-in mock exam and revision weeks.',
      },
    ],
    reviews: [
      {
        author: 'Sandrine M.',
        role: 'Foundation Student',
        rating: 5,
        comment:
          'The week-by-week plan is exactly what I needed. No more guessing how to allocate my study time.',
        date: 'Jun 2026',
      },
      {
        author: 'Olivier K.',
        role: 'Working Professional',
        rating: 5,
        comment:
          'The work-study balance feature is brilliant. It accounts for my limited weekday hours.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'ICPAR sitting date sync',
      'Week-by-week study calendar',
      'Multi-paper allocation',
      'Dynamic plan adjustment',
      'ICS and PDF export',
    ],
    legalBasis: 'ICPAR Rwanda Examination Calendar 2026',
    lastUpdated: 'Jul 2026',
  },

  'tool-syllabus-coverage': {
    id: 'tool-syllabus-coverage',
    overview:
      'Maps your weak areas to every syllabus topic. Track coverage percentage per paper and level, with recommendations for where to focus revision.',
    documentation: [
      'Tracks coverage percentage for every syllabus topic across all 18 CPA/CAT papers.',
      'Integrates with Quiz Zone to automatically update coverage based on quiz performance.',
      'Identifies topics with < 60% coverage as weak areas requiring attention.',
      'Shows coverage heatmap: green (strong), amber (developing), red (weak).',
      'Recommends study resources for each weak topic.',
      'Premium feature — requires premium subscription.',
    ],
    useCases: [
      {
        title: 'Targeted Revision',
        description: 'A student identifying their weakest syllabus topics for focused revision.',
      },
      {
        title: 'Progress Monitoring',
        description: 'A student tracking their overall syllabus coverage as the exam approaches.',
      },
      {
        title: 'Study Plan Adjustment',
        description: 'A student adjusting their revision plan based on coverage analytics.',
      },
    ],
    prerequisites: ['tool-quiz-zone', 'tool-paper-mapper'],
    scenarios: [
      {
        title: 'Pre-Exam Coverage Review',
        context:
          'A student is 3 weeks from their Advanced Taxation exam and reviews their syllabus coverage.',
        steps: [
          'Open Syllabus Coverage Dashboard for Advanced Taxation',
          'View coverage heatmap: 12 topics green, 5 amber, 3 red',
          'Red topics: Transfer Pricing, DTA Application, Tax Avoidance',
          'Click each red topic for recommended resources',
          'Adjust revision plan to focus on 3 red topics',
          'Re-check coverage after 1 week of focused revision',
        ],
        outcome:
          'The student focuses their final 3 weeks on the 3 weakest topics, improving their overall coverage from 72% to 89% before the exam.',
      },
    ],
    reviews: [
      {
        author: 'Carine N.',
        role: 'Advanced Student',
        rating: 5,
        comment:
          "The coverage heatmap is the first thing I check. I can see exactly where I'm weak at a glance.",
        date: 'Jun 2026',
      },
      {
        author: 'Fabrice M.',
        role: 'Premium Subscriber',
        rating: 4,
        comment:
          'The integration with Quiz Zone means my coverage updates automatically. Very smart design.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Topic coverage tracking',
      'Coverage heatmap',
      'Weak area identification',
      'Quiz Zone integration',
      'Resource recommendations',
    ],
    legalBasis: 'ICPAR Rwanda CPA/CAT Syllabus 2024',
    lastUpdated: 'Jul 2026',
  },

  'tool-pass-rate': {
    id: 'tool-pass-rate',
    overview:
      'Compare your mock exam scores against ICPAR historical pass rates by paper and level. Understand where you stand relative to the national average.',
    documentation: [
      'ICPAR historical pass rates by paper, level, and sitting (June/December).',
      'Compares your mock exam scores against the national pass rate for each paper.',
      'Shows percentile ranking: where your score sits in the historical distribution.',
      'Identifies papers where you are below the national pass rate.',
      'Trend analysis: pass rate trends over the last 5 years per paper.',
      'Premium feature — requires premium subscription.',
    ],
    useCases: [
      {
        title: 'Exam Readiness Assessment',
        description:
          'A student comparing their mock scores to historical pass rates to assess readiness.',
      },
      {
        title: 'Paper Difficulty Understanding',
        description: 'A student understanding which papers have historically low pass rates.',
      },
      {
        title: 'Score Benchmarking',
        description: 'A student understanding their percentile ranking relative to all candidates.',
      },
    ],
    prerequisites: ['tool-mock-exams', 'tool-quiz-zone'],
    scenarios: [
      {
        title: 'Mock Score vs National Pass Rate',
        context: 'A student scores 55% on their Advanced Financial Reporting mock exam.',
        steps: [
          'Enter mock score: 55% for Advanced Financial Reporting',
          'System shows: national pass rate for this paper: 48%',
          'Your score is 7% above the national pass rate',
          'Percentile ranking: top 35% of candidates',
          'Historical trend: pass rate has been 45–52% over last 5 years',
          'Recommendation: maintain current preparation level',
        ],
        outcome:
          "The student sees they are performing above the national average and gains confidence, while understanding the paper's historical difficulty.",
      },
    ],
    reviews: [
      {
        author: 'Nadine K.',
        role: 'Advanced Student',
        rating: 5,
        comment:
          "Knowing I'm in the top 35% of candidates gave me real confidence going into the exam.",
        date: 'Jun 2026',
      },
      {
        author: 'Hervé M.',
        role: 'CPA Student',
        rating: 4,
        comment:
          'The historical pass rate trends are very useful for understanding which papers to take most seriously.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Historical pass rate data',
      'Mock score comparison',
      'Percentile ranking',
      'Paper difficulty trends',
      'Readiness assessment',
    ],
    legalBasis: 'ICPAR Rwanda Examination Statistics (published annually)',
    lastUpdated: 'Jul 2026',
  },

  'tool-past-papers': {
    id: 'tool-past-papers',
    overview:
      'Filter officially released ICPAR past papers by qualification, level, paper, and sitting. Free: access links to official material. Premium: attempt tracking and performance analytics.',
    documentation: [
      'Covers all officially released ICPAR past papers from 2018 to present.',
      'Filter by: qualification (CPA/CAT), level, paper, and sitting (June/December).',
      'Free tier: links to official ICPAR past paper PDFs.',
      'Premium: attempt tracking, score recording, topic mapping, and performance analytics.',
      'Includes model answers and examiner reports where officially released.',
      'Syllabus version filter: old syllabus vs revamped syllabus papers.',
    ],
    useCases: [
      {
        title: 'Past Paper Practice',
        description: 'A student working through past papers as part of their exam preparation.',
      },
      {
        title: 'Examiner Report Study',
        description: 'A student reading examiner reports to understand common mistakes.',
      },
      {
        title: 'Attempt Tracking',
        description: 'A student tracking which past papers they have attempted and their scores.',
      },
    ],
    prerequisites: ['tool-paper-mapper', 'tool-revision-planner'],
    scenarios: [
      {
        title: 'Systematic Past Paper Practice',
        context: 'A student is working through the last 5 years of Advanced Taxation past papers.',
        steps: [
          'Filter: Advanced Level, Advanced Taxation, 2021–2025',
          'View 10 past papers (5 years × 2 sittings)',
          'Download June 2025 paper and model answer',
          'Attempt paper under timed conditions',
          'Record score: 62%',
          'Analytics show: strong on computation, weak on advisory questions',
        ],
        outcome:
          'The student systematically works through 10 past papers, tracking their scores and identifying a consistent weakness in advisory-style questions.',
      },
    ],
    reviews: [
      {
        author: 'Espérance N.',
        role: 'Advanced Student',
        rating: 5,
        comment: 'Having all past papers in one place with attempt tracking is incredibly useful.',
        date: 'Jun 2026',
      },
      {
        author: 'Dieudonné M.',
        role: 'CPA Student',
        rating: 4,
        comment: 'The examiner reports are gold. I wish they were available for more papers.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'All ICPAR past papers',
      'Multi-filter search',
      'Attempt tracking',
      'Score recording',
      'Examiner reports',
      'Syllabus version filter',
    ],
    legalBasis: 'ICPAR Rwanda Past Paper Archive (official releases only)',
    lastUpdated: 'Jul 2026',
  },

  'tool-country-compare': {
    id: 'tool-country-compare',
    overview:
      'Compare tax rates side by side across Rwanda, Kenya, Uganda, and Tanzania. Covers PAYE, VAT, CIT, and WHT rates with a single input amount.',
    documentation: [
      'Four-country comparison: Rwanda, Kenya, Uganda, Tanzania.',
      'Tax types covered: PAYE (employment income), VAT (standard rate), CIT (corporate rate), WHT (dividends, interest, royalties, services).',
      "Enter one income/transaction amount and see all four countries' tax simultaneously.",
      'Shows effective tax rate for each country.',
      'Includes key differences in tax base, exemptions, and special rates.',
      'All rates sourced from RRA, KRA, URA, TRA — last verified Jul 2026.',
    ],
    useCases: [
      {
        title: 'Investment Location Decision',
        description:
          'A company comparing tax costs across EAC countries for a new investment decision.',
      },
      {
        title: 'Cross-Border Tax Planning',
        description:
          'A practitioner advising a client on the most tax-efficient EAC country for operations.',
      },
      {
        title: 'Exam Preparation',
        description: 'A CPA student comparing EAC tax rates for the Advanced Taxation paper.',
      },
    ],
    prerequisites: ['tool-tax-calculator'],
    scenarios: [
      {
        title: 'EAC Investment Location Comparison',
        context:
          'A company is deciding between Rwanda, Kenya, and Uganda for a new regional headquarters.',
        steps: [
          'Enter: projected annual profit USD 500,000',
          'Enter: projected payroll USD 200,000',
          'System calculates CIT, PAYE, and effective rates for all 4 countries',
          'Rwanda: CIT 28% standard rate (Law No. 051/2023)',
          'Kenya: CIT 30%, effective rate 30%',
          'Uganda: CIT 30%, effective rate 29%',
          'Tanzania: CIT 30%, effective rate 30%',
        ],
        outcome:
          "The company sees Rwanda's lower standard CIT rate makes it the most tax-efficient location, supporting the decision to establish the regional HQ in Kigali.",
      },
    ],
    reviews: [
      {
        author: 'Alexis N.',
        role: 'International Tax Advisor',
        rating: 5,
        comment:
          'The four-country comparison in one view is exactly what clients need for investment decisions.',
        date: 'Jun 2026',
      },
      {
        author: 'Micheline K.',
        role: 'CFO',
        rating: 5,
        comment: 'Used this for our EAC expansion analysis. Saved days of research.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      '4-country EAC comparison',
      'PAYE, VAT, CIT, WHT rates',
      'Effective rate calculation',
      'Single-input comparison',
      'Investment incentive notes',
    ],
    legalBasis: 'RRA Rwanda; KRA Kenya; URA Uganda; TRA Tanzania — all 2026 rates',
    lastUpdated: 'Jul 2026',
  },

  'tool-ratio-analyzer': {
    id: 'tool-ratio-analyzer',
    overview:
      '20+ financial ratios calculated from P&L and Balance Sheet inputs. Includes industry benchmarks, trend analysis, and interpretation guidance.',
    documentation: [
      'Liquidity ratios: current ratio, quick ratio, cash ratio.',
      'Profitability ratios: gross margin, net margin, ROE, ROA, ROCE.',
      'Efficiency ratios: asset turnover, inventory days, debtor days, creditor days.',
      'Leverage ratios: debt-to-equity, interest cover, gearing.',
      'Market ratios: EPS, P/E ratio (where applicable).',
      'Industry benchmarks for Rwanda manufacturing, services, and retail sectors.',
      'Trend analysis: compare ratios across 3 years.',
    ],
    useCases: [
      {
        title: 'Financial Health Assessment',
        description:
          "A practitioner assessing a client's financial health for a bank loan application.",
      },
      {
        title: 'Audit Analytical Procedures',
        description:
          'An auditor using ratio analysis as part of preliminary analytical procedures.',
      },
      {
        title: 'Exam Practice',
        description:
          'A CPA student practising ratio analysis for the Advanced Financial Reporting paper.',
      },
    ],
    prerequisites: ['tool-financial-statements'],
    scenarios: [
      {
        title: 'Bank Loan Application Support',
        context: 'A company needs to present financial ratios to a bank for a loan application.',
        steps: [
          'Enter P&L figures for current and prior year',
          'Enter Balance Sheet figures for current and prior year',
          'System calculates 20+ ratios automatically',
          'Compare against industry benchmarks',
          'Identify: current ratio 1.8 (benchmark 2.0) — slightly below',
          'Generate ratio report for bank presentation',
        ],
        outcome:
          'The company presents a professional ratio analysis to the bank, with commentary on areas below benchmark and improvement plans.',
      },
    ],
    reviews: [
      {
        author: 'Augustin N.',
        role: 'Financial Analyst',
        rating: 5,
        comment:
          'The industry benchmarks for Rwanda are very useful. Hard to find this data elsewhere.',
        date: 'Jun 2026',
      },
      {
        author: 'Béatrice M.',
        role: 'CPA Student',
        rating: 4,
        comment:
          'Excellent for exam practice. The interpretation guidance helps me understand what each ratio means.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      '20+ financial ratios',
      'Industry benchmarks',
      '3-year trend analysis',
      'Interpretation guidance',
      'Professional report export',
    ],
    legalBasis: 'IAS 1; ICPAR Advanced Financial Reporting Syllabus',
    lastUpdated: 'Jul 2026',
  },

  'tool-budget-variance': {
    id: 'tool-budget-variance',
    overview:
      'Actual vs budget variance analysis with commentary templates, percentage deviation reporting, and management account presentation.',
    documentation: [
      'Enter budget and actual figures for any period (monthly, quarterly, annual).',
      'Calculates absolute and percentage variance for each line item.',
      'Flags material variances: > 10% or > RWF 100,000 (configurable thresholds).',
      'Commentary templates for common variance explanations.',
      'Management account presentation format with RAG status indicators.',
      'Year-to-date cumulative variance tracking.',
    ],
    useCases: [
      {
        title: 'Monthly Management Accounts',
        description:
          'A finance team producing monthly management accounts with variance commentary.',
      },
      {
        title: 'Board Reporting',
        description: 'A CFO preparing board-level variance analysis with key messages.',
      },
      {
        title: 'Exam Practice',
        description:
          'A CPA student practising variance analysis for the Management Accounting paper.',
      },
    ],
    prerequisites: ['tool-financial-statements'],
    scenarios: [
      {
        title: 'Monthly Management Account Variance Report',
        context: "A company's finance team is preparing the March 2026 management accounts.",
        steps: [
          'Enter budget figures for March',
          'Enter actual figures for March',
          'System calculates variances for all 25 line items',
          'Material variances flagged: Revenue -12%, Salaries +8%',
          'Commentary templates populated for flagged variances',
          'Generate management account report with RAG indicators',
        ],
        outcome:
          'The finance team produces a professional management account report in 30 minutes, with variance commentary ready for the board meeting.',
      },
    ],
    reviews: [
      {
        author: 'Théodore N.',
        role: 'Finance Director',
        rating: 5,
        comment:
          'The commentary templates save significant time. Our board reports now take half the time to prepare.',
        date: 'Jun 2026',
      },
      {
        author: 'Solange K.',
        role: 'Management Accountant',
        rating: 4,
        comment: 'The RAG indicators make it very easy to highlight key issues for management.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Absolute and percentage variance',
      'Material variance flagging',
      'Commentary templates',
      'RAG status indicators',
      'YTD cumulative tracking',
    ],
    legalBasis: 'ICPAR Management Accounting Syllabus; CIMA Management Accounting Standards',
    lastUpdated: 'Jul 2026',
  },

  'tool-personalized-calendar': {
    id: 'tool-personalized-calendar',
    overview:
      'Two-layer personalised calendar combining Tax Deadlines (by country and taxpayer type) and Exam Sittings. Export to ICS for integration with your calendar app.',
    documentation: [
      'Tax Deadlines layer: personalised by country, taxpayer type, and active tax registrations.',
      'Exam Sittings layer: ICPAR June and December sitting dates, registration deadlines, results dates.',
      'Country-specific deadlines: separate dates for Rwanda, Kenya, Uganda, Tanzania.',
      'Taxpayer type filter: individual, company, partnership, NGO.',
      'Export to ICS format for Google Calendar, Outlook, Apple Calendar.',
      'Deadline reminders: email and in-app notifications (configurable).',
    ],
    useCases: [
      {
        title: 'Tax Compliance Calendar',
        description:
          'A practitioner setting up a personalised tax deadline calendar for their own practice.',
      },
      {
        title: 'Student Exam Planning',
        description: 'A student tracking exam registration deadlines and sitting dates.',
      },
      {
        title: 'Multi-Country Practice',
        description: 'A firm managing tax deadlines across multiple EAC countries.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'Setting Up a Personalised Tax Calendar',
        context:
          'A practitioner in Rwanda wants a personalised calendar showing all their tax and exam deadlines.',
        steps: [
          'Select country: Rwanda',
          'Select taxpayer type: Company',
          'Select active registrations: VAT, PAYE, CIT, WHT',
          'Enable exam sittings layer',
          'Calendar populates with all relevant deadlines',
          'Export to Google Calendar (ICS)',
        ],
        outcome:
          'The practitioner has a complete, personalised calendar with all tax and exam deadlines integrated into their Google Calendar, with 7-day advance reminders.',
      },
    ],
    reviews: [
      {
        author: 'Geneviève M.',
        role: 'Tax Practitioner',
        rating: 5,
        comment: 'The ICS export to Google Calendar is brilliant. I never miss a deadline now.',
        date: 'Jun 2026',
      },
      {
        author: 'Patrice N.',
        role: 'CPA Student',
        rating: 5,
        comment: 'Having exam deadlines and tax deadlines in one calendar is very convenient.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      'Tax and exam deadline layers',
      'Country-specific deadlines',
      'Taxpayer type personalisation',
      'ICS calendar export',
      'Configurable reminders',
    ],
    legalBasis: 'RRA Rwanda Tax Calendar 2026; ICPAR Examination Calendar 2026',
    lastUpdated: 'Jul 2026',
  },

  'tool-annual-events': {
    id: 'tool-annual-events',
    overview:
      'Tracks ATC, PSATF, governance workshops, and other ICPAR annual events with CPD hours estimator and a running total against the 40-hour annual requirement.',
    documentation: [
      'Lists all major ICPAR annual events: Annual Tax Conference (ATC), Public Sector Accounting and Tax Forum (PSATF), governance workshops.',
      'CPD hours estimator: shows CPD hours available from each event.',
      'Running total: tracks cumulative CPD hours against the 40-hour annual requirement.',
      'Registration links and deadlines for each event.',
      'Structured vs unstructured CPD classification for each event.',
      'Integrates with CPD Vault for automatic hour logging.',
    ],
    useCases: [
      {
        title: 'CPD Planning',
        description:
          'A practitioner planning which events to attend to meet their annual 40-hour CPD requirement.',
      },
      {
        title: 'Event Discovery',
        description: 'A practitioner discovering ICPAR events they were not aware of.',
      },
      {
        title: 'CPD Hour Tracking',
        description: 'A practitioner tracking their CPD hours from events attended.',
      },
    ],
    prerequisites: ['tool-cpd-vault'],
    scenarios: [
      {
        title: 'Annual CPD Planning',
        context:
          'A practitioner has completed 18 CPD hours by June and needs 22 more to meet the 40-hour requirement.',
        steps: [
          'View remaining events for the year',
          'ATC (September): 8 CPD hours available',
          'PSATF (October): 6 CPD hours available',
          'Governance Workshop (November): 4 CPD hours available',
          'Total available: 18 hours — still 4 hours short',
          'Identify additional unstructured CPD options',
        ],
        outcome:
          'The practitioner plans to attend ATC, PSATF, and the governance workshop, reaching 36 hours, and plans 4 hours of self-study to meet the 40-hour requirement.',
      },
    ],
    reviews: [
      {
        author: 'Félicité N.',
        role: 'CPA Practitioner',
        rating: 5,
        comment:
          "The CPD running total is very useful. I can see at a glance if I'm on track for the year.",
        date: 'Jun 2026',
      },
      {
        author: 'Léon M.',
        role: 'Audit Partner',
        rating: 4,
        comment: 'Good aggregation of ICPAR events. The CPD hour estimates are accurate.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      'ICPAR event listing',
      'CPD hours estimator',
      'Running CPD total',
      'Structured/unstructured classification',
      'CPD Vault integration',
    ],
    legalBasis: 'ICPAR Rwanda CPD Policy 2024; Practicing Certificate Regulations',
    lastUpdated: 'Jul 2026',
  },

  'tool-renewal-reminder': {
    id: 'tool-renewal-reminder',
    overview:
      'Timeline checklist for practicing certificate renewal with a countdown to the July 1 annual deadline. Covers CPD hours, membership fees, and declaration requirements.',
    documentation: [
      'Annual practicing certificate renewal deadline: 1 July each year.',
      'Checklist covers: CPD hours (40 minimum), membership subscription payment, annual declaration, PIE audit notification (if applicable).',
      'Countdown timer: days remaining to 1 July deadline.',
      'Status indicators: completed, in progress, not started for each requirement.',
      'Links to ICPAR renewal portal and payment gateway.',
      'Reminder notifications: 90, 60, 30, 14, and 7 days before deadline.',
    ],
    useCases: [
      {
        title: 'Annual Renewal Preparation',
        description: 'A practitioner preparing their annual practicing certificate renewal.',
      },
      {
        title: 'Compliance Monitoring',
        description: 'A firm partner monitoring renewal status for all firm members.',
      },
      {
        title: 'Early Warning',
        description: 'A practitioner who wants to start renewal preparation well in advance.',
      },
    ],
    prerequisites: ['tool-cpd-vault'],
    scenarios: [
      {
        title: 'Annual Practicing Certificate Renewal',
        context: 'A practitioner is preparing for the July 1 renewal deadline in April.',
        steps: [
          'Open renewal checklist',
          'Countdown: 87 days to 1 July',
          'CPD hours: 32/40 — 8 hours still needed',
          'Membership subscription: not yet paid',
          'Annual declaration: not yet completed',
          'Action plan: attend 2 CPD events, pay subscription, complete declaration',
        ],
        outcome:
          'The practitioner has a clear action plan with 87 days to complete all renewal requirements, avoiding the risk of a lapsed practicing certificate.',
      },
    ],
    reviews: [
      {
        author: 'Immaculée K.',
        role: 'CPA Practitioner',
        rating: 5,
        comment:
          'The countdown and checklist combination is perfect. I start renewal preparation 3 months early now.',
        date: 'Jun 2026',
      },
      {
        author: 'Augustin M.',
        role: 'Firm Partner',
        rating: 4,
        comment: 'We use this to monitor renewal status for all 8 partners in our firm.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'July 1 deadline countdown',
      'Renewal requirements checklist',
      'Status indicators',
      'ICPAR portal links',
      'Multi-stage reminders',
    ],
    legalBasis: 'ICPAR Rwanda Practicing Certificate Regulations 2024; Accountants Act No. 11/2008',
    lastUpdated: 'Jul 2026',
  },

  'tool-cpd-vault': {
    id: 'tool-cpd-vault',
    overview:
      'Log structured and unstructured CPD hours, carry-forward, waivers, and evidence. Track against annual requirements and export your CPD return for ICPAR submission.',
    documentation: [
      'Structured CPD: ICPAR events, courses, conferences — minimum 20 hours per year.',
      'Unstructured CPD: self-study, reading, online learning — maximum 20 hours per year.',
      'Carry-forward: up to 10 hours from prior year (structured only).',
      'Waivers: log approved ICPAR waivers with evidence.',
      'Evidence storage: upload certificates, attendance records, and reflection notes.',
      'Annual return export: formatted for ICPAR CPD return submission.',
      'Premium feature — requires premium subscription.',
    ],
    useCases: [
      {
        title: 'Annual CPD Logging',
        description: 'A practitioner logging all CPD activities throughout the year.',
      },
      {
        title: 'CPD Return Preparation',
        description: 'A practitioner preparing their annual CPD return for ICPAR submission.',
      },
      {
        title: 'Evidence Management',
        description: 'A practitioner storing CPD certificates and attendance records.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'Annual CPD Return Preparation',
        context: 'A practitioner is preparing their annual CPD return for submission to ICPAR.',
        steps: [
          'Review logged CPD activities for the year',
          'Structured hours: 24 (minimum 20 ✓)',
          'Unstructured hours: 16 (maximum 20 ✓)',
          'Total: 40 hours (minimum 40 ✓)',
          'Upload evidence for all structured activities',
          'Export CPD return in ICPAR format',
        ],
        outcome:
          'The practitioner submits a complete CPD return with all evidence attached, meeting the 40-hour requirement with a structured/unstructured split within the allowed limits.',
      },
    ],
    reviews: [
      {
        author: 'Claudette N.',
        role: 'CPA Practitioner',
        rating: 5,
        comment:
          'The evidence storage is excellent. No more searching for certificates at return time.',
        date: 'Jun 2026',
      },
      {
        author: 'Rémi M.',
        role: 'Audit Partner',
        rating: 5,
        comment:
          'The structured vs unstructured tracking is exactly what ICPAR requires. Very accurate.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Structured/unstructured tracking',
      'Carry-forward management',
      'Evidence storage',
      'Annual return export',
      'ICPAR format compliance',
    ],
    legalBasis: 'ICPAR Rwanda CPD Policy 2024; Practicing Certificate Regulations',
    lastUpdated: 'Jul 2026',
  },

  'tool-cpd-events': {
    id: 'tool-cpd-events',
    overview:
      'Upcoming ICPAR CPD events including ATC, PSATF, workshops, and webinars. Shows CPD hours available, registration links, and deadlines.',
    documentation: [
      'Lists all upcoming ICPAR-organised CPD events.',
      'Event details: date, venue, CPD hours, structured/unstructured classification, cost.',
      'Registration links and early-bird deadlines.',
      'Filter by: event type, CPD hours, date range, delivery mode (in-person/online).',
      'One-click CPD Vault logging for attended events.',
      'Integrates with Personalized Calendar for deadline reminders.',
    ],
    useCases: [
      {
        title: 'CPD Event Discovery',
        description: 'A practitioner finding upcoming ICPAR events to meet their CPD requirement.',
      },
      {
        title: 'CPD Planning',
        description: 'A practitioner planning their CPD calendar for the year.',
      },
      {
        title: 'Registration Management',
        description: 'A practitioner registering for events and tracking registration status.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'Finding CPD Events for Q3',
        context:
          'A practitioner needs 12 more CPD hours by September to stay on track for the year.',
        steps: [
          'Filter: July–September 2026, structured CPD',
          'View 4 upcoming events',
          'ATC (September): 8 hours, RWF 25,000',
          'Tax Update Webinar (July): 3 hours, free',
          'IFRS Workshop (August): 4 hours, RWF 15,000',
          'Register for Tax Update Webinar and IFRS Workshop (7 hours)',
        ],
        outcome:
          'The practitioner registers for 2 events covering 7 CPD hours, bringing their year-to-date total to 35 hours with 5 more needed from Q4 events.',
      },
    ],
    reviews: [
      {
        author: 'Violette N.',
        role: 'CPA Practitioner',
        rating: 4,
        comment: 'Good event listing. The one-click CPD Vault logging is very convenient.',
        date: 'Jun 2026',
      },
      {
        author: 'Théophile M.',
        role: 'Audit Manager',
        rating: 4,
        comment:
          'The filter by CPD hours is useful when I need a specific number of hours quickly.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'ICPAR event listing',
      'CPD hours per event',
      'Registration links',
      'Multi-filter search',
      'CPD Vault integration',
    ],
    legalBasis: 'ICPAR Rwanda CPD Policy 2024',
    lastUpdated: 'Jul 2026',
  },

  'tool-license-readiness': {
    id: 'tool-license-readiness',
    overview:
      'Checklist-based assessment of practicing certificate renewal readiness. Covers CPD hours, membership fees, declarations, and PIE audit notifications with status indicators.',
    documentation: [
      'Comprehensive checklist for practicing certificate renewal requirements.',
      'CPD hours verification: structured minimum, unstructured maximum, total minimum.',
      'Membership subscription payment status.',
      'Annual declaration completion.',
      'PIE (Public Interest Entity) audit notification requirements.',
      'Generates a readiness score and action list.',
      'Pack feature — requires pack purchase.',
    ],
    useCases: [
      {
        title: 'Pre-Renewal Assessment',
        description: 'A practitioner assessing their readiness for the July 1 renewal deadline.',
      },
      {
        title: 'Compliance Gap Analysis',
        description: 'A firm partner identifying compliance gaps across all firm members.',
      },
      {
        title: 'Regulatory Audit Preparation',
        description: 'A practitioner preparing for an ICPAR compliance review.',
      },
    ],
    prerequisites: ['tool-cpd-vault', 'tool-renewal-reminder'],
    scenarios: [
      {
        title: 'Pre-Renewal Readiness Assessment',
        context:
          'A practitioner wants to assess their renewal readiness 60 days before the July 1 deadline.',
        steps: [
          'Complete license readiness checklist',
          'CPD hours: 38/40 — 2 hours short',
          'Membership subscription: paid ✓',
          'Annual declaration: not completed ✗',
          'PIE notification: not applicable ✓',
          'Readiness score: 75% — 2 actions required',
        ],
        outcome:
          'The practitioner identifies 2 outstanding actions (2 CPD hours and annual declaration) with 60 days to complete them before the deadline.',
      },
    ],
    reviews: [
      {
        author: 'Alphonsine M.',
        role: 'CPA Practitioner',
        rating: 5,
        comment: 'The readiness score gives me a clear picture of where I stand. Very useful tool.',
        date: 'Jun 2026',
      },
      {
        author: 'Barnabé N.',
        role: 'Firm Partner',
        rating: 4,
        comment: 'We use this for all partners in our firm. The action list is very practical.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      'Renewal requirements checklist',
      'Readiness score',
      'CPD hours verification',
      'Action list generation',
      'PIE notification guidance',
    ],
    legalBasis: 'ICPAR Rwanda Practicing Certificate Regulations 2024; Accountants Act No. 11/2008',
    lastUpdated: 'Jul 2026',
  },

  'tool-governance-assessment': {
    id: 'tool-governance-assessment',
    overview:
      'Governance readiness checker aligned with ICPAR governance workshops. Scores organisations as Basic, Developing, or Advanced across key governance dimensions.',
    documentation: [
      'Assessment dimensions: board composition, audit committee, risk management, internal controls, financial reporting, stakeholder engagement.',
      'Scoring: Basic (0–40%), Developing (41–70%), Advanced (71–100%).',
      'Aligned with ICPAR Corporate Governance Workshop content.',
      'Generates a governance improvement roadmap.',
      'Benchmarks against Rwanda Corporate Governance Code.',
      'Suitable for companies, NGOs, and public entities.',
    ],
    useCases: [
      {
        title: 'Board Self-Assessment',
        description: 'A board conducting an annual governance self-assessment.',
      },
      {
        title: 'Governance Improvement Planning',
        description:
          'A company using the assessment to identify governance improvement priorities.',
      },
      {
        title: 'CPD Evidence',
        description: 'A practitioner using the assessment as evidence of governance CPD.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'Annual Board Governance Self-Assessment',
        context: "A company's board is conducting its annual governance self-assessment.",
        steps: [
          'Complete 45-question governance assessment',
          'Board composition: 65% (Developing)',
          'Audit committee: 80% (Advanced)',
          'Risk management: 45% (Developing)',
          'Internal controls: 70% (Developing)',
          'Overall score: 65% (Developing)',
          'Generate improvement roadmap for risk management',
        ],
        outcome:
          'The board identifies risk management as the priority improvement area and commissions a risk management framework review.',
      },
    ],
    reviews: [
      {
        author: 'Cécile N.',
        role: 'Company Secretary',
        rating: 5,
        comment:
          'The improvement roadmap is very actionable. We used it to prioritise our governance work for the year.',
        date: 'Jun 2026',
      },
      {
        author: 'Gérard M.',
        role: 'Board Member',
        rating: 4,
        comment:
          'Good alignment with the Rwanda Corporate Governance Code. The scoring is fair and transparent.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Multi-dimension governance assessment',
      'Basic/Developing/Advanced scoring',
      'Improvement roadmap',
      'Rwanda Code alignment',
      'Board self-assessment format',
    ],
    legalBasis: 'Rwanda Corporate Governance Code 2021; ICPAR Governance Workshop Framework',
    lastUpdated: 'Jul 2026',
  },

  'tool-audit-quality': {
    id: 'tool-audit-quality',
    overview:
      'ICPAR Audit Quality Sanctions framework alignment checker. Produces a RAG (Red/Amber/Green) status report with a remediation action list.',
    documentation: [
      'Aligned with ICPAR Audit Quality Sanctions Framework 2024.',
      'Assessment areas: engagement quality, documentation, independence, ethics, technical competence.',
      'RAG status: Red (immediate action required), Amber (improvement needed), Green (compliant).',
      'Remediation action list with priority ranking and suggested timelines.',
      'Suitable for audit firms of all sizes.',
      'For Firms only — requires firm-level subscription.',
    ],
    useCases: [
      {
        title: 'Pre-Inspection Preparation',
        description: 'An audit firm preparing for an ICPAR quality inspection.',
      },
      {
        title: 'Annual Quality Review',
        description: 'A firm conducting its annual internal quality review.',
      },
      {
        title: 'New Partner Onboarding',
        description: 'A firm assessing quality compliance when a new partner joins.',
      },
    ],
    prerequisites: ['tool-isqm'],
    scenarios: [
      {
        title: 'Pre-ICPAR Inspection Quality Check',
        context:
          'An audit firm is preparing for an ICPAR quality inspection scheduled in 3 months.',
        steps: [
          'Complete audit quality assessment (60 questions)',
          'Engagement quality: Green ✓',
          'Documentation: Amber — 3 improvement areas',
          'Independence: Red — 1 critical issue',
          'Ethics: Green ✓',
          'Generate remediation action list',
          'Priority 1: Resolve independence issue within 30 days',
        ],
        outcome:
          'The firm identifies and resolves the independence issue 2 months before the inspection, avoiding a potential sanctions finding.',
      },
    ],
    reviews: [
      {
        author: 'Théodore N.',
        role: 'Audit Partner',
        rating: 5,
        comment:
          'The RAG status is very clear. We resolved our Red items before the ICPAR inspection.',
        date: 'Jun 2026',
      },
      {
        author: 'Martine M.',
        role: 'Quality Manager',
        rating: 5,
        comment:
          'Excellent alignment with the ICPAR sanctions framework. Very accurate assessment.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'ICPAR sanctions framework alignment',
      'RAG status reporting',
      'Remediation action list',
      'Priority ranking',
      'Pre-inspection preparation',
    ],
    legalBasis: 'ICPAR Audit Quality Sanctions Framework 2024; ISQM 1 & 2',
    lastUpdated: 'Jul 2026',
  },

  'tool-practical-logbook': {
    id: 'tool-practical-logbook',
    overview:
      'Record roles, competencies, practical experience periods, supervisor sign-off, and evidence for the ICPAR practical experience requirement.',
    documentation: [
      'Records practical experience periods: employer, role, dates, responsibilities.',
      'Competency framework: maps experience to ICPAR competency requirements.',
      'Supervisor sign-off: records supervisor details and approval status.',
      'Evidence upload: supporting documents for each experience period.',
      'Progress tracking: percentage of competency requirements met.',
      'Export: formatted practical experience record for ICPAR submission.',
      'Premium feature — requires premium subscription.',
    ],
    useCases: [
      {
        title: 'Practical Experience Recording',
        description:
          'A student recording their practical experience as they progress through their career.',
      },
      {
        title: 'Competency Gap Analysis',
        description:
          'A student identifying which competency areas still need practical experience.',
      },
      {
        title: 'ICPAR Submission Preparation',
        description: 'A student preparing their practical experience record for ICPAR review.',
      },
    ],
    prerequisites: ['tool-pathway-planner'],
    scenarios: [
      {
        title: 'Recording 2 Years of Practical Experience',
        context:
          'A student has completed 2 years of practical experience and needs to document it for ICPAR.',
        steps: [
          'Add experience period: Employer, Role, Dates',
          'Map responsibilities to ICPAR competency framework',
          'Record supervisor details and obtain sign-off',
          'Upload supporting evidence (job description, performance review)',
          'Check competency coverage: 78% of requirements met',
          'Identify gap: audit competency needs more experience',
        ],
        outcome:
          'The student has a complete, ICPAR-formatted practical experience record with 78% competency coverage and a clear plan to address the audit competency gap.',
      },
    ],
    reviews: [
      {
        author: 'Yvette N.',
        role: 'CPA Student',
        rating: 5,
        comment:
          'The competency mapping is excellent. I can see exactly which areas I still need to develop.',
        date: 'Jun 2026',
      },
      {
        author: 'Fabrice M.',
        role: 'Trainee Accountant',
        rating: 4,
        comment:
          'Much better than keeping a manual logbook. The supervisor sign-off feature is very useful.',
        date: 'Apr 2026',
      },
    ],
    keyFeatures: [
      'Experience period recording',
      'Competency framework mapping',
      'Supervisor sign-off',
      'Evidence upload',
      'ICPAR submission export',
    ],
    legalBasis: 'ICPAR Rwanda Practical Experience Requirements 2024; Accountants Act No. 11/2008',
    lastUpdated: 'Jul 2026',
  },

  'tool-jobs-board': {
    id: 'tool-jobs-board',
    overview:
      'Filterable feed of ICPAR jobs, tenders, consultations, and accounting opportunities with source links and closing-date reminders.',
    documentation: [
      'Aggregates opportunities from ICPAR Rwanda official announcements.',
      'Categories: employment, tenders, consultancy, internships.',
      'Filter by: category, location, qualification level, closing date.',
      'Source links to original postings for verification.',
      'Closing-date reminders: set alerts for opportunities of interest.',
      'Application guidance for ICPAR-specific opportunities.',
    ],
    useCases: [
      {
        title: 'Job Search',
        description: 'A newly qualified CPA searching for their first professional role.',
      },
      {
        title: 'Tender Opportunities',
        description: 'A firm looking for audit and consultancy tenders.',
      },
      {
        title: 'Internship Search',
        description: 'A CPA student looking for practical experience internships.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'New CPA Job Search',
        context: 'A newly qualified CPA is looking for their first role in public practice.',
        steps: [
          'Filter: Employment, Public Practice, Kigali',
          'View 8 matching opportunities',
          'Set closing-date reminder for 3 opportunities',
          'Click source links to verify original postings',
          'Apply directly through employer websites',
        ],
        outcome:
          'The new CPA identifies 3 relevant opportunities and applies before the closing dates, having been alerted by the reminder system.',
      },
    ],
    reviews: [
      {
        author: 'Josiane N.',
        role: 'Newly Qualified CPA',
        rating: 4,
        comment:
          'Found my first job through this board. The closing-date reminders are very useful.',
        date: 'Jun 2026',
      },
      {
        author: 'Etienne M.',
        role: 'Firm Partner',
        rating: 4,
        comment: 'Good source of tender opportunities. The filter by category saves time.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Multi-category opportunity feed',
      'Filter by category and location',
      'Source link verification',
      'Closing-date reminders',
      'ICPAR official opportunities',
    ],
    legalBasis: 'ICPAR Rwanda Official Announcements',
    lastUpdated: 'Jul 2026',
  },

  'tool-aml-center': {
    id: 'tool-aml-center',
    overview:
      'Client onboarding/KYC, risk assessments, beneficial owner evidence, PEP/sanctions checks, periodic review dates, and an immutable decision log for AML compliance.',
    documentation: [
      'Client onboarding: KYC document checklist, identity verification, source of funds.',
      'Risk assessment: institutional and client-level risk scoring.',
      'Beneficial ownership: UBO identification and evidence documentation.',
      'PEP/sanctions screening: politically exposed persons and sanctions list checks.',
      'Periodic review: scheduled review dates based on risk level.',
      'Decision log: immutable audit trail of all AML decisions.',
      'For Firms only — requires firm-level subscription.',
    ],
    useCases: [
      {
        title: 'New Client Onboarding',
        description: 'A firm onboarding a new corporate client with AML/KYC compliance.',
      },
      {
        title: 'Annual Client Review',
        description: 'A firm conducting annual AML reviews for existing high-risk clients.',
      },
      {
        title: 'Regulatory Inspection Preparation',
        description: 'A firm preparing for an FRB/ICPAR AML compliance inspection.',
      },
    ],
    prerequisites: ['tool-beneficial-ownership'],
    scenarios: [
      {
        title: 'New Corporate Client Onboarding',
        context: 'A firm is onboarding a new corporate client for audit services.',
        steps: [
          'Complete KYC document checklist for corporate client',
          'Identify beneficial owners (25% threshold)',
          'Run PEP/sanctions check on all directors and UBOs',
          'Assess client risk: Medium',
          'Set periodic review: 12 months',
          'Log acceptance decision with rationale',
        ],
        outcome:
          'The firm completes AML onboarding in 45 minutes with a complete, immutable decision record that satisfies FRB and ICPAR requirements.',
      },
    ],
    reviews: [
      {
        author: 'Anastase N.',
        role: 'Compliance Partner',
        rating: 5,
        comment:
          'The immutable decision log is exactly what regulators want to see. Excellent tool.',
        date: 'Jun 2026',
      },
      {
        author: 'Pélagie M.',
        role: 'AML Officer',
        rating: 5,
        comment: 'The PEP/sanctions check integration saves significant time in client onboarding.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'KYC document checklist',
      'Risk assessment',
      'PEP/sanctions screening',
      'Immutable decision log',
      'Periodic review scheduling',
    ],
    legalBasis: 'Rwanda AML Law No. 058/2018; FRB AML Regulations; ICPAR AML Guidance',
    lastUpdated: 'Jul 2026',
  },

  'tool-beneficial-ownership': {
    id: 'tool-beneficial-ownership',
    overview:
      "Beneficial ownership structure analysis applying Rwanda's 25% threshold rule. UBO identification flowchart with evidence documentation requirements.",
    documentation: [
      'Rwanda 25% threshold: identifies all persons holding ≥ 25% ownership or control.',
      'UBO identification flowchart: step-by-step process for complex ownership structures.',
      'Multi-layer structure analysis: traces ownership through intermediate holding companies.',
      'Evidence requirements: what documents are needed for each UBO.',
      'Generates a beneficial ownership declaration for regulatory submission.',
      'Pack feature — requires pack purchase.',
    ],
    useCases: [
      {
        title: 'Corporate Client UBO Identification',
        description: 'A firm identifying the ultimate beneficial owners of a new corporate client.',
      },
      {
        title: 'Complex Structure Analysis',
        description: 'Tracing beneficial ownership through a multi-layer holding structure.',
      },
      {
        title: 'Regulatory Declaration',
        description: 'Preparing a beneficial ownership declaration for RDB or FRB submission.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'Multi-Layer Ownership Structure Analysis',
        context: 'A firm needs to identify the UBOs of a client with a complex holding structure.',
        steps: [
          'Enter ownership structure: 3 layers, 5 entities',
          'Tool applies 25% threshold at each layer',
          'Identifies 2 UBOs through intermediate holdings',
          'Shows evidence requirements for each UBO',
          'Generates beneficial ownership declaration',
          'Flags: 1 UBO is a PEP — refer to AML Center',
        ],
        outcome:
          'The firm correctly identifies 2 UBOs through a complex 3-layer structure and generates a compliant beneficial ownership declaration.',
      },
    ],
    reviews: [
      {
        author: 'Innocent N.',
        role: 'Corporate Lawyer',
        rating: 5,
        comment:
          'The multi-layer structure analysis is excellent. Handles complex holding structures accurately.',
        date: 'Jun 2026',
      },
      {
        author: 'Scholastique M.',
        role: 'Compliance Manager',
        rating: 4,
        comment: 'The UBO flowchart makes a complex process very clear. Good regulatory alignment.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      '25% threshold analysis',
      'Multi-layer structure tracing',
      'UBO identification flowchart',
      'Evidence requirements',
      'Beneficial ownership declaration',
    ],
    legalBasis:
      'Rwanda Companies Act 2009; RDB Beneficial Ownership Regulations; FRB AML Regulations',
    lastUpdated: 'Jul 2026',
  },

  'tool-isqm': {
    id: 'tool-isqm',
    overview:
      'ISQM 1 & 2 implementation readiness assessment with gap analysis and a prioritised action plan for audit firms.',
    documentation: [
      'ISQM 1: System of Quality Management — 6 components: governance, risk assessment, relevant ethical requirements, acceptance and continuance, engagement performance, resources, information and communication, monitoring and remediation.',
      'ISQM 2: Engagement Quality Reviews — scope, criteria, documentation.',
      'Gap analysis: current state vs ISQM requirements.',
      'Prioritised action plan: high, medium, low priority gaps.',
      'Implementation timeline: suggested milestones for full ISQM compliance.',
      'For Firms only — requires firm-level subscription.',
    ],
    useCases: [
      {
        title: 'ISQM Implementation',
        description: 'A firm implementing ISQM 1 & 2 for the first time.',
      },
      {
        title: 'Annual ISQM Review',
        description: 'A firm conducting its annual ISQM effectiveness evaluation.',
      },
      {
        title: 'Pre-Inspection Preparation',
        description: 'A firm preparing for an ICPAR quality inspection focused on ISQM.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'ISQM 1 Gap Analysis',
        context: 'A mid-size audit firm is implementing ISQM 1 for the first time.',
        steps: [
          'Complete ISQM 1 readiness assessment (80 questions)',
          'Governance and leadership: 70% compliant',
          'Risk assessment: 45% compliant — major gap',
          'Engagement performance: 80% compliant',
          'Monitoring and remediation: 30% compliant — critical gap',
          'Generate prioritised action plan',
          'Priority 1: Implement risk assessment process (3 months)',
        ],
        outcome:
          'The firm has a clear ISQM 1 implementation roadmap with 2 critical gaps identified and a 6-month implementation timeline.',
      },
    ],
    reviews: [
      {
        author: 'Déogratias N.',
        role: 'Managing Partner',
        rating: 5,
        comment:
          'The gap analysis is very thorough. The prioritised action plan made our ISQM implementation manageable.',
        date: 'Jun 2026',
      },
      {
        author: 'Consolée M.',
        role: 'Quality Director',
        rating: 5,
        comment:
          'Excellent alignment with ISQM 1 & 2 requirements. Saved months of implementation planning.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'ISQM 1 & 2 assessment',
      'Gap analysis',
      'Prioritised action plan',
      'Implementation timeline',
      'Annual review support',
    ],
    legalBasis:
      'ISQM 1 (effective 15 December 2022); ISQM 2 (effective 15 December 2022); ICPAR Quality Standards',
    lastUpdated: 'Jul 2026',
  },

  'tool-ifrs-s1s2': {
    id: 'tool-ifrs-s1s2',
    overview:
      'Sustainability disclosure readiness assessment covering IFRS S1 general requirements and IFRS S2 climate-related disclosures for Rwandan entities.',
    documentation: [
      'IFRS S1: General Requirements for Disclosure of Sustainability-related Financial Information.',
      'IFRS S2: Climate-related Disclosures — governance, strategy, risk management, metrics and targets.',
      'Readiness assessment: current disclosure practices vs IFRS S1/S2 requirements.',
      'Gap analysis: identifies missing disclosures and data gaps.',
      'Implementation roadmap: phased approach to IFRS S1/S2 compliance.',
      'For Firms only — requires firm-level subscription.',
    ],
    useCases: [
      {
        title: 'Sustainability Disclosure Readiness',
        description: 'A company assessing its readiness for IFRS S1/S2 disclosures.',
      },
      {
        title: 'Climate Risk Assessment',
        description: 'A company identifying and disclosing climate-related risks under IFRS S2.',
      },
      {
        title: 'Investor Reporting',
        description: 'A company preparing sustainability disclosures for investor reporting.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'IFRS S1/S2 Readiness Assessment',
        context: 'A listed company is assessing its readiness for IFRS S1/S2 disclosures.',
        steps: [
          'Complete IFRS S1 readiness assessment',
          'Governance disclosures: 60% ready',
          'Strategy disclosures: 40% ready — significant gap',
          'Complete IFRS S2 climate assessment',
          'Climate risk identification: 30% ready — major gap',
          'Generate implementation roadmap: 18-month plan',
        ],
        outcome:
          'The company has a clear 18-month roadmap to achieve IFRS S1/S2 compliance, with strategy and climate risk as priority areas.',
      },
    ],
    reviews: [
      {
        author: 'Gaspard N.',
        role: 'CFO',
        rating: 5,
        comment:
          'The IFRS S2 climate risk assessment is very comprehensive. Exactly what we needed for investor reporting.',
        date: 'Jun 2026',
      },
      {
        author: 'Odile M.',
        role: 'Sustainability Manager',
        rating: 4,
        comment:
          'Good alignment with IFRS S1/S2 requirements. The implementation roadmap is very practical.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'IFRS S1 & S2 assessment',
      'Climate risk identification',
      'Gap analysis',
      'Implementation roadmap',
      'Investor reporting support',
    ],
    legalBasis:
      'IFRS S1 (effective 1 January 2024); IFRS S2 (effective 1 January 2024); ISSB Standards',
    lastUpdated: 'Jul 2026',
  },

  'tool-independence-checker': {
    id: 'tool-independence-checker',
    overview:
      'Evaluates financial interests, relationships, services, tenure, and other independence threats. Records safeguards and approval decisions linked to applicable ethics requirements.',
    documentation: [
      'Threat categories: self-interest, self-review, advocacy, familiarity, intimidation.',
      'Safeguard evaluation: identifies appropriate safeguards for each threat.',
      'Financial interest check: direct and indirect financial interests in audit clients.',
      'Non-audit services: evaluates independence implications of non-audit services.',
      'Tenure tracking: partner rotation requirements and cooling-off periods.',
      'Approval records: documents independence decisions with approver and date.',
      'For Firms only — requires firm-level subscription.',
    ],
    useCases: [
      {
        title: 'New Engagement Independence Check',
        description: 'A firm checking independence before accepting a new audit engagement.',
      },
      {
        title: 'Annual Independence Declaration',
        description:
          'A firm collecting annual independence declarations from all professional staff.',
      },
      {
        title: 'Non-Audit Service Evaluation',
        description:
          'A firm evaluating whether a non-audit service compromises audit independence.',
      },
    ],
    prerequisites: ['tool-engagement-acceptance'],
    scenarios: [
      {
        title: 'New Audit Engagement Independence Check',
        context: 'A firm is considering accepting a new audit engagement for a listed company.',
        steps: [
          'Enter client details and proposed engagement team',
          'Check financial interests: none identified ✓',
          'Check relationships: one team member has family connection — flagged',
          'Evaluate safeguard: remove team member from engagement',
          'Check non-audit services: tax advisory — evaluate threat',
          'Tax advisory: self-review threat — document safeguards',
          'Record independence decision with approver',
        ],
        outcome:
          'The firm identifies and resolves 2 independence issues before accepting the engagement, with a complete documented decision record.',
      },
    ],
    reviews: [
      {
        author: 'Sylvain N.',
        role: 'Ethics Partner',
        rating: 5,
        comment:
          'The threat and safeguard framework is very well implemented. Links to the IESBA Code are excellent.',
        date: 'Jun 2026',
      },
      {
        author: 'Régine M.',
        role: 'Audit Partner',
        rating: 5,
        comment:
          'The approval record feature is invaluable for regulatory inspections. Very thorough tool.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Threat category assessment',
      'Safeguard evaluation',
      'Financial interest check',
      'Non-audit service evaluation',
      'Approval records',
    ],
    legalBasis: 'IESBA Code of Ethics Part 4A; ICPAR Independence Standards; ISA 220',
    lastUpdated: 'Jul 2026',
  },

  'tool-engagement-acceptance': {
    id: 'tool-engagement-acceptance',
    overview:
      'Client integrity, competence, resources, conflicts, and independence check for new and continuing engagements. Produces a dated decision record and follow-up actions.',
    documentation: [
      'Client integrity assessment: background check, reputation, management integrity.',
      'Competence assessment: does the firm have the skills and knowledge for this engagement?',
      'Resources assessment: does the firm have sufficient staff and time?',
      'Conflict check: existing clients, related parties, adverse interests.',
      'Independence check: links to Independence & Conflict Checker.',
      'Predecessor communication: requirements for new audit engagements.',
      'Decision record: dated acceptance/decline decision with rationale.',
      'For Firms only — requires firm-level subscription.',
    ],
    useCases: [
      {
        title: 'New Client Acceptance',
        description: 'A firm evaluating whether to accept a new audit or advisory client.',
      },
      {
        title: 'Engagement Continuance',
        description: 'A firm conducting its annual continuance assessment for existing clients.',
      },
      {
        title: 'Conflict Check',
        description: 'A firm checking for conflicts before accepting a new engagement.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'New Audit Client Acceptance Decision',
        context:
          'A firm is evaluating whether to accept a new audit engagement for a manufacturing company.',
        steps: [
          'Complete client integrity assessment: 8 questions',
          'Integrity score: 85% — acceptable',
          'Competence assessment: manufacturing sector — firm has relevant experience ✓',
          'Resources: 3 senior staff available ✓',
          'Conflict check: no conflicts identified ✓',
          'Independence check: passed ✓',
          'Record acceptance decision with rationale',
        ],
        outcome:
          'The firm accepts the engagement with a complete, dated decision record covering all ISQM 1 acceptance requirements.',
      },
    ],
    reviews: [
      {
        author: 'Théodore M.',
        role: 'Managing Partner',
        rating: 5,
        comment:
          'The structured acceptance process has improved our client selection significantly. Excellent tool.',
        date: 'Jun 2026',
      },
      {
        author: 'Cécile N.',
        role: 'Quality Manager',
        rating: 5,
        comment: 'The decision record format is exactly what ISQM 1 requires. Very well designed.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Client integrity assessment',
      'Competence and resources check',
      'Conflict check',
      'Predecessor communication',
      'Dated decision record',
    ],
    legalBasis: 'ISQM 1 (Acceptance and Continuance); ISA 220; IESBA Code of Ethics',
    lastUpdated: 'Jul 2026',
  },

  'tool-ifrs-disclosure': {
    id: 'tool-ifrs-disclosure',
    overview:
      'General IFRS presentation and disclosure checklist with applicability filtering, evidence attachment, reviewer sign-off, and period-to-period rollover.',
    documentation: [
      'Covers all major IFRS disclosure requirements: IAS 1, IFRS 7, IFRS 13, IFRS 15, IFRS 16, and more.',
      'Applicability filter: marks items as applicable, not applicable, or not material.',
      'Evidence attachment: link working papers to each disclosure requirement.',
      'Reviewer sign-off: two-level review with date and reviewer name.',
      'Period rollover: carry forward prior year responses as starting point.',
      'For Firms only — requires firm-level subscription.',
    ],
    useCases: [
      {
        title: 'Annual Financial Statement Audit',
        description: 'An audit team checking IFRS disclosure completeness for an annual audit.',
      },
      {
        title: 'Financial Statement Preparation',
        description: 'A company preparing IFRS-compliant financial statements.',
      },
      {
        title: 'Disclosure Review',
        description:
          'A reviewer checking disclosure completeness before financial statement sign-off.',
      },
    ],
    prerequisites: ['tool-financial-statements'],
    scenarios: [
      {
        title: 'Annual Audit IFRS Disclosure Check',
        context:
          "An audit team is checking IFRS disclosure completeness for a listed company's annual financial statements.",
        steps: [
          'Open IFRS disclosure checklist for current year',
          'Roll forward prior year responses',
          'Filter: applicable standards for this entity',
          'Review 145 applicable disclosure items',
          'Flag 8 items as incomplete',
          'Attach working paper evidence for each item',
          'Reviewer sign-off on completed items',
        ],
        outcome:
          'The audit team completes the disclosure checklist with 8 items requiring client follow-up, all documented with evidence and reviewer sign-off.',
      },
    ],
    reviews: [
      {
        author: 'Monique N.',
        role: 'Audit Senior',
        rating: 5,
        comment:
          'The period rollover feature saves enormous time. The applicability filter is very well designed.',
        date: 'Jun 2026',
      },
      {
        author: 'Patrice M.',
        role: 'Audit Partner',
        rating: 4,
        comment:
          'Comprehensive coverage of IFRS disclosures. The two-level review sign-off is excellent.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Full IFRS disclosure coverage',
      'Applicability filtering',
      'Evidence attachment',
      'Two-level reviewer sign-off',
      'Period-to-period rollover',
    ],
    legalBasis: 'IAS 1; IFRS 7; IFRS 13; IFRS 15; IFRS 16; and all applicable IFRS standards',
    lastUpdated: 'Jul 2026',
  },

  'tool-ipsas': {
    id: 'tool-ipsas',
    overview:
      'Public sector financial statement templates, PSATF alignment checklist, and accrual vs cash basis comparison for Rwandan public entities.',
    documentation: [
      'IPSAS-compliant financial statement templates for public entities.',
      'PSATF (Public Sector Accounting and Tax Forum) alignment checklist.',
      'Accrual vs cash basis comparison: transition guidance for entities moving to accrual.',
      'Rwanda-specific public sector accounting requirements.',
      'Templates: Statement of Financial Position, Statement of Financial Performance, Cash Flow Statement.',
      'Suitable for: government ministries, agencies, parastatals, and NGOs.',
    ],
    useCases: [
      {
        title: 'Public Entity Financial Statements',
        description: 'A government agency preparing IPSAS-compliant financial statements.',
      },
      {
        title: 'Accrual Transition',
        description: 'A public entity transitioning from cash to accrual basis accounting.',
      },
      {
        title: 'PSATF Preparation',
        description: 'A public sector accountant preparing for the PSATF forum.',
      },
    ],
    prerequisites: ['tool-financial-statements'],
    scenarios: [
      {
        title: 'Government Agency IPSAS Financial Statements',
        context:
          'A government agency needs to prepare IPSAS-compliant financial statements for the 2025/26 financial year.',
        steps: [
          'Select entity type: Government Agency',
          'Select accounting basis: Accrual (IPSAS)',
          'Enter financial data into IPSAS templates',
          'System generates Statement of Financial Position',
          'Statement of Financial Performance generated',
          'PSATF alignment checklist completed',
        ],
        outcome:
          'The agency produces IPSAS-compliant financial statements in the correct format for submission to the Auditor General.',
      },
    ],
    reviews: [
      {
        author: 'Euphrasie N.',
        role: 'Public Sector Accountant',
        rating: 5,
        comment:
          'The IPSAS templates are exactly what we needed. Saved significant time in financial statement preparation.',
        date: 'Jun 2026',
      },
      {
        author: 'Célestin M.',
        role: 'Government Finance Officer',
        rating: 4,
        comment: 'The accrual vs cash comparison is very useful for our transition planning.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'IPSAS financial statement templates',
      'PSATF alignment checklist',
      'Accrual vs cash comparison',
      'Rwanda public sector focus',
      'Auditor General format',
    ],
    legalBasis:
      'IPSAS (International Public Sector Accounting Standards); Rwanda Public Finance Management Law',
    lastUpdated: 'Jul 2026',
  },

  'tool-standards-library': {
    id: 'tool-standards-library',
    overview:
      'IFRS, IAS, IPSAS, and ISA quick reference with effective dates, superseded versions, source links, and a search function across all standards.',
    documentation: [
      'Covers: all current IFRS, IAS, IFRIC, SIC, IPSAS, ISA, ISRE, ISAE, ISRS standards.',
      'Each standard: title, effective date, superseded standards, key requirements summary.',
      'Source links: direct links to IASB, IAASB, and IPSASB official publications.',
      'Search: find standards by keyword, number, or topic.',
      'Effective date filter: view standards effective for a specific reporting date.',
      'Rwanda-specific notes: local adoption status and any modifications.',
    ],
    useCases: [
      {
        title: 'Standard Reference',
        description:
          'A practitioner quickly checking the requirements of a specific IFRS standard.',
      },
      {
        title: 'Effective Date Check',
        description: 'An auditor checking which standards are effective for a specific year-end.',
      },
      {
        title: 'Exam Reference',
        description:
          'A CPA student checking the key requirements of standards for exam preparation.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'IFRS 16 Lease Accounting Reference',
        context:
          'A practitioner needs to check the key requirements of IFRS 16 for a client with significant leases.',
        steps: [
          'Search: IFRS 16',
          'View: effective date, key requirements, recognition criteria',
          'Check: lessee accounting — right-of-use asset and lease liability',
          'View: exemptions — short-term leases, low-value assets',
          'Access: IASB source document link',
          'Check: Rwanda adoption status — fully adopted',
        ],
        outcome:
          'The practitioner has all key IFRS 16 requirements at their fingertips in 2 minutes, with a direct link to the official standard.',
      },
    ],
    reviews: [
      {
        author: 'Geneviève N.',
        role: 'Financial Reporting Manager',
        rating: 5,
        comment:
          "The best standards reference I've found. The effective date filter is particularly useful.",
        date: 'Jun 2026',
      },
      {
        author: 'Léopold M.',
        role: 'CPA Student',
        rating: 5,
        comment:
          'Essential for exam preparation. The key requirements summaries are very well written.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'All IFRS, IAS, IPSAS, ISA standards',
      'Effective date filter',
      'Source links',
      'Keyword search',
      'Rwanda adoption status',
    ],
    legalBasis: 'IASB; IAASB; IPSASB — all current standards as adopted in Rwanda',
    lastUpdated: 'Jul 2026',
  },

  'tool-professional-directory': {
    id: 'tool-professional-directory',
    overview:
      'Searchable directory of verified CPAs, FCPAs, and accounting firms registered with ICPAR Rwanda. Each listing shows last-verified date and membership status.',
    documentation: [
      'Covers: individual CPAs, FCPAs, and registered accounting firms.',
      'Each listing: name, membership number, membership grade, firm affiliation, last-verified date.',
      'Search by: name, membership number, firm, location, specialisation.',
      'Verification status: active, suspended, lapsed — clearly indicated.',
      'Last-verified date on every listing for transparency.',
      'Source: ICPAR Rwanda official membership register.',
    ],
    useCases: [
      {
        title: 'CPA Verification',
        description: 'A client verifying that their accountant is a registered ICPAR member.',
      },
      {
        title: 'Firm Search',
        description: 'A company searching for a registered accounting firm in Kigali.',
      },
      {
        title: 'Peer Networking',
        description: 'A CPA searching for colleagues with specific specialisations.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: "Verifying a CPA's Registration",
        context:
          'A company wants to verify that their new accountant is a registered ICPAR member.',
        steps: [
          "Search by name: enter accountant's full name",
          'View listing: membership number, grade, status',
          'Status: Active ✓',
          'Last verified: July 2026',
          'Membership grade: CPA',
          'Firm affiliation: confirmed',
        ],
        outcome:
          "The company verifies their accountant's ICPAR registration in 30 seconds, with confidence in the last-verified date.",
      },
    ],
    reviews: [
      {
        author: 'Joséphine N.',
        role: 'Company Director',
        rating: 5,
        comment:
          'Essential for verifying professional credentials. The last-verified date gives confidence in the data.',
        date: 'Jun 2026',
      },
      {
        author: 'Théodore M.',
        role: 'CPA',
        rating: 4,
        comment: 'Good directory. Would love to see more detail on firm specialisations.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'CPA and firm directory',
      'Membership status verification',
      'Last-verified date',
      'Multi-filter search',
      'ICPAR official register',
    ],
    legalBasis: 'ICPAR Rwanda Official Membership Register; Accountants Act No. 11/2008',
    lastUpdated: 'Jul 2026',
  },

  'tool-training-finder': {
    id: 'tool-training-finder',
    overview:
      'Search ICPAR-accredited training providers and exam centres by qualification, location, and delivery mode (in-person, online, blended).',
    documentation: [
      'Lists all ICPAR-accredited training providers for CPA and CAT qualifications.',
      'Exam centre locations: all ICPAR-approved examination venues in Rwanda.',
      'Filter by: qualification, location (province/district), delivery mode.',
      'Each listing: provider name, accreditation status, qualifications offered, contact details.',
      'Last-verified date on every listing.',
      'Source: ICPAR Rwanda official accredited provider register.',
    ],
    useCases: [
      {
        title: 'Training Provider Search',
        description: 'A student searching for an accredited training provider near their location.',
      },
      {
        title: 'Exam Centre Location',
        description: 'A student finding the nearest ICPAR exam centre for their sitting.',
      },
      {
        title: 'Online Provider Search',
        description: 'A student looking for online CPA training providers.',
      },
    ],
    prerequisites: ['tool-pathway-planner'],
    scenarios: [
      {
        title: 'Finding a Training Provider in Musanze',
        context:
          'A student in Musanze is looking for an accredited CPA training provider near them.',
        steps: [
          'Filter: CPA qualification, Northern Province, In-person',
          'View 2 accredited providers in Northern Province',
          'Check accreditation status: both active ✓',
          'View contact details and course schedules',
          'Check exam centre: nearest in Musanze or Kigali',
        ],
        outcome:
          'The student finds 2 accredited training providers in Northern Province and the nearest exam centre, enabling them to plan their studies locally.',
      },
    ],
    reviews: [
      {
        author: 'Vestine M.',
        role: 'CPA Student',
        rating: 4,
        comment:
          "Found a training provider near my home that I didn't know existed. Very useful tool.",
        date: 'Jun 2026',
      },
      {
        author: 'Pacifique N.',
        role: 'Foundation Student',
        rating: 4,
        comment:
          'The delivery mode filter is helpful. I needed an online provider due to work commitments.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Accredited provider directory',
      'Exam centre locations',
      'Multi-filter search',
      'Delivery mode filter',
      'Accreditation status',
    ],
    legalBasis: 'ICPAR Rwanda Accredited Provider Register; Examination Centre Register',
    lastUpdated: 'Jul 2026',
  },

  'tool-regulatory-explorer': {
    id: 'tool-regulatory-explorer',
    overview:
      'Search the exact regulatory source behind TaxIQ rules by authority, country, topic, effective date, and version. Shows superseded rules, change history, and which TaxIQ tools use each rule.',
    documentation: [
      'Search by: authority (RRA, ICPAR, IASB, etc.), country, topic, effective date.',
      'Each rule: primary source document, section reference, effective date, superseded date.',
      'Change history: shows all versions of a rule from original to current.',
      'TaxIQ tool mapping: shows which TaxIQ tools use each rule.',
      'Superseded rules: clearly marked with replacement rule reference.',
      'Source links: direct links to official regulatory documents.',
    ],
    useCases: [
      {
        title: 'Rule Source Verification',
        description: 'A practitioner verifying the exact legal basis for a tax calculation.',
      },
      {
        title: 'Change History Research',
        description: 'A practitioner researching how a specific rule has changed over time.',
      },
      {
        title: 'Tool Audit',
        description: 'A firm auditing which regulatory rules underpin a specific TaxIQ tool.',
      },
    ],
    prerequisites: ['tool-standards-library'],
    scenarios: [
      {
        title: 'Verifying the PAYE Band Source',
        context:
          'A practitioner wants to verify the exact legal basis for the 2026 Rwanda PAYE bands.',
        steps: [
          'Search: Rwanda, PAYE, 2026',
          'View: Ministerial Order No. 001/2026 — PAYE Bands',
          'Effective date: 1 January 2026',
          'Supersedes: Ministerial Order No. 003/2024',
          'Change history: 5 versions since 2018',
          'TaxIQ tools using this rule: Tax Calculator, Payroll Register',
        ],
        outcome:
          'The practitioner has the exact legal citation for the 2026 PAYE bands, with a link to the official Ministerial Order and the full change history.',
      },
    ],
    reviews: [
      {
        author: 'Alexis M.',
        role: 'Tax Advisor',
        rating: 5,
        comment:
          'The change history feature is invaluable for understanding how rules have evolved. Excellent tool.',
        date: 'Jun 2026',
      },
      {
        author: 'Béatrice N.',
        role: 'Compliance Manager',
        rating: 5,
        comment:
          'The TaxIQ tool mapping shows exactly which tools are affected by each rule change. Very useful.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'Regulatory source search',
      'Change history',
      'Superseded rule tracking',
      'TaxIQ tool mapping',
      'Official source links',
    ],
    legalBasis:
      'Multiple regulatory sources — each rule individually cited with primary source reference',
    lastUpdated: 'Jul 2026',
  },

  'tool-icpar-news': {
    id: 'tool-icpar-news',
    overview:
      'Curated press releases, policy changes, exam notices, and CPD events from ICPAR Rwanda. Filtered and categorised for quick scanning.',
    documentation: [
      'Sources: ICPAR Rwanda official website, press releases, and announcements.',
      'Categories: exam notices, policy changes, CPD events, membership updates, general news.',
      'Filter by: category, date range, relevance (student/practitioner/firm).',
      'Each item: headline, summary, date, source link, relevance tags.',
      "Weekly digest: summary of the week's key announcements.",
      'Push notifications for high-priority announcements (exam date changes, policy updates).',
    ],
    useCases: [
      {
        title: 'Exam Notice Monitoring',
        description: 'A student monitoring for exam date changes or important exam notices.',
      },
      {
        title: 'Policy Change Tracking',
        description: 'A practitioner tracking ICPAR policy changes affecting their practice.',
      },
      {
        title: 'CPD Event Discovery',
        description: 'A practitioner finding upcoming CPD events from ICPAR announcements.',
      },
    ],
    prerequisites: [],
    scenarios: [
      {
        title: 'Monitoring for December Sitting Notices',
        context: 'A student is monitoring for any changes to the December 2026 exam sitting.',
        steps: [
          'Filter: Exam Notices, Student',
          'Set notification: high-priority exam notices',
          'View recent notices: December sitting confirmed, no changes',
          'Check: exam registration deadline reminder',
          'Download: exam timetable for December sitting',
        ],
        outcome:
          'The student stays informed about the December sitting with automatic notifications for any changes, avoiding the risk of missing important exam notices.',
      },
    ],
    reviews: [
      {
        author: 'Clarisse M.',
        role: 'CPA Student',
        rating: 4,
        comment:
          "The push notifications for exam notices are very useful. I don't have to check the ICPAR website manually.",
        date: 'Jun 2026',
      },
      {
        author: 'Norbert N.',
        role: 'CPA Practitioner',
        rating: 4,
        comment:
          'Good curation of ICPAR announcements. The policy change category is particularly useful.',
        date: 'May 2026',
      },
    ],
    keyFeatures: [
      'ICPAR announcement curation',
      'Category filtering',
      'Push notifications',
      'Weekly digest',
      'Source link verification',
    ],
    legalBasis: 'ICPAR Rwanda Official Communications',
    lastUpdated: 'Jul 2026',
  },
};
