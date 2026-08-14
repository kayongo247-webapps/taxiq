#!/usr/bin/env node
/**
 * Restore a gzipped mysqldump into a TARGET database. Used two ways:
 *   1. The monthly restore drill (docs/DEPLOY.md §Backups) — prove a backup
 *      is real by actually restoring it, not by trusting that the upload
 *      step exited 0.
 *   2. Real disaster recovery, if it ever comes to that.
 *
 * SAFETY: --target-db is REQUIRED and is never inferred from DB_NAME, so a
 * typo in an env var can never point this at production by accident. There
 * is also a hard refusal to run against a target whose name doesn't contain
 * "restore", "scratch", or "test" UNLESS --force is passed — restoring INTO
 * a database is destructive (it recreates tables), and the whole point of
 * this script is to run it somewhere that is not production.
 *
 * Usage:
 *   node db/scripts/restore-db.mjs --file ./backups/taxiq-...sql.gz \
 *     --target-host 127.0.0.1 --target-port 4201 \
 *     --target-db taxiq_restore_drill --target-user root --target-password ...
 *
 * If --file is omitted, downloads the newest object from BACKUP_RCLONE_REMOTE
 * via `rclone copy` first — this is what proves the OFF-PLATFORM copy is the
 * one being restored, not a local file that never left the machine.
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, createReadStream } from 'node:fs';
import { createGunzip } from 'node:zlib';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function argVal(flag) {
  const i = process.argv.indexOf(flag);
  return i !== -1 ? process.argv[i + 1] : undefined;
}
const FORCE = process.argv.includes('--force');
let file = argVal('--file');
const targetHost = argVal('--target-host');
const targetPort = argVal('--target-port') || '3306';
const targetDb = argVal('--target-db');
const targetUser = argVal('--target-user');
const targetPassword = argVal('--target-password');

if (!targetHost || !targetDb || !targetUser || targetPassword === undefined) {
  console.error(
    'Usage: node db/scripts/restore-db.mjs --file <path|omit to pull latest from remote> ' +
      '--target-host <host> --target-port <port> --target-db <name> --target-user <user> --target-password <pw>'
  );
  process.exit(1);
}
if (!FORCE && !/restore|scratch|test/i.test(targetDb)) {
  console.error(
    `ABORT: --target-db "${targetDb}" does not look like a scratch/restore/test database. ` +
      `If this really is safe, re-run with --force.`
  );
  process.exit(1);
}

function assertTool(bin) {
  try {
    execFileSync(bin, ['--version'], { stdio: 'ignore' });
  } catch {
    console.error(`ABORT: "${bin}" is not on PATH.`);
    process.exit(1);
  }
}

async function fetchLatestFromRemote() {
  const remote = process.env.BACKUP_RCLONE_REMOTE;
  if (!remote) {
    console.error('No --file given and BACKUP_RCLONE_REMOTE is not set — nothing to restore.');
    process.exit(1);
  }
  assertTool('rclone');
  const listing = execFileSync('rclone', ['lsf', remote, '--include', 'taxiq-*.sql.gz'])
    .toString()
    .trim()
    .split('\n')
    .filter(Boolean)
    .sort();
  const latest = listing[listing.length - 1];
  if (!latest) {
    console.error(`No backups found at ${remote}`);
    process.exit(1);
  }
  const dir = resolve(__dirname, '..', '..', 'backups');
  mkdirSync(dir, { recursive: true });
  console.log(`[restore] pulling ${latest} from ${remote}`);
  execFileSync('rclone', ['copy', `${remote}/${latest}`, dir, '--progress'], { stdio: 'inherit' });
  return join(dir, latest);
}

async function restore(filepath) {
  assertTool('mysql');
  if (!existsSync(filepath)) {
    console.error(`ABORT: file not found: ${filepath}`);
    process.exit(1);
  }

  console.log(`[restore] creating database "${targetDb}" on ${targetHost}:${targetPort} if absent`);
  execFileSync(
    'mysql',
    [
      `--host=${targetHost}`,
      `--port=${targetPort}`,
      `--user=${targetUser}`,
      '-e',
      `CREATE DATABASE IF NOT EXISTS \`${targetDb}\` CHARACTER SET utf8mb4;`,
    ],
    { env: { ...process.env, MYSQL_PWD: targetPassword }, stdio: 'inherit' }
  );

  console.log(`[restore] streaming ${filepath} into ${targetDb} ...`);
  return new Promise((resolvePromise, reject) => {
    const mysqlProc = spawn(
      'mysql',
      [`--host=${targetHost}`, `--port=${targetPort}`, `--user=${targetUser}`, targetDb],
      { env: { ...process.env, MYSQL_PWD: targetPassword }, stdio: ['pipe', 'inherit', 'inherit'] }
    );
    createReadStream(filepath).pipe(createGunzip()).pipe(mysqlProc.stdin);
    mysqlProc.on('error', reject);
    mysqlProc.on('close', (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`mysql restore exited ${code}`));
    });
  });
}

try {
  if (!file) file = await fetchLatestFromRemote();
  await restore(file);
  console.log(`[restore] done. "${targetDb}" now contains the restored data.`);
} catch (err) {
  console.error('[restore] FAILED:', err.message || err);
  process.exit(1);
}
