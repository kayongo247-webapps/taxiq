# TaxIQ Repo Audit — taxiq-deploy (Contabo)

Scanned: backend (Express/Node, 1,194-line server.js), 423KB single-file frontend (bitc-simulator.html), 19-table MySQL schema, 785-question seed (3,140 options), blog/super-admin migrations, PM2 + Nginx deploy docs.
Date: 2026-07-06

---

## Stack summary
- **Frontend:** single-file HTML app (bitc-simulator.html) served at `/`, vanilla JS, localStorage auth token, static CPA bank fallback.
- **Backend:** Express + helmet + cors + zod + mysql2 + bcryptjs + JWT (7d). Dual driver: `local` (JSON file) / `mysql`. Custom in-memory rate limiter. PM2 fork ×1, 512MB restart cap, behind Nginx.
- **DB:** 19 tables — content hierarchy, question bank + options, users, attempts + answers, progress, badges, versioned tax rates, reviews, audit events, blog.
- **Seed:** 785 published questions (ICPAR 215 / ICPAK 190 / ICPAU 190 / NBAA 190).

---

## CRITICAL 1 — Production feedback marks option A correct for every question

**Chain:**
1. `server.js` MySQL path: `query(publicQuestionSelect(false))` — `is_correct` never selected, `include_correct` query param ignored.
2. Frontend line ~4581: `apiFetch('/api/questions?paper_area_id=..&include_correct=1')`.
3. `mapApiQuestion` line ~4483: `const correctIndex = q.options.findIndex(o => o.isCorrect)` → `-1` → `a: correctIndex >= 0 ? correctIndex : 0`.
4. `selectCPAAnswer` compares `idx === q.a` → **A is always "correct"** in the on-screen feedback; explanations attach to the wrong option; server-side attempt grading then disagrees with what the user saw.

Only `DB_DRIVER=local` honors `include_correct=1`, so the bug never appears in local preview.

**Fix (MVP, ship today)** — return correctness to authenticated learners only:
```js
// server.js — /api/questions
app.get('/api/questions', requireAuth, asyncRoute(async (req, res) => {
  const paperAreaId = Number(req.query.paper_area_id);
  if (!paperAreaId) return res.status(400).json({ error: 'paper_area_id is required' });
  const includeCorrect = req.query.include_correct === '1'; // now gated by requireAuth
  if (isLocalDb) return res.json({ questions: await listQuestions(paperAreaId, includeCorrect) });
  const rows = await query(publicQuestionSelect(includeCorrect), { paperAreaId });
  res.json({ questions: shapeQuestions(rows, includeCorrect) });
}));
```
Also make the frontend fail loudly instead of silently defaulting to A:
```js
function mapApiQuestion(q){
  const correctIndex = q.options.findIndex(o => o.isCorrect);
  if (correctIndex < 0) throw new Error('Question payload missing correctness — check API auth');
  ...
}
```
**Fix (proper, phase 2):** never ship answers pre-quiz. Add `POST /api/questions/:id/check { selectedOptionId }` returning `{ isCorrect, correctOptionId, explanation }` per answer, so answers can't be scraped from the payload before answering. (Given Critical 2, the bank is currently public anyway — do MVP fix now, check-endpoint after the static bank is removed.)

---

## CRITICAL 2 — Repo root is the web root: bank, SQL dumps, and source are public

`const publicRoot = path.resolve(__dirname, '../..')` + `express.static(publicRoot)` exposes:

| URL | Contents |
|---|---|
| `/taxiq_cpa_static_bank.js` | All 785 Q + answers + explanations (the product) |
| `/taxiq_cpa_question_seed.sql` | Same bank, SQL form, 1MB |
| `/taxiq_database_schema.sql` | Full schema |
| `/taxiq_super_admin_migration.sql`, `/taxiq_blog_migration.sql` | Migrations |
| `/taxiq-backend/src/server.js`, `/src/local-store.js`, etc. | Backend source |
| `/taxiq-backend/package-lock.json` | Dependency map for CVE hunting |
| `/taxiq-backend/logs/*` (on VPS) | PM2 logs |
| `/taxiq-backend/data/taxiq-local-db.json` (if present) | Emails + bcrypt hashes |

`.env` is saved only by express.static's default `dotfiles: 'ignore'`.

