import 'server-only';
import { redirect } from 'next/navigation';
import { getSession, type SessionUser } from './session';

/**
 * Page-level authorization for Server Components.
 *
 * THIS is where a protected page is actually protected. middleware.ts only
 * checks that a session cookie exists — it runs on the Edge runtime and cannot
 * reach MySQL, so it cannot tell a real token from a forged one, and it cannot
 * see the admin flag at all.
 *
 * Every page listed in PROTECTED_ROUTES must call this. A page that does not is
 * unprotected no matter what middleware says.
 */
export async function guardPage(options: {
  /** Where to send the user back after signing in. */
  returnTo: string;
  /** Require the admin flag (is_admin OR is_super_admin) — /admin-insights. */
  adminOnly?: boolean;
  /**
   * Require is_super_admin specifically — /super-admin. Separate from
   * adminOnly per Phase 8 rule (g): a plain is_admin account can view
   * insights but must not even load the mutating Super Admin shell.
   */
  superAdminOnly?: boolean;
}): Promise<SessionUser> {
  const user = await getSession();

  if (!user) {
    redirect(`/sign-up-login-screen?next=${encodeURIComponent(options.returnTo)}`);
  }

  if (options.superAdminOnly && !user.isSuperAdmin) {
    // Deliberately not a 403 page: an ordinary user should not learn that
    // /super-admin exists as a distinct, reachable thing. They land on their
    // own dashboard as if they had asked for it.
    redirect('/user-dashboard');
  }

  if (options.adminOnly && !user.isAdmin && !user.isSuperAdmin) {
    redirect('/user-dashboard');
  }

  return user;
}
