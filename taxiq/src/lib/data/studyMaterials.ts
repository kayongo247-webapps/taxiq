import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne, decodeJsonColumn } from '@/lib/db/client';
import { getComparisonSets, formatRate } from '@/lib/rates';
import type { CountryCode } from '@/lib/rates';

/**
 * Study material generation — server-side text, generated on request from
 * paper_areas.topics/exam_tip (Phase 6 migration 020/021) and REAL rate data
 * (Phase 3's lib/rates), not the 216 pre-rendered blobs the old
 * studyMaterialsData.ts built at import time from a frozen countryTax object.
 *
 * Generating on request means the formula sheet always reflects whatever is
 * CURRENTLY in tax_rate_sets — if RW-2026.1 changes, every future download is
 * correct with zero content-file changes. The templates below are adapted
 * from the mock's revisionGuide/formulaSheet/practiceQuestions functions;
 * their prose is mine, not copied verbatim, and the numbers are wired to real
 * sources — Rwanda's are Phase 3-verified, Kenya/Uganda/Tanzania's carry the
 * same "unverified comparison figure" caveat CountryCompareTable already
 * shows, not silently upgraded to look equally certain.
 */

export type MaterialCountry = 'Rwanda' | 'Kenya' | 'Uganda' | 'Tanzania';

const COUNTRY_TO_RATE_CODE: Record<MaterialCountry, CountryCode> = {
  Rwanda: 'RW',
  Kenya: 'KE',
  Uganda: 'UG',
  Tanzania: 'TZ',
};
const COUNTRY_AUTHORITY: Record<MaterialCountry, string> = {
  Rwanda: 'RRA',
  Kenya: 'KRA',
  Uganda: 'URA',
  Tanzania: 'TRA',
};
const COUNTRY_SYLLABUS: Record<MaterialCountry, string> = {
  Rwanda: 'ICPAR',
  Kenya: 'KASNEB',
  Uganda: 'ICPAU',
  Tanzania: 'NBAA',
};

export interface PaperMaterialsInfo {
  code: string;
  paperCode: string | null;
  name: string;
  topics: string[];
  examTip: string | null;
}
interface PaperRow extends RowDataPacket {
  code: string;
  paper_code: string | null;
  name: string;
  topics: unknown; // JSON column — mysql2 returns it pre-parsed. See decodeJsonColumn().
  exam_tip: string | null;
}

export async function getPaperForMaterials(paperCode: string): Promise<PaperMaterialsInfo | null> {
  const row = await queryOne<PaperRow>(
    `SELECT code, paper_code, name, topics, exam_tip FROM paper_areas WHERE paper_code = ? LIMIT 1`,
    [paperCode]
  );
  if (!row) return null;
  return {
    code: row.code,
    paperCode: row.paper_code,
    name: row.name,
    topics: decodeJsonColumn<string[]>(row.topics, []),
    examTip: row.exam_tip,
  };
}

interface MaterialTypeRow extends RowDataPacket {
  material_type: string;
  label: string;
  description_template: string;
  icon_emoji: string | null;
}
export async function getMaterialTypeCatalog() {
  return query<MaterialTypeRow>(
    `SELECT material_type, label, description_template, icon_emoji FROM study_materials WHERE is_active = TRUE ORDER BY sort_order`
  );
}

function revisionGuide(paper: PaperMaterialsInfo, country: MaterialCountry): string {
  const body = paper.topics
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
Paper: ${paper.paperCode} — ${paper.name}
Country: ${country}
Generated: ${new Date().toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })}
${'═'.repeat(60)}

HOW TO USE THIS GUIDE
─────────────────────
This revision guide covers all examinable topics for ${paper.paperCode} as
per the ${COUNTRY_SYLLABUS[country]} syllabus. Work through each topic
systematically. Tick off topics as you master them. Revisit weak areas
48 hours before the exam.

${paper.examTip ? `EXAM TIP\n─────────\n${paper.examTip}\n` : ''}
TOPIC BREAKDOWN
${'═'.repeat(60)}
${body}
FINAL REVISION CHECKLIST
${'═'.repeat(60)}
□ Reviewed all ${paper.topics.length} topic areas
□ Attempted at least 2 past exam questions per topic
□ Reviewed examiner reports for common errors
□ Prepared summary notes (max 1 page per topic)
□ Completed at least one full mock exam under timed conditions

