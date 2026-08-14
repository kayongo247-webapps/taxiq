# Deploy — TaxIQ Africa on Hostinger Cloud Startup

Date: 2026-08-10 · Phase 11. Written for hPanel's managed Node.js app flow —
there is no SSH, no PM2, no Nginx to hand-edit. If a step below says "not
confirmed," it means Hostinger's own documentation does not state it, and I am
not going to invent a capability. Ask-support questions are collected at the
end, not scattered through the steps.

**Before you start:** re-read `docs/ARCHITECTURE.md` §(d). Its unverified-items
table is reproduced and updated at the bottom of this document. Nothing below
papers over those gaps — where a step depends on an unverified item, it says so.

---

## 1. What "production-correct" means here (rule a) — already done

Verified by reading the files, not assumed:

| Item | State | Where |
|---|---|---|
| Start command | `"start": "next start"` (no `-p`, so it honours Hostinger's injected `PORT`) | `taxiq/package.json` |
| TypeScript checks | `typescript.ignoreBuildErrors: false` | `taxiq/next.config.mjs` |
| ESLint checks | `eslint.ignoreDuringBuilds: false` | `taxiq/next.config.mjs` |
| Source maps | `productionBrowserSourceMaps: false` | `taxiq/next.config.mjs` |
| Netlify plugin | Absent — never added back after Phase 1 removed it | `taxiq/package.json` |
| Node version pin | `"engines": { "node": "22.x" }` — matches every build/test run this project, and Hostinger offers 18.x/20.x/22.x/24.x | `taxiq/package.json`, `taxiq/.nvmrc` |
| Lockfile committed | `package-lock.json` is tracked (Phase 11 fixed a bug where it was gitignored — without it, hPanel's `npm install` re-resolves every `^`-ranged dependency fresh on each deploy, which is not the tree this app was ever built or tested against) | `taxiq/.gitignore`, `taxiq/package-lock.json` |
| Build-time version stamp | `scripts/write-build-info.mjs` runs as `predev`/`prebuild`, writes `src/generated/build-info.json` with the git short SHA (or a deterministic fallback if no `.git`). Read by `/healthz`. Build-time only, so it does not depend on the unverified runtime-disk question | `taxiq/scripts/write-build-info.mjs` |

Nothing else needed changing for this rule.

---

## 2. Connect the repo and deploy (rule b)

### 2.0 Prerequisite: push this repo to GitHub

**Local git is already set up** — this directory is a git repository with an
initial commit (`git log` shows it). What's not done yet is the GitHub side,
and that part needs your GitHub account, so it's yours to do:

```bash
# On github.com: New repository → name it (e.g. "taxiq") → do NOT initialize
# with a README, so the push below doesn't conflict with the existing commit.

git remote add origin https://github.com/<your-account>/taxiq.git
git branch -M main
git push -u origin main
```

Only once that push has succeeded does §2.1 step 2 below make sense to
attempt in hPanel, and only once that push exists does §4 (the GitHub Actions
nightly backup) have anywhere to run.

Before you push anywhere, it's worth a last look at `git log -p | grep -i
"password\|secret\|api_key"` (or a tool like gitleaks/trufflehog) — the
working tree was checked for secrets before the initial commit (nothing found
beyond one intentionally-public sandbox literal already gated by a production
safety check), but a second look before the first push costs nothing and
catches anything since.

### 2.1 Create the Node.js website entry

1. hPanel → **Websites** → **Add Website** → **Node.js**.
2. Choose **Connect a GitHub repository** (not ZIP upload — ZIP means re-uploading
   by hand on every change; GitHub connect gives you a redeploy button and a log).
   Authorize Hostinger's GitHub App if this is the first time, then pick the
   repository and branch (`main`) pushed in §2.0.
3. **Application root**: point it at the `taxiq/` subdirectory — the repo root
   is a monorepo containing `docs/`, `db/`, etc. alongside it; hPanel needs the
   directory that actually contains `package.json`.
4. **Node.js version**: select **22** from the dropdown, matching `engines.node`
   in `package.json`.
5. **Startup file**: leave as the default entry hPanel expects for `npm start`
   (it reads `package.json`'s `"start"` script — do not point it at a specific
   `.js` file).
6. **Install command**: `npm install` (default).
7. **Build command**: `npm run build` (default — this triggers Next.js's
   `prebuild` hook, which runs `write-build-info.mjs` automatically; nothing
   extra to configure).

Do not click Deploy yet — set environment variables first, since a first build
without `DB_*` set will still succeed (there's no DB call at build time in this
app) but the app will fail at runtime until they're set anyway. Setting them
first avoids a wasted first deploy.

### 2.2 Environment variables

hPanel → your site → **Node.js app** → **Settings & Redeploy** → **Environment
variables**. Add each one below. **Changes require a redeploy to take effect**
(confirmed in Hostinger's own docs).

Whether these are visible to the **build** step (`npm run build`) or only at
**runtime** (`next start`) is not stated anywhere in Hostinger's documentation
— see item 2 in the unverified list at the bottom. This app does not currently
rely on that answer either way: nothing in `src/` reads a `NEXT_PUBLIC_*`
variable (confirmed by grep — the old Supabase/Stripe/GA/AdSense keys that
used to be `NEXT_PUBLIC_*` were deleted in Phase 4, not replaced), so build-time
inlining is not a live risk for this deploy. Every variable below is read at
request time, server-side only.

| Variable | Purpose | Build-time or runtime | Required? |
|---|---|---|---|
| `DB_HOST` | MySQL host, e.g. `srv0000.hstgr.io` — from hPanel → Databases → MySQL Databases | Runtime | Yes |
| `DB_PORT` | MySQL port, normally `3306` | Runtime | Yes |
| `DB_NAME` | Database name, e.g. `u000000000_taxiq` | Runtime | Yes |
| `DB_USER` | Database user | Runtime | Yes |
| `DB_PASSWORD` | Database password | Runtime | Yes |
| `DB_POOL_SIZE` | Connection pool size — keep small (`5`); Hostinger-managed MySQL caps concurrent connections | Runtime | Recommended, defaults sanely if unset |
| `TRUSTED_PROXY_COUNT` | Set to `1`. Hostinger sits exactly one reverse proxy in front of the app; this is what the rate limiter uses to find the real client IP from `X-Forwarded-For` | Runtime | Yes |
| `APP_ORIGIN` | `https://taxiq.africa` (or `https://app.taxiq.africa`, whichever hostname is mapped — no trailing slash). **Fails closed**: every mutating request is refused if this is unset in production | Runtime | Yes |
| `AUTH_SESSION_TTL_DAYS` | Session lifetime, `30` | Runtime | Recommended |
| `AUTH_SCRYPT_N` / `AUTH_SCRYPT_R` / `AUTH_SCRYPT_P` | Password hashing cost. `32768` / `8` / `1` is the tested default (~32 MiB, ~50–100ms) | Runtime | Recommended |
| `AUTH_RATELIMIT_WINDOW_MIN` / `AUTH_RATELIMIT_EMAIL_MAX` / `AUTH_RATELIMIT_IP_MAX` | Login rate limiting, stored in MySQL so it survives redeploys | Runtime | Recommended |
| `AUTH_RESET_TTL_MIN` | Password reset link lifetime, `30` | Runtime | Recommended |
| `MAIL_TRANSPORT`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM` | Outbound mail for password resets. Set up a `no-reply@taxiq.africa` mailbox first: hPanel → **Emails** → **Email Accounts** → create it, then use its SMTP settings (`smtp.hostinger.com:465`, `MAIL_SECURE=true`) | Runtime | Required before go-live — see checklist |
| `AUTH_ALLOW_CONSOLE_MAIL` | Escape hatch: without `MAIL_*` set, reset links are written to the server log instead of emailed, and production refuses to do that unless this is explicitly `1`. **Do not set this in production** — it means reset links are readable by anyone with log access | Runtime | Leave unset |
| `TAXIQ_PAYMENTS_MODE` | `sandbox` until go-live, then `live`. Fails closed: only the literal string `live` activates the real provider | Runtime | Yes — **confirm `sandbox` before first deploy, flip to `live` only at go-live** (checklist item) |
| `TAXIQ_ALLOW_SANDBOX_IN_PROD` | Leave unset for the real production site. Only for a staging deploy that intentionally runs a production build against the fake payment provider | Runtime | Leave unset in production |
| `PAYPACK_BASE_URL` | `https://payments.paypack.rw/api` | Runtime | Required when `TAXIQ_PAYMENTS_MODE=live` |
| `PAYPACK_CLIENT_ID` | From the Paypack dashboard | Runtime | Required when live |
| `PAYPACK_CLIENT_SECRET` | Shown once at creation on the Paypack dashboard — copy it then, it cannot be re-viewed | Runtime | Required when live |
| `PAYPACK_WEBHOOK_SECRET` | HMAC key for verifying `x-paypack-signature` on incoming webhooks | Runtime | Required when live |
| `PAYPACK_WEBHOOK_MODE` | `Development` or `Production` — must match what's configured on the Paypack dashboard side, or callbacks silently don't fire | Runtime | Required when live |

Not needed: anything Supabase/Stripe/OpenAI/Gemini/Anthropic/Perplexity/GA/AdSense
— all removed in Phase 4, none referenced in `src/`. Do not re-add without a
consumer.

### 2.3 Domain and SSL

1. hPanel → **Websites** → your site → **Domains** → map `taxiq.africa` (and
   `www.taxiq.africa` if used) to this website entry. If the domain's
   nameservers already point at Hostinger, this is usually automatic; otherwise
   update the DNS A/CNAME records at your registrar to what hPanel shows.
2. hPanel → **SSL** → enable **Let's Encrypt** (or Hostinger's included free
   SSL) for `taxiq.africa`. Wait for the certificate to issue — this can take a
   few minutes after DNS propagates.
3. Force HTTPS: hPanel's SSL panel usually has an "force HTTPS" toggle; enable
   it so `http://` requests redirect.

### 2.4 Deploy

1. Click **Deploy** (or **Save & Deploy**) on the Node.js app page.
2. Watch the deployment log in hPanel (**Node.js app** → the log panel, or
   **Deployments** tab depending on hPanel version).

**Redeploying a later change**: `git push` to the connected branch, then click
**Redeploy** in hPanel (or enable auto-deploy-on-push if hPanel offers it).
No re-zipping, no manual re-upload — this is the whole point of the GitHub
connection over a ZIP upload.

**What a successful log looks like**, roughly:

```
Cloning repository...
Installing dependencies...
  npm install
  added 700 packages in 25s
Running build command...
  npm run build
  > taxiq@0.1.0 prebuild
  > node scripts/write-build-info.mjs
  [build-info] wrote src/generated/build-info.json (version=a1b2c3d, source=git)
  > taxiq@0.1.0 build
  > next build
  ▲ Next.js 15.x
  Creating an optimized production build ...
  ✓ Compiled successfully
  ✓ Linting and checking validity of types
  ✓ Generating static pages (XX/XX)
  Route (app)                              Size     First Load JS
  ...
Starting application...
  npm start
  > taxiq@0.1.0 start
  > next start
  ▲ Next.js 15.x
  - Local:  http://localhost:3000
  ✓ Ready in ...ms
Application is running.
```

### 2.5 The three most likely failure messages, and their fixes

| Log message (approximate) | Cause | Fix |
|---|---|---|
| `Module not found: Can't resolve 'X'` or `npm ERR! missing script` during install/build | `package-lock.json` out of sync with `package.json`, or the **application root** was set to the repo root instead of `taxiq/` | Confirm the app root points at the directory containing this `package.json`. Locally run `npm install` and commit the resulting lockfile if it changed |
| `Type error: ...` or `Failed to compile` during `next build` | A real TypeScript or ESLint error — these are enabled (§1), so the build fails loudly instead of shipping broken code silently | Fix the type/lint error locally (`cd taxiq && npm run build`), commit, push, redeploy. Do not disable the checks to unblock a deploy |
| App builds but the site shows a 502/503, or the log shows the app exiting immediately after "Starting application..." | Almost always a missing/wrong required env var — most commonly `DB_HOST`/`DB_PASSWORD` wrong, or `APP_ORIGIN` unset (the app refuses mutating requests without it, and some code paths read it at startup) | Check the env var table in §2.2 against what's actually set in hPanel. Fix, save, redeploy (env var changes require a redeploy to take effect) |

If the log shows something not covered above, hPanel's failure-message guide
is the next place to check: <https://www.hostinger.com/support/fix-failed-to-build-application-error-hostinger-node-js/>.

---

## 3. Database migrations without a shell (rule c)

This was already decided in `db/scripts/migrate.mjs`'s own header comment, not
re-decided here: an admin route that can execute DDL is a permanent
remote-code-execution surface guarding something run a handful of times a
year — not worth it. Instead, `migrate.mjs` runs **locally**, from a machine
with Node and `mysql2` installed, over Hostinger's remote MySQL access.

### 3.1 Create the database, then enable remote access (one-time)

0. **Create the database first, if it doesn't exist yet.** hPanel →
   **Databases** → **MySQL Databases** → create a new database and a new user
   (Hostinger auto-prefixes both with your account ID, e.g. `u000000000_taxiq`
   / `u000000000_taxiq`), set a password, and grant that user full privileges
   on that database. This is what `DB_NAME`, `DB_USER`, and the value you set
   for `DB_PASSWORD` in §2.2 actually refer to — nothing later in this
   document creates them for you.
1. hPanel → **Databases** → **Remote MySQL** → add your current IP address (or
   a range, if your IP changes). Hostinger-managed MySQL is not open to the
   internet by default — this step is what makes `migrate.mjs` reachable at
   all from outside Hostinger's network.
2. Note the **hostname** shown there (e.g. `srv0000.hstgr.io`) — this is
   `DB_HOST` for both `.env.example` and the migration commands below. It is
   usually different from `localhost`, which only works from inside Hostinger.

### 3.2 Take a dump FIRST, always

Never run a migration against a database you have not just backed up. Use the
same script that powers the nightly backup (§4), pointed at the **real**
production credentials, with `--local-only` so nothing uploads yet:

```bash
DB_HOST=srv0000.hstgr.io DB_PORT=3306 DB_NAME=u000000000_taxiq \
DB_USER=u000000000_taxiq DB_PASSWORD='...' \
node db/scripts/backup-db.mjs --local-only
```

Confirm it printed `[backup] dump complete: ... (NNN KB)` with a non-trivial
size before proceeding — a suspiciously small dump (<200 bytes) is already
refused by the script itself, but eyeball the KB figure regardless.

### 3.3 Run the migration

```bash
# See what's pending, without applying anything:
DB_HOST=srv0000.hstgr.io DB_PORT=3306 DB_NAME=u000000000_taxiq \
DB_USER=u000000000_taxiq DB_PASSWORD='...' \
node db/scripts/migrate.mjs --status

# Apply:
DB_HOST=srv0000.hstgr.io DB_PORT=3306 DB_NAME=u000000000_taxiq \
DB_USER=u000000000_taxiq DB_PASSWORD='...' \
node db/scripts/migrate.mjs
```

`migrate.mjs` is forward-only and tracks applied migrations by content hash
(`schema_migrations` table) — it will not re-run something already applied,
and `--dry-run` shows what it would do without touching the database.

### 3.4 After migrating

Redeploy the app in hPanel if the migration changed anything the running
Node process caches assumptions about (new columns a query relies on, etc.) —
in practice, the connection pool reconnects per-query, so a plain schema
addition does not usually require a redeploy, but do it anyway for anything
non-trivial to be safe.

---

## 4. Backups (rule d)

**"Hostinger's daily backups are necessary but not sufficient — a backup that
lives only with the host is not a backup."** So there are two independent
copies: Hostinger's own daily backup (already included on Cloud Startup, no
setup needed), and a second, off-platform logical dump this project controls
end to end.

