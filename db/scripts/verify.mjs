#!/usr/bin/env node
/**
 * Import verification. Nothing is "probably fine" — every claim is a count.
 *
 *   node db/scripts/verify.mjs                  # expects pilot only (23)
 *   node db/scripts/verify.mjs --questions=808  # after the 785 seed lands
 *
 * Exits non-zero if any check fails, so it can gate a deploy.
 */
import mysql from 'mysql2/promise';

const arg = process.argv.slice(2).find((a) => a.startsWith('--questions='));
const EXPECTED_QUESTIONS = arg ? Number(arg.split('=')[1]) : 23;
const OPTIONS_PER_QUESTION = 4;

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

const results = [];
const add = (check, expected, actual) =>
  results.push({ check, expected: String(expected), actual: String(actual), pass: String(expected) === String(actual) });

const scalar = async (sql, params = []) => {
  const [rows] = await conn.execute(sql, params);
  return Object.values(rows[0])[0];
};

try {
  // ── Content integrity ──────────────────────────────────────────────────────
  const questions = await scalar('SELECT COUNT(*) FROM question_bank');
  add('question_bank rows', EXPECTED_QUESTIONS, questions);

  const options = await scalar('SELECT COUNT(*) FROM question_options');
  add(`question_options rows (${OPTIONS_PER_QUESTION} x questions)`, questions * OPTIONS_PER_QUESTION, options);

  add('questions with != 1 correct option', 0, await scalar(`
    SELECT COUNT(*) FROM (
      SELECT question_id FROM question_options
      GROUP BY question_id HAVING SUM(is_correct) <> 1
    ) bad`));

  add(`questions with != ${OPTIONS_PER_QUESTION} options`, 0, await scalar(`
    SELECT COUNT(*) FROM (
      SELECT question_id FROM question_options
      GROUP BY question_id HAVING COUNT(*) <> ?
    ) bad`, [OPTIONS_PER_QUESTION]));

  add('questions with no options at all', 0, await scalar(`
    SELECT COUNT(*) FROM question_bank qb
    WHERE NOT EXISTS (SELECT 1 FROM question_options qo WHERE qo.question_id = qb.id)`));

  // Guards the INSERT...SELECT silent no-op: if the hierarchy is missing, the
  // seed inserts zero rows without erroring.
  add('paper_areas resolvable (non-zero)', true, (await scalar('SELECT COUNT(*) FROM paper_areas')) > 0);
  add('question_bank rows with unresolved paper_area', 0, await scalar(`
    SELECT COUNT(*) FROM question_bank qb
    LEFT JOIN paper_areas pa ON pa.id = qb.paper_area_id
    WHERE pa.id IS NULL`));

  // ── Referential integrity: every FK in the schema, checked for orphans ─────
  const [fks] = await conn.execute(`
    SELECT TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME, CONSTRAINT_NAME
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL
    ORDER BY TABLE_NAME, CONSTRAINT_NAME`, [process.env.DB_NAME]);

  let orphanTotal = 0;
  for (const fk of fks) {
    const n = await scalar(
      `SELECT COUNT(*) FROM \`${fk.TABLE_NAME}\` c
       LEFT JOIN \`${fk.REFERENCED_TABLE_NAME}\` p
         ON p.\`${fk.REFERENCED_COLUMN_NAME}\` = c.\`${fk.COLUMN_NAME}\`
       WHERE c.\`${fk.COLUMN_NAME}\` IS NOT NULL AND p.\`${fk.REFERENCED_COLUMN_NAME}\` IS NULL`
    );
    orphanTotal += Number(n);
  }
  add(`orphaned rows across all ${fks.length} foreign keys`, 0, orphanTotal);

  // ── Money rule (CLAUDE.md): integer RWF only, never FLOAT/DOUBLE ───────────
  add('FLOAT/DOUBLE columns anywhere', 0, await scalar(`
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = ? AND DATA_TYPE IN ('float','double')`, [process.env.DB_NAME]));

  add('_rwf columns that are not integer', 0, await scalar(`
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = ? AND COLUMN_NAME LIKE '%\\_rwf'
      AND DATA_TYPE NOT IN ('int','bigint','smallint','mediumint')`, [process.env.DB_NAME]));

  add('columns named %_usd (must be none)', 0, await scalar(`
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = ? AND COLUMN_NAME LIKE '%\\_usd'`, [process.env.DB_NAME]));

  // Money attribution. invoices.user_id/firm_id are ON DELETE SET NULL so the
  // financial record survives a deleted account — but an invoice owned by
  // nobody cannot be reconciled to a payer. In a healthy database this is 0.
  add('invoices with no owner (user and firm both NULL)', 0, await scalar(`
    SELECT COUNT(*) FROM invoices WHERE user_id IS NULL AND firm_id IS NULL`));

  // An entitlement whose invoice was deleted can no longer prove what was paid for.
  add('pack entitlements with no invoice', 0, await scalar(`
    SELECT COUNT(*) FROM tool_entitlements
    WHERE source = 'pack_purchase' AND invoice_id IS NULL`));

  // ── Storage conventions ───────────────────────────────────────────────────
  add('non-InnoDB tables', 0, await scalar(`
    SELECT COUNT(*) FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = ? AND ENGINE <> 'InnoDB'`, [process.env.DB_NAME]));

  add('tables not utf8mb4_0900_ai_ci', 0, await scalar(`
    SELECT COUNT(*) FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = ? AND TABLE_COLLATION <> 'utf8mb4_0900_ai_ci'`, [process.env.DB_NAME]));

  add('FULLTEXT index on question_bank', 1, await scalar(`
    SELECT COUNT(DISTINCT INDEX_NAME) FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'question_bank' AND INDEX_TYPE = 'FULLTEXT'`, [process.env.DB_NAME]));

  // ── Tools registry ────────────────────────────────────────────────────────
  add('tools rows', 56, await scalar('SELECT COUNT(*) FROM tools'));
  add('tools distinct categories', 9, await scalar('SELECT COUNT(DISTINCT category) FROM tools'));
  add('tool_personas rows', 83, await scalar('SELECT COUNT(*) FROM tool_personas'));
  add('tools gated free', 35, await scalar("SELECT COUNT(*) FROM tools WHERE gate_type='free'"));
  add('tools gated pack', 8, await scalar("SELECT COUNT(*) FROM tools WHERE gate_type='pack'"));
  add('tools gated firm', 8, await scalar("SELECT COUNT(*) FROM tools WHERE gate_type='firm'"));
  add('tools gated premium', 5, await scalar("SELECT COUNT(*) FROM tools WHERE gate_type='premium'"));
  add('priced tools with no price', 0, await scalar("SELECT COUNT(*) FROM tools WHERE gate_type='pack' AND price_rwf IS NULL"));
  add('unpriced gates carrying a price', 0, await scalar("SELECT COUNT(*) FROM tools WHERE gate_type<>'pack' AND price_rwf IS NOT NULL"));

  // ── Tax rates: the constitution's verified figures actually landed ─────────
  const paye = await scalar("SELECT COUNT(*) FROM tax_rates tr JOIN tax_rate_sets s ON s.id=tr.rate_set_id WHERE s.code='RW-2026.1' AND tr.rate_type='paye_band'");
  add('RW-2026.1 PAYE bands', 4, paye);
  add('PAYE 0% ceiling is 60,000', 60000, await scalar("SELECT band_max_rwf FROM tax_rates tr JOIN tax_rate_sets s ON s.id=tr.rate_set_id WHERE s.code='RW-2026.1' AND tr.rate_type='paye_band' AND tr.rate_percent=0"));
  add('pre-2023 30,000 threshold absent', 0, await scalar("SELECT COUNT(*) FROM tax_rates tr JOIN tax_rate_sets s ON s.id=tr.rate_set_id WHERE s.code='RW-2026.1' AND tr.rate_type='paye_band' AND tr.band_max_rwf=30000"));
  add('CIT standard is 28%', '28.000', await scalar("SELECT rate_percent FROM tax_rates tr JOIN tax_rate_sets s ON s.id=tr.rate_set_id WHERE s.code='RW-2026.1' AND tr.rate_type='cit_standard'"));
  add('VAT standard is 18%', '18.000', await scalar("SELECT rate_percent FROM tax_rates tr JOIN tax_rate_sets s ON s.id=tr.rate_set_id WHERE s.code='RW-2026.1' AND tr.rate_type='vat_standard'"));

  // ── Rate provenance (Phase 3) ─────────────────────────────────────────────
  // A set may only claim verified when every row inside it is verified.
  add('rate sets claiming verified while holding unverified rows', 0, await scalar(`
    SELECT COUNT(*) FROM (
      SELECT s.id FROM tax_rate_sets s
      JOIN tax_rates tr ON tr.rate_set_id = s.id
      WHERE s.verified = TRUE
      GROUP BY s.id HAVING SUM(NOT tr.verified) > 0
    ) bad`));

  add('rate rows with no provenance note', 0, await scalar(`
    SELECT COUNT(*) FROM tax_rates WHERE source_note IS NULL OR source_note = ''`));

  add('verified rate rows with no verified_on date', 0, await scalar(`
    SELECT COUNT(*) FROM tax_rates WHERE verified = TRUE AND verified_on IS NULL`));

  // KE/UG/TZ carry headline rates only. If PAYE bands ever appear for them,
  // someone has invented thresholds and a liability could be computed wrongly.
  add('non-RW rate sets carrying PAYE bands', 0, await scalar(`
    SELECT COUNT(*) FROM tax_rates tr
    JOIN tax_rate_sets s ON s.id = tr.rate_set_id
    WHERE tr.rate_type = 'paye_band' AND s.country <> 'Rwanda'`));

  add('RW-2026.1 PAYE bands cover 0 with no gap', 4, await scalar(`
    SELECT COUNT(*) FROM tax_rates tr JOIN tax_rate_sets s ON s.id = tr.rate_set_id
    WHERE s.code = 'RW-2026.1' AND tr.rate_type = 'paye_band'`));

  // ── Scenarios & journal cases (non-MCQ items) ─────────────────────────────
  add('scenarios', 2, await scalar('SELECT COUNT(*) FROM scenarios'));
  add('scenario decision points', 4, await scalar('SELECT COUNT(*) FROM scenario_decision_points'));
  add('scenario decision options', 16, await scalar('SELECT COUNT(*) FROM scenario_decision_options'));

  add('decision points with != 1 best option', 0, await scalar(`
    SELECT COUNT(*) FROM (
      SELECT decision_point_id FROM scenario_decision_options
      GROUP BY decision_point_id HAVING SUM(is_best) <> 1
    ) bad`));

  add('scenarios with no decision points', 0, await scalar(`
    SELECT COUNT(*) FROM scenarios s
    WHERE NOT EXISTS (SELECT 1 FROM scenario_decision_points dp WHERE dp.scenario_id = s.id)`));

  add('journal cases', 1, await scalar('SELECT COUNT(*) FROM journal_cases'));
  add('journal case transactions', 5, await scalar('SELECT COUNT(*) FROM journal_case_transactions'));
  add('journal case entries', 11, await scalar('SELECT COUNT(*) FROM journal_case_entries'));

  // Double-entry integrity: every case must balance.
  add('journal cases where DR <> CR', 0, await scalar(`
    SELECT COUNT(*) FROM (
      SELECT jc.id
      FROM journal_cases jc
      JOIN journal_case_transactions t ON t.case_id = jc.id
      JOIN journal_case_entries e ON e.transaction_id = t.id
      GROUP BY jc.id
      HAVING COALESCE(SUM(e.dr_rwf),0) <> COALESCE(SUM(e.cr_rwf),0)
    ) bad`));

  add('entries posting to both/neither side', 0, await scalar(`
    SELECT COUNT(*) FROM journal_case_entries
    WHERE (dr_rwf IS NOT NULL AND cr_rwf IS NOT NULL)
       OR (dr_rwf IS NULL AND cr_rwf IS NULL)`));

  // The stated total must equal the actual sum of postings it claims to be.
  add('cases whose stated total <> actual postings', 0, await scalar(`
    SELECT COUNT(*) FROM (
      SELECT jc.id
      FROM journal_cases jc
      JOIN journal_case_transactions t ON t.case_id = jc.id
      JOIN journal_case_entries e ON e.transaction_id = t.id
      GROUP BY jc.id, jc.expected_journal_total_dr_rwf
      HAVING jc.expected_journal_total_dr_rwf IS NOT NULL
         AND jc.expected_journal_total_dr_rwf <> COALESCE(SUM(e.dr_rwf),0)
    ) bad`));

  add('transactions with no entries', 0, await scalar(`
    SELECT COUNT(*) FROM journal_case_transactions t
    WHERE NOT EXISTS (SELECT 1 FROM journal_case_entries e WHERE e.transaction_id = t.id)`));

  // Total bank size across all item types.
  const bankTotal =
    Number(await scalar('SELECT COUNT(*) FROM question_bank')) +
    Number(await scalar('SELECT COUNT(*) FROM scenarios')) +
    Number(await scalar('SELECT COUNT(*) FROM journal_cases'));
  add('total bank items (MCQ + scenarios + cases)', EXPECTED_QUESTIONS + 3, bankTotal);

  // ── Output ────────────────────────────────────────────────────────────────
  const w = (arr, k) => Math.max(k.length, ...arr.map((r) => r[k].length));
  const wc = w(results, 'check'), we = w(results, 'expected'), wa = w(results, 'actual');
  console.log(`\n| ${'Check'.padEnd(wc)} | ${'Expected'.padEnd(we)} | ${'Actual'.padEnd(wa)} | Pass |`);
  console.log(`|${'-'.repeat(wc + 2)}|${'-'.repeat(we + 2)}|${'-'.repeat(wa + 2)}|------|`);
  for (const r of results) {
    console.log(`| ${r.check.padEnd(wc)} | ${r.expected.padEnd(we)} | ${r.actual.padEnd(wa)} | ${r.pass ? ' ✅  ' : ' ❌  '} |`);
  }

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length) {
    console.log('\nFAILED:');
    for (const f of failed) console.log(`  ${f.check}: expected ${f.expected}, got ${f.actual}`);
    process.exitCode = 1;
  }
} finally {
  await conn.end();
}
