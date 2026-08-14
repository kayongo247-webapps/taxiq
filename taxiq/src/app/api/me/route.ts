import { authedGet } from '@/lib/api/handler';
import { getProfile } from '@/lib/data/profile';
import { getPlatformSettings } from '@/lib/data/settings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/me — the signed-in user plus the platform settings the shell needs.
 *
 * 2 queries. Bundled because every authenticated screen needs both, and two
 * separate round trips would be worse than one endpoint returning both.
 */
export const GET = authedGet(async (user) => {
  const [profile, settings] = await Promise.all([getProfile(user.id), getPlatformSettings()]);

  return {
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isAdmin: user.isAdmin,
      persona: user.persona,
      avatarInitials: profile?.avatarInitials ?? null,
      country: profile?.country ?? null,
      examBody: profile?.examBody ?? null,
    },
    settings,
  };
});