**Fix:**
1. Create `public/` containing ONLY: `bitc-simulator.html`, images, `robots.txt`. Point `publicRoot` there. Delete the `taxiq_cpa_static_bank.js` reference from the HTML (with Critical 1 fixed, the API is the source of truth; the static fallback is now an answer-leak, not a feature).
2. Belt-and-braces in Nginx:
```nginx
location ~ /\. { deny all; }
location ~* \.(sql|cjs|sh|lock|log)$ { deny all; }
location ^~ /taxiq-backend/ { deny all; }
```
3. On the VPS, move `*.sql` seeds out of `/var/www/taxiq/` entirely (e.g. `/opt/taxiq-seeds/`).

---

## HIGH 3 — Attempt integrity: points/badge farming

`/api/attempts` accepts arbitrary `questionId`s: no membership check against `paperAreaId`, no dedup, no cap. Replaying one known-correct question N times yields 100%, `passed=true`.

**Fix inside the transaction:**
```js
const uniqueIds = [...new Set(input.answers.map(a => a.questionId))];
if (uniqueIds.length !== input.answers.length)
  return res.status(400).json({ error: 'Duplicate questions in attempt' });
if (uniqueIds.length > 60)
  return res.status(400).json({ error: 'Too many answers' });
const [valid] = await connection.query(
  `SELECT id FROM question_bank WHERE id IN (${uniqueIds.map(()=>'?').join(',')})
     AND paper_area_id = ? AND status = 'published'`,
  [...uniqueIds, input.paperAreaId]
);
if (valid.length !== uniqueIds.length)
  return res.status(400).json({ error: 'Answers do not match this paper' });
```

---

## HIGH 4 — tax_rate_sets tables exist but are never used; rates hardcoded (and stale)

`grep tax_rate_sets server.js` → 0 hits. All rates live in the HTML, e.g. line ~2203:
```js
citRates:{std:0.30, sme:0.00, pref:0.15}   // Rwanda — WRONG since 2024
```
Rwanda's standard CIT has been **28%** since Law No. 051/2023 (income from 2024). Your own schema was designed for exactly this ("Keep tax rates versioned by effective date, because tax laws change") — plug it in:
1. Seed `tax_rate_sets` (`RW-2026.1`) + `tax_rates` rows (use the `rates_config` from `taxiq_pilot_bank_seed.json` delivered earlier).
2. Add `GET /api/tax-rates?country=RW` returning the active set.
3. Frontend loads rates at boot; hardcoded object becomes offline fallback only.
4. Immediate hotfix regardless: change Rwanda `std: 0.30` → `0.28` and the Country Compare label.

---

## MEDIUM findings
- **points_total never updated** in the MySQL attempts flow — the header "pts" counter has no server-side writer. Either increment in `/api/attempts` (`UPDATE app_users SET points_total = points_total + ?`) or drop the UI element until badges land.
- **Badges tables unused** — `badges`/`user_badges` have no API. The UI shows "2/37 badges"; award logic belongs in the attempts transaction.
- **CSP disabled** (`contentSecurityPolicy: false`). Understandable for one inline-script HTML file; long-term move inline JS to a hashed file and enable CSP.
- **Rate limiter is in-memory** — resets on PM2 reload and won't share across instances if you ever go `cluster`. Fine at current scale; note it.
- **JWT 7d, no revocation** — a stolen token works a week even after password change. Acceptable MVP; add `token_version` column check later.
- **bcryptjs** (pure JS) — swap to native `bcrypt` or `argon2` when convenient; cheaper CPU per login.
- **No HTTP request logging** — add `morgan('combined')` to file; you currently can't investigate abuse.
- **Backups** — `backup-mysql.sh` exists (good) but needs a cron entry and off-VPS copy (Contabo object storage or rclone to B2); a VPS-only backup dies with the VPS.

## GOOD — keep doing this
- `assertProductionSafety()` (JWT length, CORS, driver checks) — genuinely rare in MVPs.
- 100% parameterized SQL; zod on every write route; transactions for attempts; ON DUPLICATE KEY progress upsert.
- Server-rendered, properly escaped SEO pages (`/blog/:slug`, `/exam-prep`, `/faq`, sitemap.xml) with Article JSON-LD.
- Review workflow columns + `question_reviews` + `super_admin_audit_events` — the content pipeline I recommended already has a home.
- Schema quality overall: clean snake_case, stable codes, status-not-delete, FULLTEXT question search.

## Priority order
1. **Today:** Critical 1 (auth-gated `include_correct`) + Rwanda CIT 0.28 hotfix + Nginx deny rules.
2. **This week:** Critical 2 properly (public/ folder, remove static bank), High 3 (attempt validation), cron backups off-site.
3. **Next sprint:** tax-rates API from `tax_rate_sets`, points/badges awarding in attempts transaction, morgan logging.
4. **Later:** per-question check endpoint, CSP, token versioning, argon2.
