-- 021_seed_icpar_curriculum.sql
--
-- Seeds the real 18-paper ICPAR curriculum, reconciling two independent
-- authored sources (PaperMapper.tsx and StudyMaterialsHub.tsx, which agree
-- with each other) against my Phase 2 guesses (which do not).
--
-- TWO CORRECTIONS to existing rows, both confirmed by user decision to adopt
-- PaperMapper's curriculum as authoritative (Phase 6 review):
--
--   1. WRONG CODE/NAME. pa.code='advanced_rwanda_taxation' holds tax questions
--      (RW-INCENTIVES, RW-WHT, EAC-DTA) but Phase 2 labelled it
--      "A2.1 Strategic Management". The real A2.1 is a different paper
--      entirely. This row is "A2.3 Advanced Taxation".
--      Same class of error on pa.code='advanced_audit_assurance': it holds
--      audit questions (AUD-RISK) but was labelled "A2.2 Advanced Financial
--      Reporting". It is "A2.4 Advanced Audit & Assurance" (the NAME was
--      already right by coincidence — only the CODE was wrong).
--
--   2. WRONG LEVEL. pa.code='intermediate_rwanda_taxation_paper_6' (F2.4
--      Taxation) was assigned exam_levels='intermediate'. Both PaperMapper and
--      StudyMaterialsHub independently classify F2.4 as Foundation Level 2.
--      Reassigned to level_id=1 (foundation). The pa.code STRING is left
--      untouched — it is an opaque key the pilot seed's JOIN depends on, never
--      shown to a user, and renaming it buys nothing.
--
-- Neither correction touches paper_areas.id or .code, so no foreign key
-- (question_bank.paper_area_id, user_progress, attempts) is affected — the 23
-- pilot questions keep resolving to the same rows, now correctly labelled.

-- ── Fix the two mislabelled existing rows + backfill level on F2.4 ──────────
UPDATE paper_areas SET
  paper_code = 'A2.3', name = 'Advanced Taxation', sort_order = 42,
  fee_rwf = 85000, study_hours = 100, difficulty = 'Hard',
  exam_tip = 'DTA and transfer pricing are growing exam areas. Rwanda has treaties with key partners.',
  topics = JSON_ARRAY('International Tax', 'Transfer Pricing', 'Tax Planning', 'DTA Treaties')
WHERE code = 'advanced_rwanda_taxation';

UPDATE paper_areas SET
  paper_code = 'A2.4', name = 'Advanced Audit & Assurance', sort_order = 43,
  fee_rwf = 85000, study_hours = 90, difficulty = 'Hard',
  exam_tip = 'ISQM 1 & 2 now examinable. ICPAR Audit Quality Sanctions framework — know it.',
  topics = JSON_ARRAY('Quality Control', 'Group Audits', 'Forensic Audit', 'ISQM')
WHERE code = 'advanced_audit_assurance';

UPDATE paper_areas SET
  level_id = (SELECT id FROM exam_levels WHERE code = 'foundation'),
  sub_level = 'Foundation Level 2', sort_order = 23,
  fee_rwf = 65000, study_hours = 85, difficulty = 'Hard',
  exam_tip = 'Use TaxIQ calculators to practice. RRA Law 051/2023 CIT rate 28% — know the bands.',
  topics = JSON_ARRAY('Rwanda Tax System', 'PAYE', 'VAT & EBM', 'CIT', 'WHT')
WHERE code = 'intermediate_rwanda_taxation_paper_6';

-- ── Backfill the other 3 already-correct rows with topics/hours/tip/fee ─────
UPDATE paper_areas SET
  sub_level = 'Foundation Level 1', sort_order = 12,
  fee_rwf = 65000, study_hours = 100, difficulty = 'Hard',
  exam_tip = 'Most failed Foundation paper. Practice journal entries daily. IFRS basics essential.',
  topics = JSON_ARRAY('Double Entry', 'Trial Balance', 'Financial Statements', 'IAS standards')
WHERE code = 'foundation_intro_financial_accounting';

UPDATE paper_areas SET
  sort_order = 31, fee_rwf = 75000, study_hours = 110, difficulty = 'Hard',
  exam_tip = 'Most challenging Intermediate paper. IFRS 9, 15, 16 are key. Past papers essential.',
  topics = JSON_ARRAY('IFRS Standards', 'Consolidation', 'Financial Instruments', 'Revenue Recognition')
