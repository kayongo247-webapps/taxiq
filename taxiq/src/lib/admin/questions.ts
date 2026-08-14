import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne, withTransaction, type TxClient } from '@/lib/db/client';
import { ClientError } from '@/lib/api/handler';
import { writeAudit } from '@/lib/audit';

/**
 * Super Admin question review workflow.
 *
 * Rule (d): the brief explicitly says the mock does not cover what the content
 * pipeline actually needs — a review queue, a diff view, and bulk import at
 * 120+ items. Nothing here is a UI-shape port; it is built against
 * `question_bank`/`question_options`/`question_reviews`/`question_bank_revisions`
 * (migration 020 + 024) for what a daily content-review job actually requires:
 * pagination and filtering at volume, a real before/after diff, and a bulk
 * import that fails loudly rather than silently dropping malformed rows.
 *
 * STATE MACHINE: draft → reviewed → published, plus retired (terminal, either
 * from a rejected review or from manual retirement). Editing a question that is
 * `reviewed` or `published` demotes it back to `draft` — content cannot drift
 * out from under an approval; any change re-enters review.
 */

export class AdminQuestionError extends ClientError {}

export type QuestionStatus = 'draft' | 'reviewed' | 'published' | 'retired';
export type ReviewDecision = 'approved' | 'rejected' | 'needs_changes';

// ─── Review queue ───────────────────────────────────────────────────────────

export interface QueueItem {
  id: number;
  paperAreaId: number;
  paperCode: string | null;
  questionText: string;
  topic: string | null;
  difficulty: string;
  status: QuestionStatus;
  version: number;
  updatedAt: string;
  lastReviewDecision: ReviewDecision | null;
  lastReviewNotes: string | null;
}

interface QueueRow extends RowDataPacket {
  id: number;
  paper_area_id: number;
  paper_code: string | null;
  question_text: string;
  topic: string | null;
  difficulty: string;
  status: string;
  version: number;
  updated_at: Date;
  last_decision: string | null;
  last_notes: string | null;
}

const PAGE_SIZE_MAX = 100;