### 4.1 What runs, and where

`db/scripts/backup-db.mjs`: `mysqldump --single-transaction --routines
--triggers --events --set-gtid-purged=OFF`, gzipped, uploaded via `rclone` to
a Backblaze B2 bucket, with objects older than 14 days pruned automatically.
A failed upload is a failed run — it exits non-zero rather than silently
leaving only a local copy.

**This does not run on Hostinger.** Cloud Startup gives no confirmed way to
run an arbitrary scheduled script (see the unverified list, item 7). It runs
as a **nightly GitHub Actions workflow** (`.github/workflows/backup.yml`),
which installs `mysql-client` and `rclone` fresh on a clean runner every
night and reaches Hostinger's MySQL over the same remote-MySQL access set up
in §3.1. If Hostinger support later confirms a Cron Jobs feature that can run
an arbitrary Node script with its own dependencies, point it at the same
script instead — `backup-db.mjs` does not care who invokes it.

### 4.2 One-time setup

1. **Backblaze B2**: create a bucket (e.g. `taxiq-backups`), create an
   application key scoped to just that bucket, note the `keyID` and
   `applicationKey`.
2. **GitHub repo secrets** (Settings → Secrets and variables → Actions):
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` — the same
     production values as §2.2, entered separately here (GitHub Actions
     cannot read hPanel's env vars)
   - `BACKUP_RCLONE_REMOTE` — `b2:taxiq-backups/mysql`
   - `B2_ACCOUNT_ID`, `B2_APPLICATION_KEY` — the B2 key from step 1
   - `NTFY_TOPIC_URL` — e.g. `https://ntfy.sh/taxiq-alerts-<random-suffix>`
     (pick a random, hard-to-guess topic name — ntfy.sh topics are public by
     default)
