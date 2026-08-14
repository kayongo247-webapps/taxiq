#!/usr/bin/env node
/**
 * Seed demo accounts with RANDOM passwords, printed once.
 *
 * Replaces the hardcoded MOCK_CREDENTIALS array that used to ship in the client
 * bundle. Differences that matter:
 *   • the passwords are random per run, not literals in source control
 *   • they exist only in this database, not in every visitor's browser
 *   • is_demo = TRUE marks them for easy revocation
 *   • the plaintext is printed to your terminal ONCE and never stored
 *
 *   node db/scripts/seed-demo-users.mjs
 *   node db/scripts/seed-demo-users.mjs --revoke   # deactivate all demo accounts
 *
 * RECOMMENDATION: seed these in staging only. See the Phase 4 report — my advice
 * is to drop the demo-login affordance from production entirely rather than ship
 * standing credentials with real entitlements.
 */
import { randomBytes, scrypt as scryptCb } from 'node:crypto';
import { promisify } from 'node:util';
import mysql from 'mysql2/promise';

const scrypt = promisify(scryptCb);

// Must match taxiq/src/lib/auth/password.ts.
const N = Number(process.env.AUTH_SCRYPT_N ?? 32768);
const R = Number(process.env.AUTH_SCRYPT_R ?? 8);
const P = Number(process.env.AUTH_SCRYPT_P ?? 1);

async function hashPassword(plain) {
  const salt = randomBytes(16);
  const derived = await scrypt(plain.normalize('NFKC'), salt, 64, {
    N, r: R, p: P, maxmem: 256 * N * R,
  });
  return ['scrypt', N, R, P, salt.toString('base64'), derived.toString('base64')].join('$');
}

/** 24 chars of base64url ≈ 144 bits. Nobody is guessing these. */
const randomPassword = () => randomBytes(18).toString('base64url');

const DEMO_USERS = [
  { email: 'demo.student@taxiq.africa',      fullName: 'Aline Uwase (demo)',      role: 'student',      persona: 'Student',      isAdmin: false },
  { email: 'demo.practitioner@taxiq.africa', fullName: 'Mugisha Habimana (demo)', role: 'practitioner', persona: 'Practitioner', isAdmin: false },
  { email: 'demo.firm@taxiq.africa',         fullName: 'Nyarugenge Supplies (demo)', role: 'firm',      persona: 'Firm',         isAdmin: false },
  { email: 'demo.free@taxiq.africa',         fullName: 'Uwase Keza (demo)',       role: 'free',         persona: 'Student',      isAdmin: false },
  { email: 'demo.admin@taxiq.africa',        fullName: 'TaxIQ Admin (demo)',      role: 'firm',         persona: 'Firm',         isAdmin: true },
];

const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const conn = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

try {
  if (process.argv.includes('--revoke')) {
    const [r] = await conn.execute(
      `UPDATE app_users SET is_active = FALSE WHERE is_demo = TRUE`
    );
    await conn.execute(
      `UPDATE sessions s JOIN app_users u ON u.id = s.user_id
          SET s.revoked_at = NOW()
        WHERE u.is_demo = TRUE AND s.revoked_at IS NULL`
    );
    console.log(`Deactivated ${r.affectedRows} demo account(s) and revoked their sessions.`);
    process.exit(0);
  }

  const issued = [];

  for (const u of DEMO_USERS) {
    const password = randomPassword();
    const hash = await hashPassword(password);

    await conn.execute(
      `INSERT INTO app_users (email, password_hash, password_changed_at, full_name, role, is_admin, is_demo, is_active)
       VALUES (?, ?, NOW(), ?, ?, ?, TRUE, TRUE)
       ON DUPLICATE KEY UPDATE
         password_hash = VALUES(password_hash),
         password_changed_at = NOW(),
         full_name = VALUES(full_name),
         role = VALUES(role),
         is_admin = VALUES(is_admin),
         is_demo = TRUE,
         is_active = TRUE`,
      [u.email, hash, u.fullName, u.role, u.isAdmin ? 1 : 0]
    );

    const [[row]] = await conn.query(`SELECT id FROM app_users WHERE email = ?`, [u.email]);

    await conn.execute(
      `INSERT INTO user_profiles (user_id, persona) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE persona = VALUES(persona)`,
      [row.id, u.persona]
    );
    await conn.execute(
      `INSERT IGNORE INTO user_notification_preferences (user_id) VALUES (?)`,
      [row.id]
    );

    // Rotating a demo password must invalidate anything already signed in.
    await conn.execute(
      `UPDATE sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL`,
      [row.id]
    );

    issued.push({ ...u, password });
  }

  console.log('\n  DEMO ACCOUNTS — these passwords are shown ONCE and are not stored anywhere.\n');
  const pad = (s, n) => String(s).padEnd(n);
  console.log(`  ${pad('EMAIL', 34)}${pad('ROLE', 14)}${pad('ADMIN', 7)}PASSWORD`);
  console.log(`  ${'-'.repeat(34 + 14 + 7 + 26)}`);
  for (const u of issued) {
    console.log(`  ${pad(u.email, 34)}${pad(u.role, 14)}${pad(u.isAdmin ? 'yes' : 'no', 7)}${u.password}`);
  }
  console.log('\n  Re-running this script rotates every password and signs the demo accounts out.');
  console.log('  Revoke them entirely with:  node db/scripts/seed-demo-users.mjs --revoke\n');
} finally {
  await conn.end();
}
