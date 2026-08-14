import { z } from 'zod';
import { authedMutation } from '@/lib/api/handler';
import { gradeAttempt } from '@/lib/data/questions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Shape rules enforced HERE, before a single query runs:
 *   - max 60 answers   (z.array().max(60))
 *   - selectedOptionId nullable (a skipped question)
 * Rules that need the database (duplicate ids after coercion, questions not
 * belonging to the paper, questions not published) are enforced inside
 * gradeAttempt()'s transaction — see lib/data/questions.ts.
 */
const AttemptBody = z
  .object({
    paperAreaId: z.number().int().positive(),
    answers: z
      .array(
        z
          .object({
            questionId: z.number().int().positive(),
            selectedOptionId: z.number().int().positive().nullable(),
          })
          .strict()
      )
      .min(1)
      .max(60),
  })
  .strict();

/**
 * POST /api/attempts — grade a whole session, atomically, server-side.
 *
 * See lib/data/questions.ts gradeAttempt() for the full transaction: grades
 * every answer independently of anything the client believes about
 * correctness, writes attempts + attempt_answers, updates user_progress,
 * credits points_total, evaluates and awards badges, and logs to
 * activity_feed — all inside one MySQL transaction that rolls back completely
 * on any validation failure. Nothing is graded, and no points/badges are
 * awarded, until every check has passed.
 */
export const POST = authedMutation(AttemptBody, async (input, user) => {
  return gradeAttempt({
    userId: user.id,
    paperAreaId: input.paperAreaId,
    answers: input.answers,
  });
});