3. Add remote MySQL access for **GitHub Actions' IP ranges** in hPanel (§3.1)
   — GitHub-hosted runners use rotating IPs from published ranges, not one
   fixed address; check whether hPanel's Remote MySQL allowlist accepts a
   CIDR range or requires a specific IP, since this affects whether the
   workflow can reach the database at all. **This is unverified against
   Hostinger's actual UI — check hPanel directly before relying on it**, and
   see the ask-support list if it does not accept ranges.

### 4.3 Retention

14 days, enforced by `rclone delete --min-age 14d` after each successful
upload (`BACKUP_RETENTION_DAYS` env var, default 14).

### 4.4 The restore drill — proof, not assertion

**"A backup is not verified until it has been restored."** This was actually
done once already, locally, as part of Phase 11 — not merely described:

1. Dumped a real database (55 tables) with the exact command
   `backup-db.mjs` runs, producing a 56 KB gzipped file.
2. Restored it into a **separate** scratch database using
   `restore-db.mjs`'s logic (`CREATE DATABASE IF NOT EXISTS`, then stream
   `gunzip | mysql`).
3. Confirmed table count matched exactly (55/55) and spot-checked row counts
   on three tables matched exactly (`app_users` 8/8, `articles` 6/6,
   `tax_rates` 52/52).
