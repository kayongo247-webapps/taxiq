-- TaxIQ pilot seed — 23 MCQ items from taxiq_pilot_bank_seed.json (RW-2026.1)
-- Generated 2026-07-06. Import AFTER taxiq_database_schema.sql (paper_areas must exist).
-- verified items -> status 'published'; needs_expert_review -> status 'draft' (Super Admin review queue).
-- Excluded: ETH-SCN-0024, ETH-SCN-0025 (branching scenarios), SIM-CASE-0026 (journal case) — not 4-option MCQs; need scenario/case tables.
--
-- PATCHED Phase 6 (db/migrations/021_seed_icpar_curriculum.sql): the 12
-- RW-* questions below join on `el.code = 'intermediate' AND pa.code =
-- 'intermediate_rwanda_taxation_paper_6'`. Migration 021 reassigned that
-- paper's level to 'foundation' (F2.4 is Foundation Level 2 in the real
-- ICPAR curriculum — both PaperMapper.tsx and StudyMaterialsHub.tsx agreed on
-- this independently; the 'intermediate_...' PREFIX in the pa.code string is
-- left as-is because it is an opaque key, never shown to a user, and renaming
-- it serves nothing). Left as 'el.code=intermediate' here, this WHERE clause
-- would match ZERO rows against a freshly migrated database — the
-- INSERT...SELECT silent-no-op risk this file already warns about below —
-- and every INSERT after the first would then attach to a stale
-- LAST_INSERT_ID() from whatever ran before it, corrupting the import. Fixed
-- to el.code='foundation' below. No question text, option, or explanation
-- changed by this patch — only the level lookup.

START TRANSACTION;

-- RWTAX-PAYE-0001 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'Under Rwanda\'s PAYE regime, what monthly employment income is taxed at 0%?', 'The tax-free band was doubled from RWF 30,000 to RWF 60,000 per month in the 2023 reform. Income of RWF 60,001–100,000 is taxed at 10%, 100,001–200,000 at 20%, and above 200,000 at 30%.', 'RW-PAYE', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-PAYE-0001 | RW-2026.1 | RRA PAYE guidance', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'intermediate_rwanda_taxation_paper_6';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'Up to RWF 30,000', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'Up to RWF 60,000', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'Up to RWF 100,000', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'Up to RWF 200,000', FALSE, 4);

-- RWTAX-PAYE-0002 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'An employee earns RWF 350,000 gross per month. Compute the monthly PAYE (ignore RSSB).', 'Band-by-band: first 60,000 @ 0% = 0; next 40,000 (60k–100k) @ 10% = 4,000; next 100,000 (100k–200k) @ 20% = 20,000; remaining 150,000 (200k–350k) @ 30% = 45,000. Total = 69,000.', 'RW-PAYE', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-PAYE-0002 | RW-2026.1 | RRA PAYE bands', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'intermediate_rwanda_taxation_paper_6';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'RWF 69,000', TRUE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'RWF 84,000', FALSE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'RWF 105,000', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'RWF 45,000', FALSE, 4);

-- RWTAX-PAYE-0003 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'By when must an employer remit PAYE withheld in March to RRA?', 'PAYE must be declared and remitted via E-Tax by the 15th of the month following the month in which salaries were paid. Late remittance attracts penalties and interest.', 'RW-ADMIN', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-PAYE-0003 | RW-2026.1 | RRA', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'intermediate_rwanda_taxation_paper_6';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', '31 March', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', '15 April', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', '30 April', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', '15 May', FALSE, 4);

-- RWTAX-RSSB-0004 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'Following the 2025 reform, what is the TOTAL RSSB pension contribution rate in 2026, and how is it split?', 'Pension contributions doubled from 6% to 12% total in 2025, split equally. The rate is scheduled to rise ~2% annually toward 20% by 2030. Since the reform, the contribution base also includes transport allowance.', 'RW-RSSB', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-RSSB-0004 | RW-2026.1 | RSSB 2025 reform', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'intermediate_rwanda_taxation_paper_6';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', '6% total (3% + 3%)', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', '12% total (6% employee + 6% employer)', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', '15% total (7.5% + 7.5%)', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', '20% total (10% + 10%)', FALSE, 4);

