-- 012_seed_content_hierarchy.sql
-- Bodies, levels, and the ICPAR paper areas referenced by docs/taxiq_pilot_seed.sql.
--
-- WHY THIS MUST RUN FIRST: the pilot seed (and the 785-question seed) insert via
--   INSERT INTO question_bank (...) SELECT pa.id, ... FROM paper_areas pa
--   JOIN professional_bodies pb ... JOIN exam_levels el ... WHERE pb.code=? AND ...
-- If a code does not resolve, the SELECT returns zero rows and the INSERT is a
-- SILENT no-op — no error, no row. Verification counts are the only way to catch
-- it. See db/scripts/verify.mjs.

INSERT INTO professional_bodies (code, name, country) VALUES
  ('icpar', 'Institute of Certified Public Accountants of Rwanda',  'Rwanda'),
  ('icpak', 'Institute of Certified Public Accountants of Kenya',   'Kenya'),
  ('icpau', 'Institute of Certified Public Accountants of Uganda',  'Uganda'),
  ('nbaa',  'National Board of Accountants and Auditors',           'Tanzania')
ON DUPLICATE KEY UPDATE name = VALUES(name), country = VALUES(country);

INSERT INTO exam_levels (code, name, sort_order) VALUES
  ('foundation',   'Foundation',   1),
  ('intermediate', 'Intermediate', 2),
  ('advanced',     'Advanced',     3)
ON DUPLICATE KEY UPDATE name = VALUES(name), sort_order = VALUES(sort_order);

-- The six ICPAR paper areas the pilot seed targets. Codes are taken verbatim
-- from taxiq_pilot_seed.sql — do not edit them.
INSERT INTO paper_areas (body_id, level_id, code, paper_code, name, sort_order)
SELECT pb.id, el.id, src.code, src.paper_code, src.name, src.sort_order
FROM (
  SELECT 'icpar' AS body, 'foundation'   AS lvl, 'foundation_intro_financial_accounting' AS code, 'F1.3' AS paper_code, 'Introduction to Financial Accounting' AS name, 1 AS sort_order
  UNION ALL SELECT 'icpar', 'intermediate', 'intermediate_rwanda_taxation_paper_6',  'F2.4', 'Rwanda Taxation',            2
  UNION ALL SELECT 'icpar', 'intermediate', 'intermediate_audit_assurance',          'I1.4', 'Audit & Assurance',          3
  UNION ALL SELECT 'icpar', 'intermediate', 'intermediate_financial_reporting_ifrs', 'I1.2', 'Financial Reporting (IFRS)', 4
  UNION ALL SELECT 'icpar', 'advanced',     'advanced_rwanda_taxation',              'A2.1', 'Advanced Rwanda Taxation',   5
  UNION ALL SELECT 'icpar', 'advanced',     'advanced_audit_assurance',              'A2.2', 'Advanced Audit & Assurance', 6
) AS src
JOIN professional_bodies pb ON pb.code = src.body
JOIN exam_levels        el ON el.code = src.lvl
ON DUPLICATE KEY UPDATE
  paper_code = VALUES(paper_code),
  name       = VALUES(name),
  sort_order = VALUES(sort_order);
