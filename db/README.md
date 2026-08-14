# TaxIQ Africa — database

Canonical MySQL schema, forward-only migrations, and import verification.

- `migrations/` — executable source of truth, applied in filename order
- `schema.sql` — generated readable snapshot; never applied directly
- `scripts/` — migration runner, verifier, tools-seed generator

**Requires MySQL 8.0+.** The schema uses `utf8mb4_0900_ai_ci`, which does not
exist in MariaDB or MySQL 5.7. Confirm before first deploy:

```sql
SELECT VERSION();
```

If Hostinger turns out to be MariaDB, the fix is a global find-replace of the
collation to `utf8mb4_unicode_ci` across `migrations/` — but do it *before* the
first apply, never after.

---

## Environment variables

The app and these scripts read the same five names. Set them in **hPanel →
Node.js app → Settings & Redeploy → Environment variables**. Changes require a
redeploy.

| Variable | Example | Notes |
|---|---|---|
| `DB_HOST` | `srv1234.hstgr.io` | From hPanel → Databases → Remote MySQL |
| `DB_PORT` | `3306` | Defaults to 3306 if unset |
| `DB_NAME` | `u123456789_taxiq` | Hostinger prefixes with your account id |
| `DB_USER` | `u123456789_taxiq` | |
| `DB_PASSWORD` | — | Never committed. hPanel only |

Locally, keep them in an untracked `db/.env` and export before running:

```bash
set -a && . ./db/.env && set +a
```

`.env` is gitignored at the repo root. Never commit credentials.

---

## Connecting from your machine

Hostinger Cloud Startup gives no SSH, so migrations run from your laptop over
remote MySQL rather than on the server.

1. hPanel → **Databases → Remote MySQL**
2. Add your current public IP (or tick *Any host* only briefly, then remove it)
3. Test:

```bash
mysql -h "$DB_HOST" -P "${DB_PORT:-3306}" -u "$DB_USER" -p "$DB_NAME" -e "SELECT VERSION();"
```

Remove the IP allowance when you are done. Leaving remote MySQL open to any host
is the database equivalent of the public web root the audit already flagged.

---

## Running migrations

```bash
cd db && npm install
```

```bash
npm run migrate:status
```

```bash
npm run migrate
```

- Forward-only. Numbered files apply once, in order, and are recorded in
  `schema_migrations` with a SHA-256 of their contents.
- **Editing an applied migration is refused.** The runner compares checksums and
  aborts on drift. To change something already applied, add a new migration.
- A failed migration is not recorded, so re-running retries it cleanly. MySQL
  auto-commits DDL, so a file that fails halfway leaves the statements before
  the failure in place — keep each migration small and re-runnable.
- `npm run migrate:dry` lists what would run without touching anything.

### Why a script and not an admin route

Hostinger offers no shell, so the alternative was an authenticated HTTP endpoint
that runs migrations in-process. That endpoint would be a permanent
remote-code-execution surface guarding an operation performed a few times a
year. Remote MySQL is gated per-IP in hPanel and leaves nothing exposed in the
deployed app.

### Numbering

`001`–`011` build structure; `012`–`014` seed reference data. Keep new
migrations sequential and never renumber an applied file.

---

## Importing the question bank

**Current bank size: 26 items** — 23 MCQs (`docs/taxiq_pilot_seed.sql`), 2 ethics
scenarios, and 1 journal case (migration `016`). There is no 785-question seed:
it existed only in the retired deploy repo, which is out of scope. Treat 26 as
the real number until new content is authored and CPA-reviewed.

Question seeds are bulk data, not migrations, so they are applied directly:

```bash
mysql -h "$DB_HOST" -P "${DB_PORT:-3306}" -u "$DB_USER" -p "$DB_NAME" --default-character-set=utf8mb4 < taxiq_cpa_question_seed.sql
```

> **The seeds insert via `INSERT ... SELECT ... JOIN paper_areas ...`.** If a
> `paper_area` code does not resolve, the SELECT returns no rows and the INSERT
> is a **silent no-op** — no error, no row. Migration `012` seeds the six ICPAR
> paper areas the pilot needs; the 785-seed references others whose codes are not
> yet known here. Always confirm with a count, never by absence of an error.

Then verify:

```bash
cd db && npm run verify -- --questions=23
```

`--questions` is the expected `question_bank` total (default 23). Raise it as
content lands — a bank of 400 MCQs is `--questions=400`.

### Import performance over remote MySQL

Measured: an 800-question seed (4,802 statements, 1.05 MB, same
`INSERT...SELECT` + `LAST_INSERT_ID()` shape as the pilot) imports in **6.2
seconds** against a local MySQL 8.

**Hostinger's 30-minute limit is a per-query timeout, and a bulk seed is
thousands of short queries — it will not trigger.** The real constraint is
round-trip latency: the `mysql` client sends statements one at a time, so over a
WAN link 4,802 statements cost roughly `4,802 × RTT` — about 8 minutes at 100 ms,
16 at 200 ms. `wait_timeout` is 8 hours, so that is survivable but slow.

The reason to chunk is **resumability, not the timeout**. Seed files wrap
everything in a single `START TRANSACTION … COMMIT`, so one dropped connection
at statement 4,000 rolls back all of it. For anything over ~200 questions,
either:

