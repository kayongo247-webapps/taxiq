/**
 * Access matrix tests.
 *
 * access.ts has no imports, so this runs under
 *   node --experimental-strip-types --test
 * with no dependencies — the same choice made for the rates module in Phase 3.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canAccess,
  isLocked,
  personaToRole,
  roleToPersona,
  matchProtectedRoute,
  isUserRole,
  isGateType,
  isPersona,
  USER_ROLES,
  GATE_TYPES,
  type UserRole,
  type GateType,
} from './access.ts';

/** The full matrix, written out independently of the implementation. */
const EXPECTED: Record<GateType, Record<UserRole, boolean>> = {
  free: { free: true, student: true, practitioner: true, firm: true },
  pack: { free: false, student: true, practitioner: true, firm: true },
  premium: { free: false, student: false, practitioner: true, firm: true },
  firm: { free: false, student: false, practitioner: false, firm: true },
  'coming-soon': { free: false, student: false, practitioner: false, firm: false },
};

test('every role × gate combination matches the documented matrix', () => {
  for (const gate of GATE_TYPES) {
    for (const role of USER_ROLES) {
      assert.equal(
        canAccess(gate, role),
        EXPECTED[gate][role],
        `gate=${gate} role=${role} should be ${EXPECTED[gate][role]}`
      );
      assert.equal(isLocked(gate, role), !EXPECTED[gate][role]);
    }
  }
});

test('a free role is denied every gate above free', () => {
  assert.equal(canAccess('pack', 'free'), false);
  assert.equal(canAccess('premium', 'free'), false);
  assert.equal(canAccess('firm', 'free'), false);
});

test('only firm satisfies the firm gate', () => {
  const allowed = USER_ROLES.filter((r) => canAccess('firm', r));
  assert.deepEqual(allowed, ['firm']);
});

test('coming-soon is closed to everyone, including firm', () => {
  for (const role of USER_ROLES) assert.equal(canAccess('coming-soon', role), false);
});

test('an unknown gate FAILS CLOSED', () => {
  // A typo in the tools table must lock a tool, never open one.
  assert.equal(canAccess('nonsense' as GateType, 'firm'), false);
  assert.equal(canAccess('' as GateType, 'firm'), false);
  assert.equal(canAccess(undefined as unknown as GateType, 'firm'), false);
});

test('persona NEVER grants a role — every signup starts free', () => {
  assert.equal(personaToRole('Student'), 'free');
  assert.equal(personaToRole('Practitioner'), 'free');
  assert.equal(personaToRole('Firm'), 'free');
});

test('choosing the Firm persona does not unlock firm-gated tools', () => {
  const role = personaToRole('Firm');
  assert.equal(canAccess('firm', role), false);
  assert.equal(canAccess('premium', role), false);
  assert.equal(canAccess('pack', role), false);
});

test('roleToPersona defaults the catalog filter without conferring anything', () => {
  assert.equal(roleToPersona('student'), 'Student');
  assert.equal(roleToPersona('practitioner'), 'Practitioner');
  assert.equal(roleToPersona('firm'), 'Firm');
  assert.equal(roleToPersona('free'), null);
});

test('type guards reject junk from the wire', () => {
  assert.equal(isUserRole('firm'), true);
  assert.equal(isUserRole('admin'), false, "'admin' is a flag, not a role");
  assert.equal(isUserRole('FIRM'), false);
  assert.equal(isUserRole(null), false);
  assert.equal(isGateType('coming-soon'), true);
  assert.equal(isGateType('paid'), false);
  assert.equal(isPersona('Student'), true);
  assert.equal(isPersona('student'), false, 'persona is capitalised');
});

test('every protected route is matched, including nested paths', () => {
  for (const p of [
    '/user-dashboard',
    '/profile',
    '/account',
    '/user-preferences',
    '/firm-dashboard',
    '/firm-management',
    '/firm-subscription',
    '/admin-insights',
    '/super-admin',
  ]) {
    assert.ok(matchProtectedRoute(p), `${p} should be protected`);
    assert.ok(matchProtectedRoute(`${p}/nested/deep`), `${p}/nested should be protected`);
  }
});

test('admin routes are flagged adminOnly; user routes are not', () => {
  assert.equal(matchProtectedRoute('/super-admin')?.adminOnly, true);
  assert.equal(matchProtectedRoute('/admin-insights')?.adminOnly, true);
  assert.equal(matchProtectedRoute('/user-dashboard')?.adminOnly, false);
  assert.equal(matchProtectedRoute('/firm-management')?.adminOnly, false);
});

test('public routes are not swept up by the matcher', () => {
  for (const p of [
    '/',
    '/tool-catalog',
    '/upgrade',
    '/sign-up-login-screen',
    '/tool-interface-screen',
  ]) {
    assert.equal(matchProtectedRoute(p), undefined, `${p} must stay public`);
  }
});

test('a prefix collision does not accidentally protect a public path', () => {
  // '/profile-public' must not match the '/profile' rule.
  assert.equal(matchProtectedRoute('/profile-public'), undefined);
  assert.equal(matchProtectedRoute('/accounts-payable'), undefined);
});
