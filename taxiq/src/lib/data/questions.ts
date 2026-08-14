import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query, queryOne, withTransaction, type TxClient } from '@/lib/db/client';
import { ClientError } from '@/lib/api/handler';
import { getPlatformSettings } from './settings';

/**
 * Question bank reads and attempt grading.
 *
 * SECURITY INVARIANT (CLAUDE.md, and the whole reason this file has this
 * comment): `is_correct` must never leave the server for an unauthenticated
 * request, never sit in a static bundle, and never enter a client cache. The
 * previous build broke this twice over — a client array with `correctIndex`
 * shipped in the bundle (QuizZone), and before that an API path that silently
 * defaulted every question's correct answer to option A when correctness
 * was omitted from the response.
 *
 * The rule this file follows to avoid both: `is_correct` is column-selected
 * ONLY inside a function that is ITSELF gated by an authorization check the
 * caller cannot skip (checkAnswer, gradeAttempt). getQuestionsForPractice()
 * — the function whose result reaches the browser before any answer is
 * given — has NO code path, no flag, no admin override, that adds
 * `is_correct` to its SELECT list. Grep for "is_correct" in this file if you
 * are auditing that claim; every hit is inside one of the two gated functions.
 */

// ─── Types the client sees BEFORE answering ─────────────────────────────────

export interface PracticeOption {
  id: number;
  label: string;
  text: string;
  // Deliberately no isCorrect field on this type.
}

export interface PracticeQuestion {
  id: number;
  questionText: string;
  topic: string | null;
  difficulty: string;
  options: PracticeOption[];
}

interface QuestionRow extends RowDataPacket {
  id: number;
  question_text: string;
  topic: string | null;
  difficulty: string;
}
interface OptionRow extends RowDataPacket {
  id: number;
  question_id: number;
  option_label: string;
  option_text: string;
}

const MAX_QUESTIONS_PER_REQUEST = 60; // matches the attempts submission cap

/**
 * Questions for practice. TWO queries (questions, then their options) —
 * batched, not one query per question, on a request that returns up to 60 rows.
 *
 * `is_correct` is not in either SELECT. This is the function whose output
 * reaches a browser before the user has answered anything, so it is the one
 * place in the codebase that must never gain that column, under any future
 * "just for the admin preview" pressure.
 */
export async function getQuestionsForPractice(args: {
  paperAreaId?: number;
  limit?: number;
}): Promise<PracticeQuestion[]> {
  // LIMIT is interpolated, not bound — the one exception to "parameterized
  // queries only" in this codebase, and it is safe ONLY because `limit` is
  // clamped through Math.min/Math.max above and can never be anything but a
  // finite integer in [1, MAX_QUESTIONS_PER_REQUEST]. mysql2's execute()
  // (binary protocol / prepared statements) rejects `LIMIT ?` as a bound
  // parameter on this server — "Incorrect arguments to mysqld_stmt_execute" —
  // a known mysql2 limitation, not something specific to this query. Do not
  // copy this pattern for a value that has not been through the same clamp.
  const limit = Math.min(Math.max(1, Math.trunc(args.limit ?? 20)), MAX_QUESTIONS_PER_REQUEST);

  const questions = args.paperAreaId
    ? await query<QuestionRow>(
        `SELECT id, question_text, topic, difficulty
           FROM question_bank
          WHERE paper_area_id = ? AND status = 'published'
          ORDER BY RAND()
          LIMIT ${limit}`,
        [args.paperAreaId]
      )
    : await query<QuestionRow>(
        `SELECT id, question_text, topic, difficulty
           FROM question_bank
          WHERE status = 'published'
          ORDER BY RAND()
          LIMIT ${limit}`,
        []
      );

  if (questions.length === 0) return [];

  const ids = questions.map((q) => q.id);
  const placeholders = ids.map(() => '?').join(',');
  const options = await query<OptionRow>(
    `SELECT id, question_id, option_label, option_text
       FROM question_options
      WHERE question_id IN (${placeholders})
      ORDER BY question_id, display_order`,
    ids
  );

  const byQuestion = new Map<number, PracticeOption[]>();
  for (const o of options) {
    const list = byQuestion.get(o.question_id) ?? [];
    list.push({ id: o.id, label: o.option_label, text: o.option_text });
    byQuestion.set(o.question_id, list);
  }

  return questions.map((q) => ({
    id: q.id,
    questionText: q.question_text,
    topic: q.topic,
    difficulty: q.difficulty,
    options: byQuestion.get(q.id) ?? [],
  }));
}

// ─── Instant feedback (gated: requires an authenticated caller) ────────────

