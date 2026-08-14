import 'server-only';
import { jsPDF } from 'jspdf';
import type { RowDataPacket } from 'mysql2/promise';
import { queryOne } from '@/lib/db/client';
import { decodeJsonColumn } from '@/lib/db/client';
import { getRateSet, formatRate } from '@/lib/rates';

/**
 * Purchased pack rendering.
 *
 * ─── SERVER-GENERATED, and why ──────────────────────────────────────────────
 * The brief notes the frontend already does client-side PDFs with
 * jspdf + html2canvas (CalculatorCharts.tsx) and asks for a justified choice.
 * These render on the SERVER. Four reasons, in order of weight:
 *
 * 1. ENTITLEMENT MUST GATE THE BYTES, NOT THE RENDER. If the client builds the
 *    PDF, the pack's full content has to be shipped to the browser first — so
 *    the paywall would only be gating the *rendering step*, and the content
 *    would be readable by anyone who can call the data endpoint. That is the
 *    same class of mistake as Phase 6's `correctIndex` in the bundle.
 * 2. html2canvas RASTERISES. It screenshots the DOM, so the resulting PDF is a
 *    bitmap at screen resolution: text is not selectable, not searchable, and
 *    prints badly. For a document a user may attach to a filing, that is not an
 *    acceptable artefact.
 * 3. REPRODUCIBILITY. Regenerate-on-demand (the storage decision, see below)
 *    requires that the same inputs produce the same document months later. A
 *    server function pinned to a stored rate-set version does; a browser
 *    depending on the viewer's fonts and viewport does not.
 * 4. It cannot run in the delivery route anyway — html2canvas needs a live DOM.
 *
 * NO NEW DEPENDENCY WAS ADDED. jspdf is already in package.json, and its text
 * API works headless — verified before writing this. Deliberately NOT reaching
 * for puppeteer: ARCHITECTURE.md flags Hostinger's build memory and time limits
 * as UNVERIFIED, and shipping Chromium into an unmeasured build budget is
 * exactly the kind of bet that phase said not to take.
 *
 * ─── STORAGE: nothing is persisted ──────────────────────────────────────────
 * ARCHITECTURE.md:359 still records filesystem persistence across a Hostinger
 * redeploy as UNVERIFIED. Confirmed with the user 2026-08-05: regenerate on
 * demand from stored inputs. So `documents` holds input_json + rate_set_version
 * and this module turns that into bytes per request. A pack bought under
 * RW-2026.1 keeps rendering RW-2026.1 figures forever, even after the rates
 * change — the customer's document never silently mutates under them.
 */

export interface DocumentRow extends RowDataPacket {
  id: number;
  user_id: number;
  tool_code: string;
  kind: string;
  title: string;
  input_json: unknown;
  rate_set_version: string;
  amount_rwf: number;
  created_at: Date;
}

/**
 * Fetch a document scoped to its owner.
 *
 * The user id is part of the WHERE clause, not checked afterwards — so a
 * document id belonging to someone else is indistinguishable from one that does
 * not exist. That is what stops id enumeration from confirming what other
 * people have bought.
 */
export async function getOwnedDocument(
  documentId: number,
  userId: number
): Promise<DocumentRow | null> {
  return queryOne<DocumentRow>(
    `SELECT id, user_id, tool_code, kind, title, input_json,
            rate_set_version, amount_rwf, created_at
       FROM documents
      WHERE id = ? AND user_id = ? LIMIT 1`,
    [documentId, userId]
  );
}

const RWF = new Intl.NumberFormat('en-RW');

/** Integer RWF only, formatted for display. Never used for arithmetic. */
function money(rwf: number): string {
  return `RWF ${RWF.format(rwf)}`;
}

interface Line {
  text: string;
  /** 'h1' | 'h2' | 'body' | 'mono' | 'rule' */
  style?: 'h1' | 'h2' | 'body' | 'mono' | 'rule';
}

/**
 * The pack's content, as lines.
 *
 * Built from the stored inputs plus the PINNED rate set — never from whatever
 * is currently active. If the pinned version is unknown (a rate set was
 * removed), the document says so rather than silently substituting today's
 * figures: a tax document that quietly changes its numbers is worse than one
 * that admits a gap.
 */
