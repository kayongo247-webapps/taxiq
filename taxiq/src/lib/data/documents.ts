import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query } from '@/lib/db/client';
import { expireStalePayments } from '@/lib/payments/payments';

/**
 * The "My Documents" listing.
 *
 * Includes purchased packs AND payments that did not complete, because a user
 * who was charged — or thinks they were — needs to see that attempt and its
 * outcome. Showing only successes would leave someone whose payment failed with
 * no evidence it ever happened, which is precisely when they need it most.
 */

export interface MyDocument {
  documentId: number | null;
  paymentId: number | null;
  toolCode: string;
  title: string;
  kind: string;
  amountRwf: number;
  rateSetVersion: string | null;
  status: 'ready' | 'pending' | 'failed' | 'expired';
  createdAt: string;
  /** Only set when status === 'ready'. */
  downloadUrl: string | null;
  failureReason: string | null;
}

interface DocRow extends RowDataPacket {
  document_id: number | null;
  payment_id: number | null;
  tool_code: string;
  title: string | null;
  kind: string | null;
  amount_rwf: number;
  rate_set_version: string | null;
  payment_status: string | null;
  failure_reason: string | null;
  created_at: Date;
}

export async function listMyDocuments(userId: number): Promise<MyDocument[]> {
  // Opportunistic expiry. There is no cron on Hostinger, so stale pending rows
  // are aged here and on the status poll rather than on a schedule. It only
  // moves pending → expired, so calling it on a read is safe.
  await expireStalePayments();

  // LEFT JOIN from payments, not from documents: a failed or expired payment has
  // no document row but must still appear. Successful packs always have both.
  const rows = await query<DocRow>(
    `SELECT d.id                AS document_id,
            p.id                AS payment_id,
            COALESCE(d.tool_code, p.tool_code) AS tool_code,
            COALESCE(d.title, t.name)          AS title,
            COALESCE(d.kind, t.category)       AS kind,
            COALESCE(d.amount_rwf, p.amount_rwf) AS amount_rwf,
            d.rate_set_version,
            p.status            AS payment_status,
            p.failure_reason,
            COALESCE(d.created_at, p.created_at) AS created_at
       FROM payments p
       LEFT JOIN documents d ON d.payment_id = p.id
       LEFT JOIN tools t     ON t.code = p.tool_code
      WHERE p.user_id = ? AND p.kind = 'pack'

      UNION

      -- Documents with no payment (an admin or manual grant) still belong here.
      SELECT d.id, NULL, d.tool_code, d.title, d.kind, d.amount_rwf,
             d.rate_set_version, 'success', NULL, d.created_at
        FROM documents d
       WHERE d.user_id = ? AND d.payment_id IS NULL

      ORDER BY created_at DESC`,
    [userId, userId]
  );

  return rows.map((r) => {
    const status: MyDocument['status'] =
      r.document_id !== null
        ? 'ready'
        : r.payment_status === 'pending'
          ? 'pending'
          : r.payment_status === 'expired'
            ? 'expired'
            : 'failed';

    return {
      documentId: r.document_id,
      paymentId: r.payment_id,
      toolCode: r.tool_code,
      title: r.title ?? r.tool_code,
      kind: r.kind ?? 'pack',
      amountRwf: r.amount_rwf,
      rateSetVersion: r.rate_set_version,
      status,
      createdAt: r.created_at.toISOString(),
      // Only ever a relative, authenticated route — never a signed public URL.
      downloadUrl: r.document_id !== null ? `/api/documents/${r.document_id}/download` : null,
      failureReason: r.failure_reason,
    };
  });
}