export interface AnswerCheckResult {
  isCorrect: boolean;
  correctOptionId: number;
  explanation: string | null;
}

interface CorrectRow extends RowDataPacket {
  question_id: number;
  status: string;
  explanation_text: string | null;
  correct_option_id: number | null;
  selected_is_correct: number;
}

export class InvalidAnswerError extends ClientError {}

/**
 * Grade ONE answer for instant-feedback practice mode.
 *
 * Read-only — writes nothing. This is deliberate: the graded, recorded
 * history of a session comes only from gradeAttempt() below, which
 * re-derives correctness independently rather than trusting anything this
 * function returned earlier in the session. A tampered response from this
 * endpoint therefore cannot corrupt a user's recorded score.
 *
 * KNOWN ACCEPTED LIMITATION: nothing stops an authenticated user from calling
 * this once per option on a question to read off the whole answer key without
 * ever submitting an attempt. That is inherent to any "check my answer"
 * endpoint for a practice tool, not a new hole opened here — the previous
 * build's client-side correctIndex leaked the SAME information to anyone with
 * devtools, with no login required. This is a strict improvement (auth
 * required, one request per guess, server-logged) even though it does not
 * close the theoretical gap. Do not present it as fully solved.
 */
export async function checkAnswer(
  questionId: number,
  selectedOptionId: number
): Promise<AnswerCheckResult> {
  const row = await queryOne<CorrectRow>(
    `SELECT qb.id AS question_id, qb.status, qb.explanation_text,
            correct.id AS correct_option_id,
            IF(sel.id IS NOT NULL AND sel.is_correct = 1, 1, 0) AS selected_is_correct
       FROM question_bank qb
       LEFT JOIN question_options correct
              ON correct.question_id = qb.id AND correct.is_correct = 1
       LEFT JOIN question_options sel
              ON sel.id = ? AND sel.question_id = qb.id
      WHERE qb.id = ?
      LIMIT 1`,
    [selectedOptionId, questionId]
  );

  if (!row || row.status !== 'published' || row.correct_option_id === null) {
    // Covers: question does not exist, is draft/retired, or (a data bug that
    // must be surfaced, not hidden) has no row marked correct. Throwing here
    // is the "fail loudly" the brief asks for — a silent fallback to option A
    // is exactly the defect this phase exists to not repeat.
    throw new InvalidAnswerError('This question is not available for grading.');
  }

  return {
    isCorrect: row.selected_is_correct === 1,
    correctOptionId: row.correct_option_id,
    explanation: row.explanation_text,
  };
}

// ─── Full-session grading (gated: requires an authenticated caller) ────────

export interface AttemptAnswerInput {
  questionId: number;
  selectedOptionId: number | null;
}

export interface AttemptResultAnswer {
  questionId: number;
  selectedOptionId: number | null;
  isCorrect: boolean;
  correctOptionId: number;
  explanation: string | null;
}

export interface AttemptResult {
  attemptId: number;
  paperAreaId: number;
  questionsTotal: number;
  questionsCorrect: number;
  scorePct: number;
  passed: boolean;
  passRateBenchmark: number;
  answers: AttemptResultAnswer[];
  badgesAwarded: { code: string; name: string; description: string; iconEmoji: string }[];
  paperStatus: 'not-started' | 'in-progress' | 'passed';
  pointsAwarded: number;
  pointsTotal: number;
}

export class AttemptValidationError extends ClientError {}

interface GradeRow extends RowDataPacket {
  id: number;
  correct_option_id: number | null;
  explanation_text: string | null;
}

/**
 * Grade a whole session, atomically, inside ONE transaction.
 *
 * Rejects (before opening the transaction — zod already caught shape errors;
 * this catches referential ones):
 *   - more than 60 answers
 *   - duplicate question ids
 *   - any question id that does not belong to `paperAreaId`, or is not
 *     status='published'
 * All three checks run against the database inside the same transaction that
 * does the writes, so there is no window between "checked" and "graded" for
 * the paper's question set to change.
 */