4. Pointed the running Next.js dev server's `DB_NAME` at the restored
   database and confirmed `/healthz` returned `{"ok":true,"db":"up",...}` and
   `/articles` rendered all 6 real articles — i.e. the **application**, not
   just the database client, works against the restored data.
5. Reverted the app back to the original database and dropped the scratch one.

**Gap to close before go-live**: the above proved the mechanism against a
local Docker MySQL instance, because this environment has no native
`mysqldump`/`mysql`/`rclone` on PATH. It did **not** yet prove the same drill
against Hostinger's actual remote MySQL and a real Backblaze B2 upload/
download round-trip. Before launch, repeat §4.4 for real:

```bash
# 1. Take a real dump from Hostinger's remote MySQL (§3.1 access required):
node db/scripts/backup-db.mjs   # full run: dumps, uploads to B2, prunes >14d

# 2. Restore the just-uploaded copy into a throwaway database (anywhere —
#    another Hostinger MySQL database, or a local MySQL instance):
node db/scripts/restore-db.mjs \
  --target-host <host> --target-port 3306 \
  --target-db taxiq_restore_drill --target-user <user> --target-password '...'
  # (omit --file: it pulls the newest object from BACKUP_RCLONE_REMOTE)

# 3. Point a local `next start` at that restored database and confirm
#    /healthz and a real page render, exactly as done in step 4 above.
```