-- RWTAX-RSSB-0005 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'Which RSSB contribution is borne by the employer ALONE?', 'Occupational hazard is 2% employer-only. Pension (6%+6%) and maternity (0.3%+0.3%) are shared equally between employee and employer.', 'RW-RSSB', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-RSSB-0005 | RW-2026.1 | RSSB', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'intermediate_rwanda_taxation_paper_6';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'Pension', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'Maternity', FALSE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'Occupational hazard (2%)', TRUE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'Medical scheme', FALSE, 4);

-- RWTAX-VAT-0006 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'A VAT-inclusive invoice totals RWF 1,180,000. How much VAT does it contain (standard rate 18%)?', 'VAT-inclusive extraction uses the fraction 18/118: 1,180,000 × 18/118 = 180,000. Net amount = 1,000,000. (Note: 18% of the gross, 212,400, is the classic trap.)', 'RW-VAT', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-VAT-0006 | RW-2026.1 | RRA VAT', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'intermediate_rwanda_taxation_paper_6';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'RWF 212,400', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'RWF 180,000', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'RWF 152,542', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'RWF 118,000', FALSE, 4);

-- RWTAX-VAT-0007 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'At what annual turnover does VAT registration become mandatory in Rwanda?', 'Registration is compulsory once taxable turnover exceeds RWF 20 million in a year (voluntary registration is possible below the threshold). VAT returns and payment are due by the 15th of the following month.', 'RW-VAT', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-VAT-0007 | RW-2026.1 | RRA VAT', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'intermediate_rwanda_taxation_paper_6';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'RWF 12 million', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'RWF 20 million', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'RWF 50 million', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'RWF 100 million', FALSE, 4);

-- RWTAX-CIT-0008 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'What is Rwanda\'s STANDARD corporate income tax rate for income generated from 2024 onward?', 'Law No. 051/2023 (gazetted 14 September 2023) cut the standard CIT rate from 30% to 28%, applying from 2024. 30% applies only to income generated up to 2023. Government has announced a medium-term target of 20%.', 'RW-CIT', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-CIT-0008 | RW-2026.1 | Law 051/2023; RRA CIT page', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'intermediate_rwanda_taxation_paper_6';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', '30%', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', '28%', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', '25%', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', '20%', FALSE, 4);

-- RWTAX-CIT-0009 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'A company newly listed on the Rwandan capital market sells 45% of its shares to the public. Its CIT rate for the first five years from listing is:', 'Newly listed companies pay 20% if at least 40% of shares are sold to the public, or 25% if at least 30% are sold, for five years from listing.', 'RW-INCENTIVES', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-CIT-0009 | RW-2026.1 | RRA CIT page', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'advanced' AND pa.code = 'advanced_rwanda_taxation';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', '28%', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', '25%', FALSE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', '20%', TRUE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', '0%', FALSE, 4);

-- RWTAX-SMALLBIZ-0010 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'A trader\'s annual turnover is RWF 15 million. Under Rwanda\'s income tax regimes, the trader:', 'Small businesses with turnover between RWF 12M and 20M pay a 3% lump-sum tax on turnover. Micro-enterprises below RWF 12M pay flat amounts by band; the real regime (28% on profit) applies above.', 'RW-SMALLBIZ', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-SMALLBIZ-0010 | RW-2026.1 | RRA / PwC Tax Summaries', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'intermediate_rwanda_taxation_paper_6';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'Pays CIT at 28% on profit', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'Pays a 3% lump sum on turnover', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'Pays flat tax amounts by turnover band', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'Is exempt from income tax', FALSE, 4);

-- RWTAX-CIT-0011 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'For how many years may business losses generally be carried forward in Rwanda?', 'Tax losses can generally be carried forward to offset future taxable profits for up to five tax periods.', 'RW-CIT', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-CIT-0011 | RW-2026.1 | Income Tax Law', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'intermediate_rwanda_taxation_paper_6';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', '3 years', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', '5 years', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', '7 years', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'Indefinitely', FALSE, 4);

-- RWTAX-ADMIN-0012 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'A company\'s financial year ends 31 December 2025. Its annual CIT declaration is due by:', 'The annual CIT return with supporting financial statements is due within three months after the end of the financial year.', 'RW-ADMIN', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-ADMIN-0012 | RW-2026.1 | RRA', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'intermediate_rwanda_taxation_paper_6';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', '31 January 2026', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', '28 February 2026', FALSE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', '31 March 2026', TRUE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', '30 June 2026', FALSE, 4);