─────────────────────────────────────────────────────────────
TaxIQ Africa | taxiq.africa | Study Smart. Pass First Time.
─────────────────────────────────────────────────────────────`;
}

/**
 * Pulled from lib/rates (Phase 3), NOT a hardcoded snapshot. Rwanda's figures
 * carry rateStamp's verified provenance; the other three are explicitly
 * labelled unverified, matching CountryCompareTable's existing convention —
 * this file does not upgrade their certainty just because it is now printed
 * on a "formula sheet" instead of a comparison table.
 */
function formulaSheet(paper: PaperMaterialsInfo, country: MaterialCountry): string {
  const rateCode = COUNTRY_TO_RATE_CODE[country];
  const set = getComparisonSets().find((s) => s.country === rateCode);
  const authority = COUNTRY_AUTHORITY[country];

  const rateLines = set
    ? [
        `VAT standard rate:        ${formatRate(set.vat.standard)}`,
        `CIT standard rate:        ${formatRate(set.cit.standard)}`,
        `PAYE top marginal rate:   ${formatRate(set.paye.topRate)}`,
        set.paye.bandsSummary ? `PAYE bands:                ${set.paye.bandsSummary}` : null,
      ]
        .filter(Boolean)
        .join('\n')
    : 'Rate data unavailable for this jurisdiction.';

  const provenance = set?.verified
    ? `Verified against ${authority} published rates (${set.code}).`
    : `UNVERIFIED comparison figures carried over for orientation only — confirm with ${authority} before relying on these for an exam answer or a real filing.`;

  return `TAXIQ AFRICA — FORMULA SHEET & QUICK REFERENCE
${'═'.repeat(60)}
Paper: ${paper.paperCode} — ${paper.name}
Country: ${country} (${authority})
${'═'.repeat(60)}

HEADLINE RATES
─────────────────
${rateLines}

${provenance}

KEY TOPICS FOR THIS PAPER
─────────────────
${paper.topics.map((t) => `• ${t}`).join('\n')}

─────────────────────────────────────────────────────────────
TaxIQ Africa | taxiq.africa | Rates as of generation date — always confirm before filing.
─────────────────────────────────────────────────────────────`;
}

function practiceQuestions(paper: PaperMaterialsInfo, country: MaterialCountry): string {
  const items = paper.topics
    .map(
      (t, i) => `
Q${i + 1}. Explain the treatment of ${t} under the ${COUNTRY_SYLLABUS[country]} syllabus
    for ${paper.paperCode}. Illustrate with a worked example.

    Marking guidance: award marks for (a) correct definition/framework,
    (b) correct application to the example, (c) clear presentation.
`
    )
    .join('\n');

  return `TAXIQ AFRICA — PRACTICE QUESTIONS
${'═'.repeat(60)}
Paper: ${paper.paperCode} — ${paper.name}
Country: ${country}
${'═'.repeat(60)}

${paper.topics.length} exam-style questions, one per key topic. Attempt under
timed conditions (allow ~15 minutes per question), then mark against the
guidance provided.
${'═'.repeat(60)}
${items}
─────────────────────────────────────────────────────────────
TaxIQ Africa | taxiq.africa | Practice deliberately, not just often.
─────────────────────────────────────────────────────────────`;
}

export interface GeneratedMaterial {
  type: 'revision-guide' | 'formula-sheet' | 'practice-questions';
  label: string;
  description: string;
  content: string;
}

/** Generate all 3 material types for a paper+country. No DB write, no file — pure text, computed per request. */
export async function generateMaterials(
  paperCode: string,
  country: MaterialCountry
): Promise<{ paper: PaperMaterialsInfo; materials: GeneratedMaterial[] } | null> {
  const paper = await getPaperForMaterials(paperCode);
  if (!paper) return null;

  const catalog = await getMaterialTypeCatalog();
  const generators: Record<string, (p: PaperMaterialsInfo, c: MaterialCountry) => string> = {
    'revision-guide': revisionGuide,
    'formula-sheet': formulaSheet,
    'practice-questions': practiceQuestions,
  };

  const materials: GeneratedMaterial[] = catalog
    .filter((m) => generators[m.material_type])
    .map((m) => ({
      type: m.material_type as GeneratedMaterial['type'],
      label: m.label,
      description: m.description_template
        .replace('{code}', paper.paperCode ?? paper.code)
        .replace('{country}', country),
      content: generators[m.material_type](paper, country),
    }));

  return { paper, materials };
}