export async function gradeAttempt(args: {
  userId: number;
  paperAreaId: number;
  answers: AttemptAnswerInput[];
}): Promise<AttemptResult> {
  const { userId, paperAreaId, answers } = args;

  if (answers.length === 0) throw new AttemptValidationError('Submit at least one answer.');
  if (answers.length > MAX_QUESTIONS_PER_REQUEST) {
    throw new AttemptValidationError(
      `A session cannot include more than ${MAX_QUESTIONS_PER_REQUEST} questions.`
    );
  }
  const ids = answers.map((a) => a.questionId);
  if (new Set(ids).size !== ids.length) {
    throw new AttemptValidationError('The same question was submitted more than once.');
  }

  const settings = await getPlatformSettings();

  return withTransaction(async (tx: TxClient) => {
    const placeholders = ids.map(() => '?').join(',');
    const rows = await tx.query<GradeRow>(
      `SELECT qb.id, correct.id AS correct_option_id, qb.explanation_text
         FROM question_bank qb
         LEFT JOIN question_options correct
                ON correct.question_id = qb.id AND correct.is_correct = 1
        WHERE qb.id IN (${placeholders})
          AND qb.paper_area_id = ?
          AND qb.status = 'published'`,
      [...ids, paperAreaId]
    );

    // Every submitted id must resolve to a published question IN THIS PAPER.
    // Not "some resolved" — ALL of them, or the whole submission is rejected.
    // Message deliberately does not list which ids failed: that would let this
    // endpoint be used to enumerate question status/paper membership.
    if (rows.length !== ids.length) {
      throw new AttemptValidationError(
        'One or more submitted questions do not belong to this paper, are not published, or do not exist.'
      );
    }
    const byId = new Map(rows.map((r) => [r.id, r]));
    for (const r of rows) {
      if (r.correct_option_id === null) {
        // Data-integrity fail-loud: a published question with no correct
        // option marked is a content bug, not a client error.
        throw new Error(`question_bank ${r.id} is published but has no is_correct=1 option`);
      }
    }

    // Re-derive correctness independently — never trust the client's own
    // notion of which answer was right, even though instant-feedback mode may
    // already have told them via checkAnswer().
    let correctCount = 0;
    const resultAnswers: AttemptResultAnswer[] = answers.map((a) => {
      const q = byId.get(a.questionId)!;
      const isCorrect = a.selectedOptionId !== null && a.selectedOptionId === q.correct_option_id;
      if (isCorrect) correctCount++;
      return {
        questionId: a.questionId,
        selectedOptionId: a.selectedOptionId,
        isCorrect,
        correctOptionId: q.correct_option_id!,
        explanation: q.explanation_text,
      };
    });

    const scorePct = Math.round((correctCount / answers.length) * 10000) / 100; // 2dp
    const passed = scorePct >= settings.icparPassRateBenchmark;

    const attemptResult = await tx.execute(
      `INSERT INTO attempts
         (user_id, paper_area_id, started_at, submitted_at, questions_total, questions_correct, score_pct, passed)
       VALUES (?, ?, NOW(), NOW(), ?, ?, ?, ?)`,
      [userId, paperAreaId, answers.length, correctCount, scorePct, passed]
    );
    const attemptId = attemptResult.insertId;

    for (const a of resultAnswers) {
      await tx.execute(
        `INSERT INTO attempt_answers (attempt_id, question_id, selected_option_id, is_correct)
         VALUES (?, ?, ?, ?)`,
        [attemptId, a.questionId, a.selectedOptionId, a.isCorrect]
      );
    }

    // user_progress: passed sticks; otherwise this attempt marks the paper
    // in-progress (never demotes a paper that was already passed by an
    // earlier attempt back to in-progress because of a later bad one).
    const existing = await tx.queryOne<RowDataPacket & { status: string }>(
      `SELECT status FROM user_progress WHERE user_id = ? AND paper_area_id = ? LIMIT 1`,
      [userId, paperAreaId]
    );
    const nextStatus = passed ? 'passed' : existing?.status === 'passed' ? 'passed' : 'in-progress';
    await tx.execute(
      `INSERT INTO user_progress (user_id, paper_area_id, status, score_pct, sitting_date)
       VALUES (?, ?, ?, ?, IF(?, CURDATE(), NULL))
       ON DUPLICATE KEY UPDATE
         status = VALUES(status),
         score_pct = GREATEST(COALESCE(score_pct, 0), VALUES(score_pct)),
         sitting_date = IF(VALUES(status) = 'passed' AND status <> 'passed', CURDATE(), sitting_date)`,
      [userId, paperAreaId, nextStatus, scorePct, passed]
    );

    // Points. First server-side writer this counter has ever had — see
    // docs/DEFECTS.md, the UI displayed a number nothing incremented.
    // Formula is a first cut, not a spec handed down from anywhere: 5 points
    // per correct answer, +20 if the paper was passed on this attempt.
    const pointsAwarded = correctCount * 5 + (passed ? 20 : 0);
    await tx.execute(`UPDATE app_users SET points_total = points_total + ? WHERE id = ?`, [
      pointsAwarded,
      userId,
    ]);
    const userRow = await tx.queryOne<RowDataPacket & { points_total: number }>(
      `SELECT points_total FROM app_users WHERE id = ?`,
      [userId]
    );

    // Badges — evaluated from data just written in THIS transaction, so an
    // award reflects the attempt that triggered it, not a stale read.
    const badgesAwarded = await evaluateAndAwardBadges(tx, userId, {
      paperAreaId,
      scorePct,
      passed,
    });

    // Surface the attempt on the dashboard's activity feed (Phase 5 already
    // reads this table) without a second round trip from the client.
    await tx.execute(
      `INSERT INTO activity_feed (user_id, activity_type, title, detail, occurred_at)
       VALUES (?, 'quiz', ?, ?, NOW())`,
      [
        userId,
        `Completed a practice session`,
        `${answers.length} questions · ${scorePct}% score${passed ? ' · passed' : ''}`,
      ]
    );

    return {
      attemptId,
      paperAreaId,
      questionsTotal: answers.length,
      questionsCorrect: correctCount,
      scorePct,
      passed,
      passRateBenchmark: settings.icparPassRateBenchmark,
      answers: resultAnswers,
      badgesAwarded,
      paperStatus: nextStatus,
      pointsAwarded,
      pointsTotal: userRow?.points_total ?? 0,
    };
  });
}