- import through **phpMyAdmin**, which runs server-side with no per-statement
  round trip, or
- split into ~200-question files (`001_batch.sql`, `002_batch.sql`, …) so a
  failure costs one batch instead of the whole run.

Always confirm with counts afterwards — a rolled-back transaction leaves no
error behind in the file.

### Full-text search scope

The `FULLTEXT` index covers `question_bank(question_text, explanation_text)`
**only** — not `question_options.option_text`. A term that appears solely in an
answer option returns no match. Verified: searching `EBM` returns 0 rows even
though one question carries an EBM option.

---

## Non-MCQ item types

Not every bank item is a 4-option MCQ, so three item types live outside
`question_bank`:

| Type | Tables | Seeded |
|---|---|---|
| Branching ethics scenario | `scenarios`, `scenario_decision_points`, `scenario_decision_options` | `ETH-SCN-0024`, `ETH-SCN-0025` |
| Double-entry journal case | `journal_cases`, `journal_case_transactions`, `journal_case_entries` | `SIM-CASE-0026` |

Regenerate the seed from the source JSON after editing it:

```bash
cd db && npm run generate:pilot-items
```

The generator refuses to emit anything if the source fails integrity checks —
an out-of-range `best` index, an entry posting to both or neither side, a
non-integer amount, or a journal that does not balance.

### Two things to know

**Answer keys.** `scenario_decision_options.is_best` is subject to the same rule
as `question_options.is_correct`: never returned to an unauthenticated request,
never in a static bundle, never in `localStorage` / IndexedDB / a service-worker
cache.

**`SIM-CASE-0026` totals.** The source JSON labels `9,980,000` as
`expected_trial_balance`, but that figure is the sum of *journal postings*. The
netted trial balance is **7,180,000** — account `1002` nets to DR 3,200,000
after two credits. Both balance, so neither is arithmetically wrong, but grading
a student's trial balance against 9,980,000 would mark a correct answer wrong.
The column is named `expected_journal_total_*` for what it actually holds, and
the real trial balance is derived from `journal_case_entries` rather than stored:

```sql
SELECT e.account_code,
       SUM(COALESCE(e.dr_rwf,0) - COALESCE(e.cr_rwf,0)) AS net
FROM journal_case_entries e
JOIN journal_case_transactions t ON t.id = e.transaction_id
JOIN journal_cases jc ON jc.id = t.case_id
WHERE jc.code = 'SIM-CASE-0026'
GROUP BY e.account_code;
```

### Pending: chart of accounts

`journal_case_entries.account_code` is a plain `VARCHAR(16)` with **no foreign
key**. The 1001–5600 chart of accounts is not in this repo, and inventing
account names would be worse than a missing join. When the CoA arrives, add a
`chart_of_accounts` table and the FK in a new migration.

---

## Backups — take one before every destructive step

### Dump via phpMyAdmin

1. hPanel → **Databases → phpMyAdmin**, select the database
2. **Export** tab → *Custom*
3. Format **SQL**; under *Output* tick **Save output to a file**; compression
   **gzipped**
4. Under *Format-specific options* set **Add DROP TABLE / VIEW** so the file
   restores cleanly over an existing database
5. Confirm charset is `utf8mb4`, then **Export**

### Dump via CLI (preferred — phpMyAdmin times out on large tables)

```bash
mysqldump -h "$DB_HOST" -P "${DB_PORT:-3306}" -u "$DB_USER" -p --single-transaction --default-character-set=utf8mb4 "$DB_NAME" > backup-$(date +%Y%m%d-%H%M).sql
```

Schema only:

```bash
mysqldump -h "$DB_HOST" -P "${DB_PORT:-3306}" -u "$DB_USER" -p --no-data --default-character-set=utf8mb4 "$DB_NAME" > schema-only.sql
```

### Restore

phpMyAdmin → **Import** → choose the file → charset `utf8mb4` → **Import**.
Uploads are size-capped, so use the CLI for anything substantial:

```bash
mysql -h "$DB_HOST" -P "${DB_PORT:-3306}" -u "$DB_USER" -p --default-character-set=utf8mb4 "$DB_NAME" < backup-20260804-1530.sql
```

Restore into a scratch database first and run `npm run verify` against it before
overwriting anything real. Hostinger's query timeout is 30 minutes; a large
restore through phpMyAdmin can exceed it silently, which is another reason to
prefer the CLI.

---

## Regenerating the tools seed

`taxiq/src/data/tools.ts` remains the authoring surface; the `tools` table is the
runtime source of truth.

```bash
cd db && npm run generate:tools
```

This rewrites `migrations/014_seed_tools.sql`. Because that file is already
applied, **do not** re-apply it — commit a new migration with the diff instead.
The generator aborts if `tools.ts` violates the gate/price rule.

---

## Verification

```bash
cd db && npm run verify
```

41 checks covering row counts, the one-correct-option and one-best-option
invariants, double-entry balance on every journal case, orphans across every
foreign key, the integer-RWF money rule, storage conventions, the tools
registry, and the `RW-2026.1` tax figures. Exits non-zero on any failure, so it
can gate a deploy.
