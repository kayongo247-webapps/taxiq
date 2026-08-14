import { z } from 'zod';
import { authedMutation } from '@/lib/api/handler';
import { checkAnswer } from '@/lib/data/questions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CheckAnswerBody = z
  .object({
    questionId: z.number().int().positive(),
    selectedOptionId: z.number().int().positive(),
  })
  .strict();

/**
 * POST /api/answers/check — instant feedback for ONE question.
 *
 * { isCorrect, correctOptionId, explanation } for the single question just
 * answered. This is how QuizZone's "reveal answer" works now: the answer to
 * question N is not knowable until this endpoint is called for question N,
 * after authentication, and it says nothing about any other question.
 *
 * See the KNOWN ACCEPTED LIMITATION note on checkAnswer() in
 * lib/data/questions.ts — this is a practice-mode endpoint, not the graded
 * record. POST /api/attempts is the only thing that writes a score.
 */
export const POST = authedMutation(CheckAnswerBody, async (input) => {
  return checkAnswer(input.questionId, input.selectedOptionId);
});
