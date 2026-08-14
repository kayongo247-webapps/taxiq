#!/usr/bin/env node
/**
 * Logical backup: mysqldump over remote MySQL, gzipped, uploaded off-platform,
 * with 14-day rotation. Hostinger's daily backups are necessary but not
 * sufficient (docs/DEPLOY.md §Backups explains why) — this is the second,
 * independent copy.
 *
 * WHERE THIS RUNS: not on Hostinger. Hostinger Cloud Startup gives no
 * confirmed way to run an arbitrary scheduled script (see docs/DEPLOY.md's
 * unverified-items list) — this runs from a machine with `mysqldump` and
 * `rclone` on PATH and reaches Hostinger's MySQL over its documented remote-
 * MySQL access (CLAUDE.md: "MySQL is Hostinger-managed — phpMyAdmin + remote
 * MySQL"). The recommended runner is the scheduled GitHub Actions workflow
 * at .github/workflows/backup.yml, which installs both tools fresh on a
 * clean runner every night — see that file.
 *
 * REQUIRED ENV VARS (same names as db/scripts/migrate.mjs, for one mental
 * model across both scripts):
 *   DB_HOST DB_PORT DB_NAME DB_USER DB_PASSWORD
 * REQUIRED FOR THE UPLOAD STEP (rclone remote, pre-configured — see DEPLOY.md
 * for the one-time `rclone config` walkthrough for a Backblaze B2 remote):
 *   BACKUP_RCLONE_REMOTE   e.g. "b2:taxiq-backups/mysql"
 * OPTIONAL:
 *   BACKUP_DIR             local staging dir, default ./backups (gitignored)
 *   BACKUP_RETENTION_DAYS  default 14
 *
 * Usage:
 *   node db/scripts/backup-db.mjs              # dump, upload, prune >14d
 *   node db/scripts/backup-db.mjs --dry-run     # dump only, no upload/prune
 *   node db/scripts/backup-db.mjs --local-only  # dump + local prune, skip upload
 *
 * A failed upload is a FAILED run, not a partial success — exits non-zero.
 * "A backup that lives only with the host is not a backup" applies equally
 * to a backup that lives only on the machine that dumped it.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync, createWriteStream } from 'node:fs';
import { createGzip } from 'node:zlib';
import { spawn } from 'node:child_process';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has('--dry-run');
const LOCAL_ONLY = args.has('--local-only');

const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}`);
  process.exit(1);
}
if (!DRY_RUN && !LOCAL_ONLY && !process.env.BACKUP_RCLONE_REMOTE) {
  console.error(
    'BACKUP_RCLONE_REMOTE is not set. Set it, or run with --dry-run / --local-only.'
  );
  process.exit(1);
}

const DB_HOST = process.env.DB_HOST;
const DB_PORT = process.env.DB_PORT || '3306';
const DB_NAME = process.env.DB_NAME;
const DB_USER = process.env.DB_USER;
const DB_PASSWORD = process.env.DB_PASSWORD;
const BACKUP_DIR = resolve(process.env.BACKUP_DIR || join(__dirname, '..', '..', 'backups'));
const RETENTION_DAYS = Number(process.env.BACKUP_RETENTION_DAYS || 14);
const REMOTE = process.env.BACKUP_RCLONE_REMOTE;

mkdirSync(BACKUP_DIR, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const filename = `taxiq-${DB_NAME}-${stamp}.sql.gz`;
const filepath = join(BACKUP_DIR, filename);

function assertTool(bin) {
  try {
    execFileSync(bin, ['--version'], { stdio: 'ignore' });
  } catch {
    console.error(`ABORT: "${bin}" is not on PATH. Install it before running this script.`);
    process.exit(1);
  }
}

async function dump() {
  assertTool('mysqldump');
  console.log(`[backup] dumping ${DB_NAME}@${DB_HOST}:${DB_PORT} -> ${filepath}`);

  return new Promise((resolvePromise, reject) => {
    const dumpProc = spawn(
      'mysqldump',
      [
        `--host=${DB_HOST}`,
        `--port=${DB_PORT}`,
        `--user=${DB_USER}`,
        // --single-transaction: consistent InnoDB snapshot, no table locks —
        // safe to run against a live database with real traffic on it.
        '--single-transaction',
        '--routines',
        '--triggers',
        '--events',
        // GTID metadata differs between Hostinger's server and a scratch
        // restore target; omitting it is what makes the dump portable.
        '--set-gtid-purged=OFF',
        '--default-character-set=utf8mb4',
        DB_NAME,
      ],
      {
        env: { ...process.env, MYSQL_PWD: DB_PASSWORD },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    let stderr = '';
    dumpProc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    const out = createWriteStream(filepath);
    const gzip = createGzip({ level: 9 });
    dumpProc.stdout.pipe(gzip).pipe(out);

    dumpProc.on('error', reject);
    out.on('error', reject);
    out.on('finish', () => {
      if (dumpProc.exitCode === 0 || dumpProc.exitCode === null) {
        resolvePromise();
      }
    });
    dumpProc.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`mysqldump exited ${code}\n${stderr}`));
      }
    });
  });
}

function uploadAndPrune() {
  assertTool('rclone');
  console.log(`[backup] uploading to ${REMOTE}`);
  execFileSync('rclone', ['copy', filepath, REMOTE, '--progress'], { stdio: 'inherit' });

  console.log(`[backup] pruning remote copies older than ${RETENTION_DAYS} days`);
  execFileSync(
    'rclone',
    ['delete', REMOTE, '--min-age', `${RETENTION_DAYS}d`, '--include', 'taxiq-*.sql.gz'],
    { stdio: 'inherit' }
  );
}

function pruneLocal() {
  const cutoff = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  for (const f of readdirSync(BACKUP_DIR)) {
    if (!f.startsWith('taxiq-') || !f.endsWith('.sql.gz')) continue;
    const p = join(BACKUP_DIR, f);
    if (statSync(p).mtimeMs < cutoff) {
      unlinkSync(p);
      console.log(`[backup] pruned local ${f}`);
    }
  }
}

try {
  await dump();
  const size = statSync(filepath).size;
  console.log(`[backup] dump complete: ${filepath} (${(size / 1024).toFixed(0)} KB)`);

  if (size < 200) {
    // An essentially-empty gzip stream (header only) means mysqldump produced
    // nothing — a schema-only or connection-refused dump masquerading as
    // success. Treat it as a failure rather than upload garbage.
    throw new Error(`Dump suspiciously small (${size} bytes) — refusing to upload. Check DB connectivity.`);
  }

  if (!DRY_RUN && !LOCAL_ONLY) {
    uploadAndPrune();
  } else {
    console.log(`[backup] skipping upload (${DRY_RUN ? '--dry-run' : '--local-only'})`);
  }
  pruneLocal();

  console.log('[backup] done.');
} catch (err) {
  console.error('[backup] FAILED:', err.message || err);
  process.exit(1);
}