WHERE code = 'intermediate_financial_reporting_ifrs';

UPDATE paper_areas SET
  sort_order = 33, fee_rwf = 75000, study_hours = 90, difficulty = 'Hard',
  exam_tip = 'ISA 315, 330, 700 series are most tested. Link risk assessment to evidence procedures.',
  topics = JSON_ARRAY('Audit Risk', 'ISA Standards', 'Evidence', 'Reporting')
WHERE code = 'intermediate_audit_assurance';

-- ── The 12 papers that never existed in this database ───────────────────────
INSERT INTO paper_areas
  (body_id, level_id, code, paper_code, name, sub_level, sort_order,
   fee_rwf, study_hours, difficulty, exam_tip, topics)
SELECT pb.id, el.id, src.code, src.paper_code, src.name, src.sub_level, src.sort_order,
       src.fee_rwf, src.study_hours, src.difficulty, src.exam_tip, src.topics
FROM (
  SELECT 'foundation_business_mathematics' AS code, 'F1.1' AS paper_code,
    'Business Mathematics & Quantitative Methods' AS name, 'Foundation Level 1' AS sub_level,
    10 AS sort_order, 65000 AS fee_rwf, 80 AS study_hours, 'Medium' AS difficulty,
    'Focus on probability distributions and financial math — highest exam weighting.' AS exam_tip,
    JSON_ARRAY('Arithmetic & Algebra', 'Statistics & Probability', 'Financial Mathematics', 'Linear Programming') AS topics,
    'foundation' AS lvl
  UNION ALL SELECT 'foundation_introduction_to_law', 'F1.2', 'Introduction to Law', 'Foundation Level 1',
    11, 65000, 60, 'Easy',
    'Memorize key case law principles. Rwanda-specific legislation tested heavily.',
    JSON_ARRAY('Contract Law', 'Business Law', 'Agency Law', 'Employment Law'), 'foundation'
  UNION ALL SELECT 'foundation_business_management_ethics', 'F1.4', 'Business Management, Ethics & Entrepreneurship', 'Foundation Level 1',
    13, 65000, 60, 'Easy',
    'Ethics scenarios are application-based. Read ICPAR Code of Ethics.',
    JSON_ARRAY('Management Theories', 'Ethics Frameworks', 'Entrepreneurship', 'Corporate Governance'), 'foundation'
  UNION ALL SELECT 'foundation_management_accounting', 'F2.1', 'Management Accounting', 'Foundation Level 2',
    20, 65000, 90, 'Medium',
    'Master variance analysis — always tested. Link to F1.3 Financial Accounting.',
    JSON_ARRAY('Cost Classification', 'Budgeting', 'Variance Analysis', 'Decision Making'), 'foundation'
  UNION ALL SELECT 'foundation_economics_business_environment', 'F2.2', 'Economics & Business Environment', 'Foundation Level 2',
    21, 65000, 70, 'Medium',
    'Rwanda and EAC context questions are common. Follow RNB and MINECOFIN policy.',
    JSON_ARRAY('Micro/Macro Economics', 'Market Structures', 'EAC Economic Environment', 'Fiscal Policy'), 'foundation'
  UNION ALL SELECT 'foundation_information_systems', 'F2.3', 'Information Systems', 'Foundation Level 2',
    22, 65000, 55, 'Easy',
    'Conceptual paper — understand IS controls and audit trail concepts.',
    JSON_ARRAY('IS Concepts', 'Database Systems', 'IT Controls', 'Cybersecurity Basics'), 'foundation'
  UNION ALL SELECT 'intermediate_managerial_finance', 'I1.1', 'Managerial Finance', NULL,
    30, 75000, 95, 'Hard',
    'NPV/IRR calculations always tested. Practice under timed conditions.',
    JSON_ARRAY('Capital Budgeting', 'Working Capital', 'Cost of Capital', 'Valuation'), 'intermediate'
  UNION ALL SELECT 'intermediate_company_law', 'I1.3', 'Company Law', NULL,
    32, 75000, 65, 'Medium',
    'Rwanda Company Law 2021 is primary reference. Know director liability rules.',
    JSON_ARRAY('Company Formation', 'Directors Duties', 'Shares & Debentures', 'Insolvency'), 'intermediate'
  UNION ALL SELECT 'advanced_strategic_management', 'A2.1', 'Strategic Management', NULL,
    40, 85000, 80, 'Medium',
    'Application-based paper. Use real-world Rwanda business context in answers.',
    JSON_ARRAY('Strategic Analysis', 'PESTEL/SWOT', 'Competitive Strategy', 'Change Management'), 'advanced'
  UNION ALL SELECT 'advanced_financial_reporting', 'A2.2', 'Advanced Financial Reporting', NULL,
    41, 85000, 120, 'Very Hard',
    'Most difficult CPA paper. Group accounts and IFRS 3 always tested. Practice daily.',
    JSON_ARRAY('Complex Consolidations', 'IFRS 3', 'Financial Instruments', 'Sustainability Reporting'), 'advanced'
  UNION ALL SELECT 'advanced_public_sector_accounting', 'A2.5', 'Public Sector Accounting & Finance', NULL,
    44, 85000, 85, 'Medium',
    'IPSAS 1, 2, 3 are foundation. Rwanda MINECOFIN reporting standards apply.',
    JSON_ARRAY('IPSAS Standards', 'Public Budget', 'Government Financial Reporting', 'PSATF'), 'advanced'
  UNION ALL SELECT 'advanced_case_study', 'A2.6', 'Case Study', NULL,
    45, 85000, 150, 'Very Hard',
    'Sit all other Advanced papers first. Integrative — practice with past case studies.',
    JSON_ARRAY('Integration of all papers', 'Professional Judgment', 'Report Writing', 'Ethics Application'), 'advanced'
) AS src
JOIN professional_bodies pb ON pb.code = 'icpar'
JOIN exam_levels el ON el.code = src.lvl
ON DUPLICATE KEY UPDATE
  paper_code = VALUES(paper_code), name = VALUES(name), sub_level = VALUES(sub_level),
  sort_order = VALUES(sort_order), fee_rwf = VALUES(fee_rwf), study_hours = VALUES(study_hours),
  difficulty = VALUES(difficulty), exam_tip = VALUES(exam_tip), topics = VALUES(topics);

