#!/usr/bin/env node
/**
 * Writes src/generated/build-info.json — read by /healthz at runtime.
 *
 * Runs as an npm `prebuild` hook (npm auto-runs a script named `prebuild`
 * before `build`, no wiring needed beyond the script existing). hPanel's
 * GitHub-connect deploy clones the repo before running `npm install && npm
 * run build`, so `.git` is present at build time — but ARCHITECTURE.md never
 * verified that claim against Hostinger's docs, only inferred it, and a ZIP
 * upload deploy has no `.git` at all. So: try git, fall back to a content
 * hash that is at least DIFFERENT every build, never fail the build over it.
 *
 * Deliberately build-time-only. Runtime filesystem persistence across a
 * redeploy is UNVERIFIED per ARCHITECTURE.md — this file is written once
 * during `npm run build` and shipped as part of the build output, the same
 * category as any other bundled asset, so it does not depend on that unknown
 * at all.
 */
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '..', 'src', 'generated');
const OUT_FILE = join(OUT_DIR, 'build-info.json');

function gitSha() {
  try {
    return execSync('git rev-parse --short=10 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return null;
  }
}

function fallbackId() {
  // Not a real version identifier — just proof-of-redeploy when git is
  // unavailable (ZIP-upload deploys): a hash of the current time, so
  // distinct builds get distinct values without claiming to be a commit.
  const h = createHash('sha256').update(String(Date.now())).digest('hex').slice(0, 10);
  return `nogit-${h}`;
}

const sha = gitSha();
const info = {
  version: sha ?? fallbackId(),
  source: sha ? 'git' : 'fallback-no-git',
  builtAt: new Date().toISOString(),
};

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT_FILE, JSON.stringify(info, null, 2) + '\n');
console.log(`[build-info] wrote ${OUT_FILE}:`, info);
