import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { apiError, NO_STORE } from '@/lib/auth/http';
import { toErrorResponse } from '@/lib/api/handler';
import { getOwnedDocument, renderDocumentPdf, documentFilename } from '@/lib/documents/generate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/documents/:id/download — authenticated pack delivery.
 *
 * THE URL IS NOT THE SECRET. There is no signed token, no expiring link, and no
 * unguessable path component, because none of those is what protects the file:
 * the session is. `getOwnedDocument()` puts `user_id` in the WHERE clause, so
 * document 42 is reachable only by the account that bought it. Guessing an id
 * gets a 404 whether or not that id exists.
 *
 * This is deliberately NOT a public/static URL. Serving purchased packs from
 * anywhere the filesystem or a CDN could expose them would make the id the only
 * protection, which is exactly the "guessable public URL" the Phase 7 rules
 * forbid.
 *
 * The bytes are rendered per request from stored inputs — nothing is read off
 * disk, so there is no artefact to leak, to back up, or to lose in a redeploy.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const documentId = Number(id);
    if (!Number.isInteger(documentId) || documentId <= 0) {
      return apiError(400, 'Invalid document id', NO_STORE);
    }

    const user = await requireSession();
    const doc = await getOwnedDocument(documentId, user.id);
    if (!doc) {
      // 404, not 403: do not confirm that someone else's document exists.
      return apiError(404, 'Document not found', NO_STORE);
    }

    const pdf = renderDocumentPdf(doc);

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Length': String(pdf.length),
        'Content-Disposition': `attachment; filename="${documentFilename(doc)}"`,
        // A paid document must never sit in a shared cache.
        'Cache-Control': 'no-store, private',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    // Superset of handleAuthError — also maps ClientError subclasses to their
    // intended status instead of letting them surface as a 500.
    return toErrorResponse(err);
  }
}