-- ── Prerequisites, translated from PaperMapper.tsx's graph to real pa.code keys ──
INSERT INTO paper_area_prerequisites (paper_area_id, prerequisite_id)
SELECT p.id, r.id FROM (
  SELECT 'foundation_management_accounting' AS paper, 'foundation_business_mathematics' AS req
  UNION ALL SELECT 'foundation_management_accounting', 'foundation_intro_financial_accounting'
  UNION ALL SELECT 'foundation_economics_business_environment', 'foundation_introduction_to_law'
  UNION ALL SELECT 'intermediate_rwanda_taxation_paper_6', 'foundation_intro_financial_accounting'
  UNION ALL SELECT 'intermediate_managerial_finance', 'foundation_management_accounting'
  UNION ALL SELECT 'intermediate_managerial_finance', 'foundation_intro_financial_accounting'
  UNION ALL SELECT 'intermediate_financial_reporting_ifrs', 'foundation_intro_financial_accounting'
  UNION ALL SELECT 'intermediate_financial_reporting_ifrs', 'foundation_management_accounting'
  UNION ALL SELECT 'intermediate_company_law', 'foundation_introduction_to_law'
  UNION ALL SELECT 'intermediate_company_law', 'foundation_economics_business_environment'
  UNION ALL SELECT 'intermediate_audit_assurance', 'intermediate_financial_reporting_ifrs'
  UNION ALL SELECT 'advanced_strategic_management', 'intermediate_managerial_finance'
  UNION ALL SELECT 'advanced_financial_reporting', 'intermediate_financial_reporting_ifrs'
  UNION ALL SELECT 'advanced_rwanda_taxation', 'intermediate_rwanda_taxation_paper_6'
  UNION ALL SELECT 'advanced_rwanda_taxation', 'intermediate_managerial_finance'
  UNION ALL SELECT 'advanced_audit_assurance', 'intermediate_audit_assurance'
  UNION ALL SELECT 'advanced_public_sector_accounting', 'intermediate_financial_reporting_ifrs'
  UNION ALL SELECT 'advanced_case_study', 'advanced_strategic_management'
  UNION ALL SELECT 'advanced_case_study', 'advanced_financial_reporting'
  UNION ALL SELECT 'advanced_case_study', 'advanced_rwanda_taxation'
) AS src
JOIN paper_areas p ON p.code = src.paper
JOIN paper_areas r ON r.code = src.req
ON DUPLICATE KEY UPDATE paper_area_id = VALUES(paper_area_id);
