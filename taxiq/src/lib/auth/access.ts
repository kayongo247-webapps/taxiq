/**
 * The access matrix. ONE definition, shared by server and client.
 *
 * This file is imported by both, but only the SERVER's use of it is a security
 * boundary. The client imports it to decide whether to draw a padlock; the
 * server imports it to decide whether to return bytes. Never let the client's
 * answer stand in for the server's.
 *
 * Intent preserved verbatim from the original src/lib/useAccessControl.ts:
 *   free        → everyone, including signed-out visitors
 *   pack        → any signed-in user on a paid tier (student/practitioner/firm)
 *   premium     → practitioner or firm
 *   firm        → firm only
 *   coming-soon → nobody
 */

/** Entitlement tier. Earned by payment — never self-declared. */
export type UserRole = 'free' | 'student' | 'practitioner' | 'firm';

/** Gate carried by each of the 56 tools in the `tools` table. */
export type GateType = 'free' | 'pack' | 'premium' | 'firm' | 'coming-soon';

/**
 * Self-declared audience at signup. Drives the catalog's persona filter ONLY.
 *
 * SECURITY: persona is NOT a role. A visitor choosing "Firm" at signup is
 * stating what they are interested in, not proving what they have paid for. If
 * persona granted role, anyone could take the firm tier by picking a radio
 * button. See personaToRole() below.
 */
export type Persona = 'Student' | 'Practitioner' | 'Firm';

export const USER_ROLES: readonly UserRole[] = ['free', 'student', 'practitioner', 'firm'] as const;
export const GATE_TYPES: readonly GateType[] = [
  'free',
  'pack',
  'premium',
  'firm',
  'coming-soon',
] as const;
export const PERSONAS: readonly Persona[] = ['Student', 'Practitioner', 'Firm'] as const;

export function isUserRole(v: unknown): v is UserRole {
  return typeof v === 'string' && (USER_ROLES as readonly string[]).includes(v);
}
export function isGateType(v: unknown): v is GateType {
  return typeof v === 'string' && (GATE_TYPES as readonly string[]).includes(v);
}
export function isPersona(v: unknown): v is Persona {
  return typeof v === 'string' && (PERSONAS as readonly string[]).includes(v);
}

/**
 * Does `role` satisfy `gate`?
 *
 * `role` must come from a server-verified session. Passing a client-supplied
 * value here is the bug this whole phase exists to remove.
 */
export function canAccess(gate: GateType, role: UserRole): boolean {
  switch (gate) {
    case 'free':
      return true;
    case 'coming-soon':
      return false;
    case 'pack':
      return role !== 'free';
    case 'premium':
      return role === 'practitioner' || role === 'firm';
    case 'firm':
      return role === 'firm';
    default: {
      // An unrecognised gate denies. Fail closed: a typo in the tools table
      // must lock a tool, never open one.
      const _exhaustive: never = gate;
      void _exhaustive;
      return false;
    }
  }
}

/** Inverse of canAccess, for rendering lock affordances. */
export function isLocked(gate: GateType, role: UserRole): boolean {
  return !canAccess(gate, role);
}

/**
 * Persona → starting role.
 *
 * ALWAYS 'free'. Choosing a persona at signup buys nothing; it only tailors the
 * catalog. Roles above 'free' are granted by the payment webhook or by an admin,
 * never by the signup form. This function exists so the mapping is explicit and
 * greppable rather than implied by its absence.
 */
export function personaToRole(_persona: Persona): UserRole {
  return 'free';
}

/** Which persona a role implies, for defaulting the catalog filter. */
export function roleToPersona(role: UserRole): Persona | null {
  switch (role) {
    case 'student':
      return 'Student';
    case 'practitioner':
      return 'Practitioner';
    case 'firm':
      return 'Firm';
    case 'free':
      return null;
  }
}

/** Label for the upgrade prompt shown when a gate denies. */
export function requiredTierLabel(gate: GateType): string {
  switch (gate) {
    case 'pack':
      return 'Any paid plan';
    case 'premium':
      return 'Practitioner or Firm';
    case 'firm':
      return 'Firm plan';
    case 'coming-soon':
      return 'Coming soon';
    case 'free':
      return 'Free';
  }
}

/**
 * Routes requiring a session, and whether they additionally require the admin
 * flag. Consumed by middleware.ts — keep this list as the single source so a new
 * protected area cannot be added to middleware and forgotten here, or vice versa.
 */
export const PROTECTED_ROUTES: { prefix: string; adminOnly: boolean }[] = [
  { prefix: '/user-dashboard', adminOnly: false },
  { prefix: '/my-documents', adminOnly: false },
  { prefix: '/profile', adminOnly: false },
  { prefix: '/account', adminOnly: false },
  { prefix: '/user-preferences', adminOnly: false },
  { prefix: '/firm-dashboard', adminOnly: false },
  { prefix: '/firm-management', adminOnly: false },
  { prefix: '/firm-subscription', adminOnly: false },
  { prefix: '/admin-insights', adminOnly: true },
  { prefix: '/super-admin', adminOnly: true },
];

export function matchProtectedRoute(pathname: string) {
  return PROTECTED_ROUTES.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
}