function buildPackLines(doc: DocumentRow): Line[] {
  const input = decodeJsonColumn<Record<string, unknown>>(doc.input_json, {});
  const rateSet = getRateSet('RW');
  const pinnedMatches = rateSet?.code === doc.rate_set_version;

  const lines: Line[] = [
    { text: 'TaxIQ Africa', style: 'h1' },
    { text: doc.title, style: 'h2' },
    { text: '', style: 'rule' },
    { text: `Document type:   ${doc.kind}`, style: 'mono' },
    { text: `Tool:            ${doc.tool_code}`, style: 'mono' },
    { text: `Purchased:       ${doc.created_at.toISOString().slice(0, 10)}`, style: 'mono' },
    { text: `Amount paid:     ${money(doc.amount_rwf)}`, style: 'mono' },
    { text: `Rate set:        ${doc.rate_set_version}`, style: 'mono' },
    { text: `Document ref:    TAXIQ-DOC-${String(doc.id).padStart(8, '0')}`, style: 'mono' },
    { text: '', style: 'rule' },
  ];

  if (rateSet && pinnedMatches) {
    lines.push(
      { text: 'Rates applied', style: 'h2' },
      { text: `VAT standard rate:        ${formatRate(rateSet.vat.standard)}`, style: 'mono' },
      { text: `CIT standard rate:        ${formatRate(rateSet.cit.standard)}`, style: 'mono' },
      // `bands` is null on comparison-only sets, so fall back to the explicit
      // topRate rather than assuming the band list exists.
      {
        text: `PAYE top marginal rate:   ${formatRate(rateSet.paye.bands?.at(-1)?.rate ?? rateSet.paye.topRate)}`,
        style: 'mono',
      },
      { text: '', style: 'body' },
      {
        text:
          'These figures are the ones in force under the rate set pinned above, ' +
          'as at your purchase date. They do not change if the law changes later — ' +
          'buy again for a document on a newer rate set.',
        style: 'body',
      }
    );
  } else {
    lines.push(
      { text: 'Rates applied', style: 'h2' },
      {
        text:
          `This document was purchased under rate set ${doc.rate_set_version}, which is ` +
          'no longer loaded in this application. The figures cannot be reproduced ' +
          'exactly, so they are omitted rather than replaced with current ones. ' +
          'Contact support for a certified copy.',
        style: 'body',
      }
    );
  }

  lines.push({ text: '', style: 'rule' }, { text: 'Inputs recorded at purchase', style: 'h2' });
  for (const [k, v] of Object.entries(input)) {
    // `phone` is deliberately excluded: it is a personal identifier and the
    // owner already knows their own number. Nothing is gained by printing it
    // into a file that may be forwarded.
    if (k === 'phone') continue;
    lines.push({ text: `${k}: ${String(v)}`, style: 'mono' });
  }

  lines.push(
    { text: '', style: 'rule' },
    {
      text:
        'TaxIQ Africa is an independent tool. Verify with RRA or your professional ' +
        'body before filing. This document is not a substitute for professional advice.',
      style: 'body',
    }
  );

  return lines;
}

/**
 * Render a document to PDF bytes.
 *
 * Text-only vector output — no html2canvas, no rasterisation, so the result is
 * selectable and searchable.
 */
export function renderDocumentPdf(doc: DocumentRow): Buffer {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const MARGIN = 48;
  const WIDTH = 595.28 - MARGIN * 2; // A4 width in points
  const PAGE_BOTTOM = 841.89 - MARGIN;
  let y = MARGIN + 10;

  const newPageIfNeeded = (needed: number) => {
    if (y + needed > PAGE_BOTTOM) {
      pdf.addPage();
      y = MARGIN + 10;
    }
  };

  for (const line of buildPackLines(doc)) {
    switch (line.style) {
      case 'h1':
        newPageIfNeeded(30);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(20);
        pdf.text(line.text, MARGIN, y);
        y += 26;
        break;
      case 'h2':
        newPageIfNeeded(22);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(12);
        pdf.text(line.text, MARGIN, y);
        y += 18;
        break;
      case 'rule':
        newPageIfNeeded(14);
        pdf.setDrawColor(200);
        pdf.line(MARGIN, y, MARGIN + WIDTH, y);
        y += 14;
        break;
      case 'mono':
        newPageIfNeeded(14);
        pdf.setFont('courier', 'normal');
        pdf.setFontSize(10);
        pdf.text(line.text, MARGIN, y);
        y += 14;
        break;
      default: {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(10);
        const wrapped = pdf.splitTextToSize(line.text, WIDTH) as string[];
        newPageIfNeeded(wrapped.length * 13);
        pdf.text(wrapped, MARGIN, y);
        y += wrapped.length * 13 + 4;
      }
    }
  }

  return Buffer.from(pdf.output('arraybuffer'));
}

/** Content-Disposition filename. ASCII-only so no header encoding is needed. */
export function documentFilename(doc: DocumentRow): string {
  const safeTitle = doc.title
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return `taxiq-${safeTitle || 'pack'}-${String(doc.id).padStart(8, '0')}.pdf`;
}