Repeat this monthly (a recurring reminder, not automated — automating the
*verification* of a backup system risks the same blind spot as the backup
itself: a check that always reports success without anyone looking).

---

## 5. Monitoring (rule e)

### 5.1 `/healthz`

Already built: `taxiq/src/app/healthz/route.ts`. Contract:

```json
{ "ok": true, "db": "up", "version": "a1b2c3d", "rates": "RW-2026.1" }
```

Returns **503** with `"ok": false, "db": "down"` if the database check fails
— live-verified both ways during Phase 11 (200 when up, 503 when the database
was unreachable, recovering correctly once it came back).

`rates` reads the currently-active `tax_rate_sets.version` row, not a hardcoded
string — if the rate set is ever repointed without a code change, `/healthz`
reflects it.

### 5.2 External uptime check

Not yet configured against the live domain (cannot be, before `taxiq.africa`
resolves to the deployed app). At go-live:

1. Sign up for an uptime monitor (UptimeRobot's free tier is sufficient — 5
   minute checks — or any equivalent).
2. Add an HTTP(S) monitor for `https://taxiq.africa/healthz`.
3. Configure it to alert on **non-200 status**, not just "down" — a 503 with
   the server still responding needs to be caught, and a plain up/down check
   might not distinguish "server unreachable" from "server up but returned an
   error".