-- RWTAX-WHT-0013 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'Rwanda\'s general withholding tax rate on dividends, interest and royalties is:', 'The general WHT rate is 15%, subject to reduction under an applicable Double Taxation Agreement (e.g., EAC treaty rates) where the recipient provides a certificate of residence.', 'RW-WHT', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-WHT-0013 | RW-2026.1 | RRA WHT', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'intermediate_rwanda_taxation_paper_6';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', '5%', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', '10%', FALSE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', '15%', TRUE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', '18%', FALSE, 4);

-- RWTAX-INCENT-0014 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'Approved deposit-taking microfinance institutions pay CIT at what rate for their first five years?', 'Approved microfinance institutions enjoy a 0% CIT rate for five years from approval, renewable under conditions set by Ministerial Order.', 'RW-INCENTIVES', 'standard', 'published', 'original', 'TaxIQ pilot RWTAX-INCENT-0014 | RW-2026.1 | RRA CIT page', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'advanced' AND pa.code = 'advanced_rwanda_taxation';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', '0%', TRUE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', '3%', FALSE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', '15%', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', '28%', FALSE, 4);

-- RWTAX-WHT-0015 (draft)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'Payments to suppliers under public tenders in Rwanda attract withholding tax of:', 'Public tender payments attract a 3% WHT on the invoice amount (distinct from the 15% general WHT and the 5% WHT on imports).', 'RW-WHT', 'hard', 'draft', 'original', 'TaxIQ pilot RWTAX-WHT-0015 | RW-2026.1 | RRA', 1, NULL
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'advanced' AND pa.code = 'advanced_rwanda_taxation';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', '0%', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', '3%', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', '5%', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', '15%', FALSE, 4);

-- FA-JOURNAL-0016 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'Rwanda Traders Ltd pays May office rent of RWF 300,000 in cash. The correct journal entry is:', 'Expenses increase with a debit; the asset Cash decreases with a credit. Account codes follow the TaxIQ chart of accounts.', 'FA-DOUBLE-ENTRY', 'standard', 'published', 'original', 'TaxIQ pilot FA-JOURNAL-0016 | RW-2026.1 | Double-entry principles', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'foundation_intro_financial_accounting';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'DR [1001] Cash 300,000 / CR [5200] Rent 300,000', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'DR [5200] Rent 300,000 / CR [1001] Cash 300,000', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'DR [2001] Creditors 300,000 / CR [1001] Cash 300,000', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'DR [5200] Rent 300,000 / CR [2001] Creditors 300,000', FALSE, 4);

-- FA-CONTRA-0017 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'In the chart of accounts, [1510] Accumulated Depreciation is best described as:', 'Accumulated depreciation sits in the asset section but carries a credit balance, offsetting the cost of equipment. The depreciation charge itself is the expense [5400].', 'FA-COA', 'standard', 'published', 'original', 'TaxIQ pilot FA-CONTRA-0017 | RW-2026.1 | Accounting fundamentals', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'foundation_intro_financial_accounting';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'An expense that increases with a debit', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'A liability that increases with a credit', FALSE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'A contra-asset whose credit balance reduces asset value', TRUE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'Equity that increases with a credit', FALSE, 4);

-- FA-TB-0018 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'A trial balance balances (total DR = total CR). Which error could STILL exist?', 'Errors of complete omission (and errors of principle, compensating errors, or posting to the wrong account of the correct type) do not disturb DR = CR. The trial balance proves arithmetic equality, not completeness or correctness.', 'FA-TRIAL-BALANCE', 'standard', 'published', 'original', 'TaxIQ pilot FA-TB-0018 | RW-2026.1 | Accounting fundamentals', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'foundation_intro_financial_accounting';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'A journal entry posted with unequal debits and credits', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'An arithmetic error in one ledger account only', FALSE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'A transaction completely omitted from the books', TRUE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'A single-sided posting', FALSE, 4);

