import { z } from 'zod';
import { authedMutation } from '@/lib/api/handler';
import { initiatePackPayment } from '@/lib/payments/payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/payments/initiate — start a pack purchase.
 *
 * NOTE WHAT IS ABSENT FROM THIS SCHEMA: there is no `amount`, no `price`, and no
 * `paid` field. The schema is .strict(), so sending one is a 400 rather than a
 * silently-ignored key. The amount is read server-side from `tools.price_rwf`
 * inside initiatePackPayment(). A client cannot influence what it is charged.
 */
const InitiateBody = z
  .object({
    toolCode: z.string().regex(/^[a-z0-9-]{1,64}$/),
    phone: z.string().min(9).max(20),
    channel: z.enum(['mtn', 'airtel']),
  })
  .strict();

export const POST = authedMutation(InitiateBody, async (input, user) => {
  return initiatePackPayment({
    userId: user.id,
    toolCode: input.toolCode,
    phoneInput: input.phone,
    channel: input.channel,
  });
});