// ─── Badges ──────────────────────────────────────────────────────────────────

interface BadgeCatalogRow extends RowDataPacket {
  id: number;
  code: string;
  name: string;
  description: string;
  icon_emoji: string;
}

/**
 * Evaluate the small, honest badge set (see migration 020 for why it is 6
 * badges and not the old build's fictional 37) and award any newly-earned
 * ones. Idempotent: ON DUPLICATE KEY IGNORE means re-earning criteria never
 * double-awards.
 */
async function evaluateAndAwardBadges(
  tx: TxClient,
  userId: number,
  ctx: { paperAreaId: number; scorePct: number; passed: boolean }
): Promise<{ code: string; name: string; description: string; iconEmoji: string }[]> {
  const catalog = await tx.query<BadgeCatalogRow>(
    `SELECT id, code, name, description, icon_emoji FROM badges WHERE is_active = TRUE`
  );
  const byCode = new Map(catalog.map((b) => [b.code, b]));

  const alreadyEarned = new Set(
    (
      await tx.query<RowDataPacket & { badge_id: number }>(
        `SELECT badge_id FROM user_badges WHERE user_id = ?`,
        [userId]
      )
    ).map((r) => r.badge_id)
  );

  const earnedCodes: string[] = [];

  const attemptCountRow = await tx.queryOne<RowDataPacket & { n: number }>(
    `SELECT COUNT(*) AS n FROM attempts WHERE user_id = ?`,
    [userId]
  );
  const attemptCount = attemptCountRow?.n ?? 0;
  if (attemptCount >= 1) earnedCodes.push('first_attempt');
  if (attemptCount >= 5) earnedCodes.push('five_attempts');

  if (ctx.passed) earnedCodes.push('first_pass');
  if (ctx.scorePct === 100) earnedCodes.push('perfect_score');

  const paperCountRow = await tx.queryOne<RowDataPacket & { n: number }>(
    `SELECT COUNT(DISTINCT paper_area_id) AS n FROM attempts WHERE user_id = ?`,
    [userId]
  );
  if ((paperCountRow?.n ?? 0) >= 3) earnedCodes.push('three_papers');

  const hourUtc = new Date().getUTCHours();
  // Rwanda is UTC+2; "before 7am local" ≈ before 05:00 UTC.
  if (hourUtc < 5) earnedCodes.push('early_bird');

  const awarded: { code: string; name: string; description: string; iconEmoji: string }[] = [];
  for (const code of earnedCodes) {
    const badge = byCode.get(code);
    if (!badge || alreadyEarned.has(badge.id)) continue;
    await tx.execute(`INSERT IGNORE INTO user_badges (user_id, badge_id) VALUES (?, ?)`, [
      userId,
      badge.id,
    ]);
    awarded.push({
      code: badge.code,
      name: badge.name,
      description: badge.description,
      iconEmoji: badge.icon_emoji,
    });
  }
  return awarded;
}

/** All badges for a user, earned or not — for a profile/badges screen. */
export async function getUserBadges(userId: number) {
  return query<
    RowDataPacket & {
      code: string;
      name: string;
      description: string;
      icon_emoji: string;
      awarded_at: Date | null;
    }
  >(
    `SELECT b.code, b.name, b.description, b.icon_emoji, ub.awarded_at
       FROM badges b
       LEFT JOIN user_badges ub ON ub.badge_id = b.id AND ub.user_id = ?
      WHERE b.is_active = TRUE
      ORDER BY b.sort_order`,
    [userId]
  );
}