-- FA-VATPAYABLE-0019 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'A shop sells goods for RWF 118,000 cash including 18% VAT. The correct entry is:', 'Output VAT is not income — it\'s collected on behalf of RRA, so it\'s a liability [2100]. Sales are recorded net. This links the bookkeeping module to the VAT module.', 'FA-COA', 'standard', 'published', 'original', 'TaxIQ pilot FA-VATPAYABLE-0019 | RW-2026.1 | Accounting + RRA VAT', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'foundation' AND pa.code = 'foundation_intro_financial_accounting';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'DR Cash 118,000 / CR Sales 118,000', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'DR Cash 118,000 / CR Sales 100,000, CR [2100] VAT Payable 18,000', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'DR Cash 100,000 / CR Sales 100,000', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'DR Cash 118,000 / CR Sales 118,000, DR VAT expense 18,000', FALSE, 4);

-- FA-RATIO-0020 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'Current assets RWF 12,000,000 (incl. inventory RWF 4,000,000); current liabilities RWF 6,000,000. The quick ratio is:', 'Quick ratio = (CA − inventory) ÷ CL = (12M − 4M) ÷ 6M = 1.33. Above the 1.0 benchmark used in the Ratio Analyzer, indicating adequate liquid cover without relying on stock.', 'FA-RATIOS', 'standard', 'published', 'original', 'TaxIQ pilot FA-RATIO-0020 | RW-2026.1 | Ratio analysis', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'intermediate' AND pa.code = 'intermediate_financial_reporting_ifrs';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', '2.00', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', '1.33', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', '0.67', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', '1.50', FALSE, 4);

-- AUD-WP-0021 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'The PRIMARY purpose of audit working papers is to:', 'Working papers document the basis for the auditor\'s report and evidence compliance with ISAs; they support supervision, review, and quality management.', 'AUD-DOCUMENTATION', 'standard', 'published', 'original', 'TaxIQ pilot AUD-WP-0021 | RW-2026.1 | ISA 230', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'intermediate' AND pa.code = 'intermediate_audit_assurance';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'Satisfy the client\'s board', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'Provide evidence that the audit was planned and performed in accordance with ISAs', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'Replace the client\'s accounting records', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'Support the audit fee negotiation', FALSE, 4);

-- AUD-RATIO-0022 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'During planning, the auditor notes the client\'s current ratio fell from 2.1 to 0.9 and interest cover from 5.0 to 1.2. The MOST significant implication is:', 'Sharp deterioration in liquidity and interest cover are classic going-concern indicators, prompting additional procedures and possible report modification. (This item deliberately bridges the Ratio Analyzer and the audit module.)', 'AUD-RISK', 'hard', 'published', 'original', 'TaxIQ pilot AUD-RATIO-0022 | RW-2026.1 | ISA 570', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'advanced' AND pa.code = 'advanced_audit_assurance';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'Increased risk of inventory obsolescence', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'Doubt over the going concern assumption', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'Overstatement of revenue', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'Understated payroll costs', FALSE, 4);

-- EAC-DTA-0023 (published)
INSERT INTO question_bank (paper_area_id, question_text, explanation_text, topic, difficulty, status, source_type, source_note, version, reviewed_at)
SELECT pa.id, 'For a Ugandan recipient to benefit from the reduced EAC treaty WHT rate on a dividend paid from Rwanda, they must generally provide:', 'Treaty relief requires proof the recipient is tax-resident in the treaty partner state; without it, the paying country applies its domestic WHT rate (15% in Rwanda) instead of the treaty rate.', 'EAC-DTA', 'standard', 'published', 'original', 'TaxIQ pilot EAC-DTA-0023 | RW-2026.1 | EAC DTA practice', 1, CURRENT_TIMESTAMP
FROM paper_areas pa
JOIN professional_bodies pb ON pb.id = pa.body_id
JOIN exam_levels el ON el.id = pa.level_id
WHERE pb.code = 'icpar' AND el.code = 'advanced' AND pa.code = 'advanced_rwanda_taxation';
SET @taxiq_question_id = LAST_INSERT_ID();
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'A', 'A tax clearance certificate from RRA', FALSE, 1);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'B', 'A certificate of residence from their home tax authority', TRUE, 2);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'C', 'An EBM invoice', FALSE, 3);
INSERT INTO question_options (question_id, option_label, option_text, is_correct, display_order) VALUES (@taxiq_question_id, 'D', 'A bank guarantee', FALSE, 4);

COMMIT;
-- 23 questions inserted (92 options).