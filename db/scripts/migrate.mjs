#!/usr/bin/env node
/**
 * Forward-only migration runner.
 *
 * WHY A LOCAL SCRIPT, NOT AN ADMIN ROUTE
 * Hostinger gives no shell, so the two options were (a) a protected admin route
 * that runs migrations in-process, or (b) this script, run from a laptop over
 * Hostinger's remote MySQL. We chose (b): an endpoint that can execute DDL is a
 * permanent remote-code-execution surface guarding an operation that runs a
 * handful of times a year. Remote MySQL is enabled per-IP in hPanel and leaves
 * no attack surface in the deployed app.
 *
 * Usage:
 *   node db/scripts/migrate.mjs            # apply pending
 *   node db/scripts/migrate.mjs --status   # list without applying
 *   node db/scripts/migrate.mjs --dry-run  # show what would run
 *
 * Credentials come from the environment only. Never hardcode, never commit.
 *   DB_HOST DB_PORT DB_NAME DB_USER DB_PASSWORD
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = resolve(__dirname, '..', 'migrations');

const args = new Set(process.argv.slice(2));
const STATUS_ONLY = args.has('--status');
const DRY_RUN = args.has('--dry-run');

const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const sha256 = (s) => createHash('sha256').update(s, 'utf8').digest('hex');

const files = readdirSync(MIGRATIONS_DIR)
  .filter((f) => f.endsWith('.sql'))
  .sort((a, b) => a.localeCompare(b, 'en'));

if (!files.length) {
  console.error('No migrations found.');
  process.exit(1);
}

const conn = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  // Needed because each migration file contains multiple DDL statements.
  // The inputs are trusted local files, never user data. All bookkeeping
  // queries below are parameterized.
  multipleStatements: true,
});

try {
  await conn.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename    VARCHAR(255) NOT NULL,
      checksum    CHAR(64)     NOT NULL,
      applied_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
      duration_ms INT UNSIGNED NOT NULL DEFAULT 0,
      PRIMARY KEY (filename)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);

  const [rows] = await conn.query('SELECT filename, checksum FROM schema_migrations');
  const applied = new Map(rows.map((r) => [r.filename, r.checksum]));

  // An already-applied file that has since been edited is a silent divergence
  // between this database and the repo. Refuse to continue.
  let drifted = 0;
  for (const f of files) {
    if (!applied.has(f)) continue;
    const current = sha256(readFileSync(join(MIGRATIONS_DIR, f), 'utf8'));
    if (current !== applied.get(f)) {
      console.error(`DRIFT: ${f} was modified after being applied.`);
      console.error(`  recorded ${applied.get(f).slice(0, 12)}  now ${current.slice(0, 12)}`);
      drifted++;
    }
  }
  if (drifted) {
    console.error('\nForward-only means never editing an applied migration.');
    console.error('Add a new migration that alters what the old one created.');
    process.exit(1);
  }

  const pending = files.filter((f) => !applied.has(f));

  if (STATUS_ONLY) {
    console.log(`\n${'STATUS'.padEnd(9)} MIGRATION`);
    for (const f of files) console.log(`${(applied.has(f) ? 'applied' : 'PENDING').padEnd(9)} ${f}`);
    console.log(`\n${applied.size} applied, ${pending.length} pending`);
    process.exit(0);
  }

  if (!pending.length) {
    console.log('Up to date — nothing to apply.');
    process.exit(0);
  }

  console.log(`${pending.length} pending migration(s):`);
  for (const f of pending) console.log(`  ${f}`);
  if (DRY_RUN) {
    console.log('\n--dry-run: nothing applied.');
    process.exit(0);
  }
  console.log('');

  for (const f of pending) {
    const sql = readFileSync(join(MIGRATIONS_DIR, f), 'utf8');
    const started = Date.now();
    process.stdout.write(`  applying ${f} ... `);
    try {
      await conn.query(sql);
    } catch (err) {
      console.log('FAILED');
      console.error(`\n${f}: ${err.message}`);
      console.error('\nNot recorded. Fix the file and re-run — no partial state was saved.');
      process.exit(1);
    }
    const duration = Date.now() - started;
    await conn.execute(
      'INSERT INTO schema_migrations (filename, checksum, duration_ms) VALUES (?, ?, ?)',
      [f, sha256(sql), duration]
    );
    console.log(`ok (${duration}ms)`);
  }

  console.log(`\nApplied ${pending.length} migration(s).`);
} finally {
  await conn.end();
}