export async function listReviewQueue(args: {
  status?: QuestionStatus;
  paperAreaId?: number;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: QueueItem[]; total: number; page: number; pageSize: number }> {
  const page = Math.max(1, Math.trunc(args.page ?? 1));
  const pageSize = Math.min(PAGE_SIZE_MAX, Math.max(1, Math.trunc(args.pageSize ?? 25)));
  const offset = (page - 1) * pageSize;

  const where: string[] = [];
  const params: (string | number)[] = [];
  if (args.status) {
    where.push('qb.status = ?');
    params.push(args.status);
  }
  if (args.paperAreaId) {
    where.push('qb.paper_area_id = ?');
    params.push(args.paperAreaId);
  }
  if (args.search && args.search.trim()) {
    where.push('MATCH(qb.question_text, qb.explanation_text) AGAINST (? IN NATURAL LANGUAGE MODE)');
    params.push(args.search.trim());
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  // Total first (cheap — same WHERE, no join), then the page. Two round trips
  // beats SQL_CALC_FOUND_ROWS, which MySQL 8 deprecated and which disables
  // certain optimizations on the main query anyway.
  const countRow = await queryOne<RowDataPacket & { n: number }>(
    `SELECT COUNT(*) AS n FROM question_bank qb ${whereSql}`,
    params
  );

  const rows = await query<QueueRow>(
    `SELECT qb.id, qb.paper_area_id, pa.paper_code, qb.question_text, qb.topic,
            qb.difficulty, qb.status, qb.version, qb.updated_at,
            lr.decision AS last_decision, lr.notes AS last_notes
       FROM question_bank qb
       JOIN paper_areas pa ON pa.id = qb.paper_area_id
       LEFT JOIN (
              SELECT qr1.question_id, qr1.decision, qr1.notes
                FROM question_reviews qr1
                JOIN (SELECT question_id, MAX(id) AS max_id FROM question_reviews GROUP BY question_id) latest
                  ON latest.question_id = qr1.question_id AND latest.max_id = qr1.id
            ) lr ON lr.question_id = qb.id
       ${whereSql}
      ORDER BY FIELD(qb.status,'draft','reviewed','published','retired'), qb.updated_at DESC
      LIMIT ${pageSize} OFFSET ${offset}`,
    // LIMIT/OFFSET interpolated (not bound): mysql2's binary protocol rejects a
    // bound LIMIT on this server (documented precedent in lib/data/questions.ts)
    // — both values are clamped integers above, never client strings.
    params
  );

  return {
    items: rows.map((r) => ({
      id: r.id,
      paperAreaId: r.paper_area_id,
      paperCode: r.paper_code,
      questionText: r.question_text,
      topic: r.topic,
      difficulty: r.difficulty,
      status: r.status as QuestionStatus,
      version: r.version,
      updatedAt: r.updated_at.toISOString(),
      lastReviewDecision: r.last_decision as ReviewDecision | null,
      lastReviewNotes: r.last_notes,
    })),
    total: countRow?.n ?? 0,
    page,
    pageSize,
  };
}

// ─── One question, with options and history ────────────────────────────────

export interface OptionDetail {
  id: number;
  label: string;
  text: string;
  isCorrect: boolean;
}
export interface QuestionDetail {
  id: number;
  paperAreaId: number;
  questionText: string;
  explanationText: string | null;
  topic: string | null;
  difficulty: string;
  status: QuestionStatus;
  version: number;
  options: OptionDetail[];
  revisions: { version: number; editedBy: string | null; editedAt: string }[];
}

export async function getQuestionDetail(questionId: number): Promise<QuestionDetail> {
  const q = await queryOne<
    RowDataPacket & {
      id: number;
      paper_area_id: number;
      question_text: string;
      explanation_text: string | null;
      topic: string | null;
      difficulty: string;
      status: string;
      version: number;
    }
  >(
    `SELECT id, paper_area_id, question_text, explanation_text, topic, difficulty, status, version
       FROM question_bank WHERE id = ? LIMIT 1`,
    [questionId]
  );
  if (!q) throw new AdminQuestionError('Question not found.', 404);

  const [options, revisions] = await Promise.all([
    query<
      RowDataPacket & { id: number; option_label: string; option_text: string; is_correct: number }
    >(
      `SELECT id, option_label, option_text, is_correct FROM question_options
        WHERE question_id = ? ORDER BY display_order`,
      [questionId]
    ),
    query<RowDataPacket & { version: number; edited_by_name: string | null; edited_at: Date }>(
      `SELECT r.version, u.full_name AS edited_by_name, r.edited_at
         FROM question_bank_revisions r
         LEFT JOIN app_users u ON u.id = r.edited_by
        WHERE r.question_id = ? ORDER BY r.version DESC`,
      [questionId]
    ),
  ]);

  return {
    id: q.id,
    paperAreaId: q.paper_area_id,
    questionText: q.question_text,
    explanationText: q.explanation_text,
    topic: q.topic,
    difficulty: q.difficulty,
    status: q.status as QuestionStatus,
    version: q.version,
    options: options.map((o) => ({
      id: o.id,
      label: o.option_label,
      text: o.option_text,
      isCorrect: o.is_correct === 1,
    })),
    revisions: revisions.map((r) => ({
      version: r.version,
      editedBy: r.edited_by_name,
      editedAt: r.edited_at.toISOString(),
    })),
  };
}

// ─── Diff view ──────────────────────────────────────────────────────────────

interface RevisionSnapshot {
  version: number;
  questionText: string;
  explanationText: string | null;
  topic: string | null;
  difficulty: string;
  status: string;
  options: { label: string; text: string; isCorrect: boolean }[];
  editedAt: string;
}

/**
 * The two sides of a diff: a past revision snapshot, and either another past
 * snapshot or the LIVE current row (when `toVersion` is omitted — "what changed
 * between this revision and what's live now" is the common case).
 */
export async function getRevisionDiff(
  questionId: number,
  fromVersion: number,
  toVersion?: number
): Promise<{ before: RevisionSnapshot; after: RevisionSnapshot }> {
  const before = await loadSnapshot(questionId, fromVersion);
  if (!before) throw new AdminQuestionError('Revision not found.', 404);

  const after = toVersion
    ? await loadSnapshot(questionId, toVersion)
    : await loadLiveSnapshot(questionId);
  if (!after) throw new AdminQuestionError('Revision not found.', 404);

  return { before, after };
}

async function loadSnapshot(questionId: number, version: number): Promise<RevisionSnapshot | null> {
  const row = await queryOne<
    RowDataPacket & {
      version: number;
      question_text: string;
      explanation_text: string | null;
      topic: string | null;
      difficulty: string;
      status: string;
      options_snapshot: unknown;
      edited_at: Date;
    }
  >(
    `SELECT version, question_text, explanation_text, topic, difficulty, status, options_snapshot, edited_at
       FROM question_bank_revisions WHERE question_id = ? AND version = ? LIMIT 1`,
    [questionId, version]
  );
  if (!row) return null;
  const options = (
    typeof row.options_snapshot === 'string'
      ? JSON.parse(row.options_snapshot)
      : row.options_snapshot
  ) as RevisionSnapshot['options'];
  return {
    version: row.version,
    questionText: row.question_text,
    explanationText: row.explanation_text,
    topic: row.topic,
    difficulty: row.difficulty,
    status: row.status,
    options,
    editedAt: row.edited_at.toISOString(),
  };
}

async function loadLiveSnapshot(questionId: number): Promise<RevisionSnapshot | null> {
  const q = await queryOne<
    RowDataPacket & {
      version: number;
      question_text: string;
      explanation_text: string | null;
      topic: string | null;
      difficulty: string;
      status: string;
      updated_at: Date;
    }
  >(
    `SELECT version, question_text, explanation_text, topic, difficulty, status, updated_at
       FROM question_bank WHERE id = ? LIMIT 1`,
    [questionId]
  );
  if (!q) return null;
  const options = await query<
    RowDataPacket & { option_label: string; option_text: string; is_correct: number }
  >(
    `SELECT option_label, option_text, is_correct FROM question_options
      WHERE question_id = ? ORDER BY display_order`,
    [questionId]
  );
  return {
    version: q.version,
    questionText: q.question_text,
    explanationText: q.explanation_text,
    topic: q.topic,
    difficulty: q.difficulty,
    status: q.status,
    options: options.map((o) => ({
      label: o.option_label,
      text: o.option_text,
      isCorrect: o.is_correct === 1,
    })),
    editedAt: q.updated_at.toISOString(),
  };
}

/** Snapshot the CURRENT row into question_bank_revisions, as a before-image. Call before any UPDATE. */
async function snapshotCurrent(tx: TxClient, questionId: number, editedBy: number): Promise<void> {
  const q = await tx.queryOne<
    RowDataPacket & {
      version: number;
      question_text: string;
      explanation_text: string | null;
      topic: string | null;
      difficulty: string;
      status: string;
    }
  >(
    `SELECT version, question_text, explanation_text, topic, difficulty, status
       FROM question_bank WHERE id = ? LIMIT 1 FOR UPDATE`,
    [questionId]
  );
  if (!q) throw new AdminQuestionError('Question not found.', 404);

  const options = await tx.query<
    RowDataPacket & { option_label: string; option_text: string; is_correct: number }
  >(
    `SELECT option_label, option_text, is_correct FROM question_options
      WHERE question_id = ? ORDER BY display_order`,
    [questionId]
  );

  await tx.execute(
    `INSERT INTO question_bank_revisions
       (question_id, version, question_text, explanation_text, topic, difficulty, status, options_snapshot, edited_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      questionId,
      q.version,
      q.question_text,
      q.explanation_text,
      q.topic,
      q.difficulty,
      q.status,
      JSON.stringify(
        options.map((o) => ({
          label: o.option_label,
          text: o.option_text,
          isCorrect: o.is_correct === 1,
        }))
      ),
      editedBy,
    ]
  );
}

// ─── Review decisions ───────────────────────────────────────────────────────

/**
 * Record a review decision and move the state machine.
 *   approved      → status = 'reviewed' (one step from published)
 *   needs_changes → stays 'draft' (visible to whoever edits it next via notes)
 *   rejected      → status = 'retired' (terminal — a wrong content report,
 *                   not a formatting nit; retire it and start a clean draft)
 */
export async function reviewQuestion(
  reviewerId: number,
  questionId: number,
  decision: ReviewDecision,
  notes: string | null
): Promise<void> {
  await withTransaction(async (tx) => {
    await snapshotCurrent(tx, questionId, reviewerId);

    const q = await tx.queryOne<RowDataPacket & { status: string }>(
      `SELECT status FROM question_bank WHERE id = ? LIMIT 1`,
      [questionId]
    );
    if (!q) throw new AdminQuestionError('Question not found.', 404);
    if (q.status === 'published') {
      throw new AdminQuestionError(
        'This question is already published. Edit it to send it back through review.'
      );
    }

    const nextStatus: QuestionStatus =
      decision === 'approved' ? 'reviewed' : decision === 'rejected' ? 'retired' : 'draft';

    await tx.execute(
      `UPDATE question_bank SET status = ?, reviewed_at = NOW(), version = version + 1 WHERE id = ?`,
      [nextStatus, questionId]
    );
    await tx.execute(
      `INSERT INTO question_reviews (question_id, reviewer_id, decision, notes) VALUES (?, ?, ?, ?)`,
      [questionId, reviewerId, decision, notes]
    );
    await writeAudit(
      {
        actorId: reviewerId,
        action: 'question_reviewed',
        entityType: 'question',
        entityId: questionId,
        before: { status: q.status },
        after: { status: nextStatus, decision },
      },
      tx
    );
  });
}

/** Publish a `reviewed` question. Route requires step-up re-auth (rule g). */
export async function publishQuestion(adminId: number, questionId: number): Promise<void> {
  await withTransaction(async (tx) => {
    const q = await tx.queryOne<RowDataPacket & { status: string }>(
      `SELECT status FROM question_bank WHERE id = ? LIMIT 1 FOR UPDATE`,
      [questionId]
    );
    if (!q) throw new AdminQuestionError('Question not found.', 404);
    if (q.status !== 'reviewed') {
      throw new AdminQuestionError('Only a reviewed question can be published.');
    }
    await tx.execute(`UPDATE question_bank SET status = 'published' WHERE id = ?`, [questionId]);
    await writeAudit(
      {
        actorId: adminId,
        action: 'question_published',
        entityType: 'question',
        entityId: questionId,
        before: { status: 'reviewed' },
        after: { status: 'published' },
      },
      tx
    );
  });
}

// ─── Content edit (demotes back to draft) ──────────────────────────────────

export interface QuestionPatch {
  questionText?: string;
  explanationText?: string | null;
  topic?: string | null;
  difficulty?: 'easy' | 'standard' | 'hard';
  options?: { label: string; text: string; isCorrect: boolean }[];
}

export async function updateQuestionContent(
  editorId: number,
  questionId: number,
  patch: QuestionPatch
): Promise<void> {
  if (patch.options) {
    const labels = patch.options.map((o) => o.label).sort();
    if (JSON.stringify(labels) !== JSON.stringify(['A', 'B', 'C', 'D'])) {
      throw new AdminQuestionError('Options must be exactly A, B, C, D.');
    }
    if (patch.options.filter((o) => o.isCorrect).length !== 1) {
      throw new AdminQuestionError('Exactly one option must be marked correct.');
    }
  }

  await withTransaction(async (tx) => {
    await snapshotCurrent(tx, questionId, editorId);

    const q = await tx.queryOne<RowDataPacket & { status: string }>(
      `SELECT status FROM question_bank WHERE id = ? LIMIT 1`,
      [questionId]
    );
    if (!q) throw new AdminQuestionError('Question not found.', 404);

    // Editing ALWAYS demotes to 'draft', regardless of prior status — it must
    // not be possible for a question's live text to diverge from what was
    // approved. A no-op edit to an already-draft question is harmless.
    const sets: string[] = ["status = 'draft'", 'version = version + 1'];
    const params: (string | null)[] = [];
    if (patch.questionText !== undefined) {
      sets.push('question_text = ?');
      params.push(patch.questionText);
    }
    if (patch.explanationText !== undefined) {
      sets.push('explanation_text = ?');
      params.push(patch.explanationText);
    }
    if (patch.topic !== undefined) {
      sets.push('topic = ?');
      params.push(patch.topic);
    }
    if (patch.difficulty !== undefined) {
      sets.push('difficulty = ?');
      params.push(patch.difficulty);
    }

    await tx.execute(`UPDATE question_bank SET ${sets.join(', ')} WHERE id = ?`, [
      ...params,
      questionId,
    ]);

    if (patch.options) {
      for (const opt of patch.options) {
        await tx.execute(
          `UPDATE question_options SET option_text = ?, is_correct = ? WHERE question_id = ? AND option_label = ?`,
          [opt.text, opt.isCorrect ? 1 : 0, questionId, opt.label]
        );
      }
    }

    await writeAudit(
      {
        actorId: editorId,
        action: 'question_edited',
        entityType: 'question',
        entityId: questionId,
        before: { status: q.status },
        after: { status: 'draft', patch },
      },
      tx
    );
  });
}

// ─── Bulk import ────────────────────────────────────────────────────────────

export interface ImportRow {
  paperCode: string;
  topic: string | null;
  difficulty: 'easy' | 'standard' | 'hard';
  questionText: string;
  explanationText: string | null;
  sourceType: 'original' | 'adapted' | 'past_paper';
  sourceNote: string | null;
  options: { label: 'A' | 'B' | 'C' | 'D'; text: string; isCorrect: boolean }[];
}

export interface ImportResult {
  imported: number;
  ids: number[];
}

const MAX_IMPORT_ROWS = 500;

/**
 * Bulk-import questions as drafts.
 *
 * FAIL LOUD, ALL-OR-NOTHING: every row is validated (shape AND that its
 * paperCode resolves to a real paper_areas row AND that exactly one option is
 * marked correct) BEFORE any row is written. One malformed row among 120
 * aborts the whole batch with a full list of what was wrong, rather than
 * silently importing 119 and leaving the content owner to guess which one is
 * missing. This mirrors the project's established rule for grading (never
 * silently default a missing answer) applied to authoring instead.
 */
export async function bulkImportQuestions(
  actorId: number,
  rows: ImportRow[]
): Promise<ImportResult> {
  if (rows.length === 0) throw new AdminQuestionError('Nothing to import.');
  if (rows.length > MAX_IMPORT_ROWS) {
    throw new AdminQuestionError(
      `Import capped at ${MAX_IMPORT_ROWS} questions per request; got ${rows.length}.`
    );
  }

  const paperCodes = [...new Set(rows.map((r) => r.paperCode))];
  const paperRows = await query<RowDataPacket & { id: number; paper_code: string }>(
    `SELECT id, paper_code FROM paper_areas WHERE paper_code IN (${paperCodes.map(() => '?').join(',')})`,
    paperCodes
  );
  const paperIdByCode = new Map(paperRows.map((p) => [p.paper_code, p.id]));

  const errors: string[] = [];
  rows.forEach((r, i) => {
    const label = `Row ${i + 1}`;
    if (!paperIdByCode.has(r.paperCode))
      errors.push(`${label}: unknown paperCode "${r.paperCode}"`);
    if (!r.questionText?.trim()) errors.push(`${label}: questionText is required`);
    if (r.options.length !== 4) errors.push(`${label}: must have exactly 4 options`);
    const labels = [...r.options.map((o) => o.label)].sort();
    if (JSON.stringify(labels) !== JSON.stringify(['A', 'B', 'C', 'D'])) {
      errors.push(`${label}: options must be labelled A, B, C, D exactly once each`);
    }
    if (r.options.filter((o) => o.isCorrect).length !== 1) {
      errors.push(`${label}: exactly one option must be marked correct`);
    }
  });
  if (errors.length > 0) {
    throw new AdminQuestionError(`Import rejected — nothing was written.\n${errors.join('\n')}`);
  }

  const ids = await withTransaction(async (tx) => {
    const insertedIds: number[] = [];
    for (const r of rows) {
      const res = await tx.execute(
        `INSERT INTO question_bank
           (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note)
         VALUES (?, ?, ?, ?, ?, 'draft', ?, ?)`,
        [
          paperIdByCode.get(r.paperCode)!,
          r.questionText,
          r.explanationText,
          r.topic,
          r.difficulty,
          r.sourceType,
          r.sourceNote,
        ]
      );
      const questionId = res.insertId;
      for (const [idx, opt] of r.options.entries()) {
        await tx.execute(
          `INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order)
           VALUES (?, ?, ?, ?, ?)`,
          [questionId, opt.label, opt.text, opt.isCorrect ? 1 : 0, idx + 1]
        );
      }
      insertedIds.push(questionId);
    }

    await writeAudit(
      {
        actorId,
        action: 'question_bulk_import',
        entityType: 'question_bank',
        entityId: null,
        after: { count: insertedIds.length, ids: insertedIds },
      },
      tx
    );

    return insertedIds;
  });

  return { imported: ids.length, ids };
}
