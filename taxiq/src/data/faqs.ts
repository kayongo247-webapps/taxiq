export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

/**
 * Single source for both the interactive FaqsSection ('use client', for the
 * accordion) and the FAQPage JSON-LD emitted server-side on the homepage —
 * one array, two renderings, never two copies to drift apart.
 */
export const FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Getting Started',
    question: 'Which CPA exam bodies does TaxIQ cover?',
    answer:
      "TaxIQ covers all four major East African CPA bodies: ICPAR (Rwanda), ICPAK (Kenya), ICPAU (Uganda), and NBAA (Tanzania). Our question banks, study materials, and tax calculators are mapped to each body's specific syllabus, paper structure, and pass-mark requirements.",
  },
  {
    id: 'faq-2',
    category: 'Exam Prep',
    question: 'How many practice questions are available per paper?',
    answer:
      'Our library contains over 785 exam-style questions across Foundation, Intermediate, and Advanced levels. Questions are tagged by topic, difficulty, and exam body so you can drill specific weak areas or simulate a full paper under timed conditions.',
  },
  {
    id: 'faq-3',
    category: 'Tax Tools',
    question: 'Are the tax calculators updated for the current tax year?',
    answer:
      'Yes. All calculators — PAYE, VAT, Corporate Income Tax, Withholding Tax, and Penalty Calculator — are updated each financial year to reflect the latest rates, thresholds, and legislative changes across Rwanda, Kenya, Uganda, and Tanzania. We publish update notes whenever a rate changes.',
  },
  {
    id: 'faq-4',
    category: 'Pricing',
    question: 'What is included in the free plan vs. Premium?',
    answer:
      'The free plan gives you access to core tax calculators, a limited question bank, and basic progress tracking. Premium adds the full 785+ question bank, downloadable study packs, mock exam simulations, the revision planner, CPD tracking, and priority content updates. Firm plans add multi-user management and team analytics.',
  },
  {
    id: 'faq-5',
    category: 'CPD',
    question: 'Can I use TaxIQ to track my CPD hours?',
    answer:
      "Yes. The CPD tracker in your dashboard lets you log structured and unstructured learning hours, set annual targets aligned to your exam body's requirements (e.g. 40 hours for ICPAR/ICPAK), and export a CPD log for submission to your professional body.",
  },
  {
    id: 'faq-6',
    category: 'Exam Prep',
    question: 'How does the adaptive practice mode work?',
    answer:
      'After each quiz session, TaxIQ analyses your accuracy by topic and automatically surfaces more questions in areas where your score falls below your target threshold. Over time, the system builds a personalised weak-area drill list so your revision time is always focused on the highest-impact topics.',
  },
  {
    id: 'faq-7',
    category: 'Tax Tools',
    question: 'Can I compare tax rates across multiple East African countries?',
    answer:
      'Yes. The Country Compare tool (available on Premium) lets you run side-by-side calculations across Rwanda, Kenya, Uganda, and Tanzania — useful for practitioners advising clients with cross-border operations or for candidates studying comparative tax questions.',
  },
  {
    id: 'faq-8',
    category: 'Getting Started',
    question: 'Is TaxIQ suitable for both students and working professionals?',
    answer:
      'Absolutely. Students use TaxIQ primarily for exam preparation — question banks, mock exams, and study materials. Working professionals and tax practitioners use the calculator suite, CPD tracker, and regulatory update feed to stay current and efficient in their day-to-day work.',
  },
];
