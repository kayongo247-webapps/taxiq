import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { handleAuthError, NO_STORE } from '@/lib/auth/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * The authoritative answer to "who am I?".
 *
 * The client hook calls this instead of reading localStorage. Note that the
 * role returned here is for PRESENTATION — deciding whether to draw a padlock.
 * It is not a capability: every gated response is checked again on the server
 * against the session cookie, so tampering with what this returns in devtools
 * changes only the icon.
 */
export async function GET() {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json(
        { authenticated: false, role: 'free', isAdmin: false, persona: null },
        { status: 200, headers: NO_STORE }
      );
    }
    return NextResponse.json(
      {
        authenticated: true,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        isAdmin: user.isAdmin,
        persona: user.persona,
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (err) {
    return handleAuthError(err);
  }
}
