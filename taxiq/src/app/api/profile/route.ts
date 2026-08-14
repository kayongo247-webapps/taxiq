import { z } from 'zod';
import { authedGet, authedMutation, jsonError } from '@/lib/api/handler';
import { getProfile, updateProfile } from '@/lib/data/profile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/profile — 1 query. */
export const GET = authedGet(async (user) => {
  const profile = await getProfile(user.id);
  if (!profile) throw new Error('Profile row missing for an authenticated user');
  return { profile };
});

/**
 * Accepted shape for PATCH.
 *
 * `role`, `isAdmin` and `email` are absent by design — a body carrying them is
 * simply ignored, so a user cannot promote themselves or take over another
 * address through the profile form.
 */
const nullableTrimmed = (max: number) => z.string().trim().max(max).nullable().optional();

const ProfilePatch = z
  .object({
    fullName: z.string().trim().min(1).max(160).optional(),
    phone: nullableTrimmed(32),
    jobTitle: nullableTrimmed(120),
    organization: nullableTrimmed(160),
    membershipId: nullableTrimmed(64),
    timezone: z.string().trim().max(64).optional(),
    bio: nullableTrimmed(2000),
    // Explicit messages: zod's default for a rejected enum is a bare
    // "Invalid input", which does not tell the caller what IS accepted.
    country: z
      .enum(['Rwanda', 'Kenya', 'Uganda', 'Tanzania'], {
        message: 'Choose Rwanda, Kenya, Uganda, or Tanzania.',
      })
      .nullable()
      .optional(),
    examBody: z
      .enum(['ICPAR', 'ICPAK', 'ICPAU', 'NBAA'], {
        message: 'Choose ICPAR, ICPAK, ICPAU, or NBAA.',
      })
      .nullable()
      .optional(),
    persona: z
      .enum(['Student', 'Practitioner', 'Firm'], {
        message: 'Choose Student, Practitioner, or Firm.',
      })
      .nullable()
      .optional(),
  })
  .strict();

/** PATCH /api/profile — 2 queries (update, then re-read for the response). */
export const PATCH = authedMutation(ProfilePatch, async (input, user) => {
  if (Object.keys(input).length === 0) {
    return jsonError(400, 'No fields to update');
  }
  await updateProfile(user.id, input);
  const profile = await getProfile(user.id);
  return { profile };
});