4. Point alerting at either:
   - **Email** — whatever address should receive downtime pages, or
   - **ntfy.sh** — reuse the same topic from §4.2's backup-failure alerts
     (`NTFY_TOPIC_URL`), or a separate one if you want backup failures and
     uptime failures distinguishable at a glance.

### 5.3 Request logging

Where to read logs in hPanel: **Node.js app** → the log panel shown during
deploy also shows **runtime** stdout/stderr once the app is running (Next.js's
own request log — `GET /path 200 in Nms` — appears there by default, no extra
config needed). Whether hPanel **retains** these logs past the current session
or rotates/discards them, and for how long, **is not stated in Hostinger's
documentation** — see the unverified list. Do not assume request logs are
queryable after a redeploy; the GitHub Actions backup workflow's own run logs
(kept by GitHub, not Hostinger, for 90 days by default) are a more durable
place to look for anything backup-related.

---

## 6. Redeploy safety (rule f)

### 6.1 In-flight requests during a redeploy

**Not confirmed zero-downtime.** Hostinger's redeploy documentation describes
the mechanics (rebuild from source, `node_modules` reinstalled, restart) but
does not state whether the previous process keeps serving traffic until the
new one is ready, or whether there is a gap. Treat every redeploy as a
**maintenance window**, not a guaranteed-seamless swap, until confirmed
otherwise (ask-support question 7 below).

**Maintenance-window procedure** (until zero-downtime is confirmed):

1. Deploy during low-traffic hours where possible.
2. Before deploying a change that touches payment or session logic
   specifically, consider a brief banner or scheduled-maintenance note if the
   user base is large enough to notice a blip — not required for routine
   content/UI deploys.
3. After deploying, immediately check `/healthz` (§5.1) and load the homepage
   manually before considering the deploy done.

### 6.2 Payment webhook idempotency across a deploy

**Confirmed safe.** The webhook handler's duplicate-event protection is a
`UNIQUE (provider, provider_event_id)` constraint at the database level, not
an in-memory dedup set — so a webhook retry that arrives on one side of a
redeploy (processed by the old process) and again on the other side
(processed by the new process) is caught identically either way: the second
insert violates the unique constraint and the handler treats it as an
already-processed duplicate. This was built and tested in the payments phase
(`docs/PAYMENTS.md`), not newly asserted here.

The one thing this does **not** cover: a webhook that arrives in the narrow
gap where the old process has stopped and the new one has not started yet (if
such a gap exists — see §6.1). Paypack retries webhooks on failure, so a
dropped delivery during that gap is not silent data loss, only a delay until
the next retry.

---

## 7. Pre-launch checklist (rule g)

- [ ] All required env vars set in hPanel (§2.2) — `DB_*`, `TRUSTED_PROXY_COUNT`, `APP_ORIGIN`, `MAIL_*`
- [ ] Migrations applied to production database (§3), **preceded by a dump** (§3.2)
- [ ] SSL certificate issued and valid for `taxiq.africa`, HTTPS forced (§2.3)
- [ ] Sitemap reachable at `https://taxiq.africa/sitemap.xml` (built in Phase 10 — confirm it resolves post-deploy, since it wasn't checked against the live domain before now)
- [ ] `/healthz` returns `200 {"ok":true,...}` against the live domain
- [ ] Off-platform backup has been taken **and restored** against real Hostinger remote MySQL + real B2 (§4.4's "gap to close" — the local Docker rehearsal is not sufficient on its own for go-live)
- [ ] `TAXIQ_PAYMENTS_MODE=sandbox` confirmed OFF (set to `live`) with real `PAYPACK_*` credentials, only once payments are actually meant to go live — verify by checking the env var in hPanel directly, not by assuming a redeploy picked it up
- [ ] Demo/seed accounts (`db/scripts/seed-demo-users.mjs` output, if run against production) removed, or clearly labelled as demo in the UI if intentionally kept
- [ ] Answer correctness (`is_correct` and equivalent fields) confirmed absent from the client bundle — see §7.1
- [ ] External uptime monitor configured against `https://taxiq.africa/healthz` with alerting (§5.2)
- [ ] `MAIL_*` configured so password resets actually email instead of logging (§2.2) — `AUTH_ALLOW_CONSOLE_MAIL` must be unset

### 7.1 Verifying answer correctness is absent from the client bundle

This is a grep against the **built output**, not an assertion. After a
production build (`cd taxiq && npm run build`):

```bash
grep -rl "is_correct\|correctIndex\|correctOptionId" taxiq/.next/static/ 2>/dev/null
```

Expected result: **no output** (empty = pass). If this ever prints a file,
that is a live leak of exam answers to every unauthenticated visitor and
blocks launch until fixed — the question-serving route must strip the
correctness field server-side before the response reaches any client code
(D9 in `docs/ARCHITECTURE.md`; the fix that made this grep pass was done in
an earlier phase, this is the re-check before go-live, not the fix itself).

---

## 8. Unverified items — carried forward from Phase 1, plus new ones

Everything below is still genuinely unknown, not assumed. Ask Hostinger
support the exact questions listed; do not treat any answer here as settled
until support confirms it in writing.

| # | Item | Status | Why it matters here |
|---|---|---|---|
| 1 | Does the runtime filesystem persist across a redeploy? | **UNVERIFIED** | Governs whether any future feature can safely write to local disk. This deploy does not depend on the answer — Phase 7's document generation deliberately regenerates on demand rather than persisting to disk, and `build-info.json` is written at build time only |
| 2 | Are env vars available at `npm run build` time, or runtime only? | **INFERRED, not confirmed** | Low risk for this app specifically (no `NEXT_PUBLIC_*` vars consumed anywhere in `src/`), but would matter for any future client-exposed config |
| 3 | Actual plan resources (RAM/cores) | **APPROXIMATE** — sources conflict between "4GB/4 cores/100 sites" and "3GB/2 cores/50 sites/5 web apps" | Affects how much headroom the build step has |
| 4 | Build memory or time limit | **UNVERIFIED** | No stated cap found. Only knowable by watching a real build in hPanel's log |
| 5 | Entry-process / concurrent-request limit (brief states "40") | **UNVERIFIED** | Not found in Hostinger's published Cloud Startup limits |
| 6 | Request timeout in front of the Node app | **UNVERIFIED** | Matters for any slow route (bulk imports, large PDF generation) |
| 7 | Does Cloud Startup expose a Cron Jobs feature that can run an arbitrary Node script with its own dependencies? | **UNVERIFIED — new in Phase 11** | If yes, the nightly backup (§4.1) could run natively on Hostinger instead of GitHub Actions. Not required — GitHub Actions works today — but worth knowing |
| 8 | Is a redeploy zero-downtime, or is there a gap where the app is unreachable? | **UNVERIFIED — new in Phase 11** | Directly shapes whether §6.1's maintenance-window caution is necessary or overcautious |
| 9 | Does the Remote MySQL allowlist (§3.1, §4.2) accept CIDR ranges, or only single IPs? | **UNVERIFIED — new in Phase 11** | GitHub Actions runners don't have one fixed IP; if only single IPs are accepted, the nightly backup workflow cannot reach the database at all and needs a different approach (self-hosted runner, or a Hostinger-native cron if #7 turns out to exist) |
| 10 | How long does hPanel retain the Node.js app's runtime log output? | **UNVERIFIED — new in Phase 11** | Affects whether request logs (§5.3) are useful for anything beyond the current session |

### Exact questions to ask Hostinger support

1. "On Cloud Startup, when I redeploy a Node.js app, are files written by the
   application at runtime inside the app directory preserved, or is the
   directory replaced from the build? Is the app directory writable at
   runtime at all?"
2. "Are environment variables set in hPanel available during the build step
   (`npm run build`), or only at runtime?"
3. "Is there a memory limit or a time limit on the build step for a Node.js
   app? If `next build` exceeds it, what is the error, and can I raise it via
   `NODE_OPTIONS=--max-old-space-size`?"
4. "What is the entry-process / concurrent-request limit on Cloud Startup for
   a Node.js app?"
5. "Is there a request timeout in front of the Node.js app? If so, how long?"
6. "Does Cloud Startup support scheduled Cron Jobs that can run an arbitrary
   Node.js script with its own npm dependencies? If so, how is it configured?"
7. "When a Node.js app is redeployed, is the previous version still serving
   traffic until the new one is ready, or is there a window where the site is
   unreachable?"
8. "Does the Remote MySQL access allowlist accept CIDR ranges, or only
   individual IP addresses? GitHub Actions' hosted runners use rotating IPs
   from a published range, not a single fixed address."
9. "How long are a Node.js app's runtime logs retained in hPanel, and is
   there a way to export or query them after a redeploy?"
