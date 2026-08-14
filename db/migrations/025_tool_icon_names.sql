-- 025_tool_icon_names.sql
--
-- Phase 9c. Populate tools.icon_name — the column Phase 2 reserved with the
-- comment "icon_name — populated in Phase 9" — with Heroicons component names,
-- replacing the emoji in icon_emoji. The app now renders from a name via
-- src/components/ui/ToolIcon.tsx. icon_emoji is left in place (not dropped) so
-- this is reversible and no historical reference breaks; it is simply no longer
-- read by any render path.

UPDATE tools SET icon_name = 'MapIcon' WHERE code = 'tool-pathway-planner';
UPDATE tools SET icon_name = 'BanknotesIcon' WHERE code = 'tool-fees-estimator';
UPDATE tools SET icon_name = 'ClipboardDocumentListIcon' WHERE code = 'tool-app-pack-builder';
UPDATE tools SET icon_name = 'CheckCircleIcon' WHERE code = 'tool-exam-reg-assistant';
UPDATE tools SET icon_name = 'FolderOpenIcon' WHERE code = 'tool-paper-mapper';
UPDATE tools SET icon_name = 'AcademicCapIcon' WHERE code = 'tool-scholarships-hub';
UPDATE tools SET icon_name = 'CalculatorIcon' WHERE code = 'tool-tax-calculator';
UPDATE tools SET icon_name = 'ExclamationTriangleIcon' WHERE code = 'tool-penalty-calculator';
UPDATE tools SET icon_name = 'GlobeAltIcon' WHERE code = 'tool-dta-calculator';
UPDATE tools SET icon_name = 'FolderIcon' WHERE code = 'tool-tax-filing-pack';
UPDATE tools SET icon_name = 'ReceiptPercentIcon' WHERE code = 'tool-ebm-validator';
UPDATE tools SET icon_name = 'ScaleIcon' WHERE code = 'tool-vat-recon';
UPDATE tools SET icon_name = 'CheckBadgeIcon' WHERE code = 'tool-tax-clearance';
UPDATE tools SET icon_name = 'MagnifyingGlassIcon' WHERE code = 'tool-tax-audit-workspace';
UPDATE tools SET icon_name = 'TableCellsIcon' WHERE code = 'tool-payroll-register';
UPDATE tools SET icon_name = 'PresentationChartLineIcon' WHERE code = 'tool-financial-statements';
UPDATE tools SET icon_name = 'WrenchScrewdriverIcon' WHERE code = 'tool-fixed-asset';
UPDATE tools SET icon_name = 'BuildingLibraryIcon' WHERE code = 'tool-bank-recon';
UPDATE tools SET icon_name = 'ClipboardDocumentCheckIcon' WHERE code = 'tool-trial-balance';
UPDATE tools SET icon_name = 'BookOpenIcon' WHERE code = 'tool-learning-modules';
UPDATE tools SET icon_name = 'BookOpenIcon' WHERE code = 'tool-study-materials';
UPDATE tools SET icon_name = 'RssIcon' WHERE code = 'tool-tax-watch';
UPDATE tools SET icon_name = 'QuestionMarkCircleIcon' WHERE code = 'tool-quiz-zone';
UPDATE tools SET icon_name = 'PencilSquareIcon' WHERE code = 'tool-mock-exams';
UPDATE tools SET icon_name = 'BeakerIcon' WHERE code = 'tool-bookkeeping-sandbox';
UPDATE tools SET icon_name = 'BeakerIcon' WHERE code = 'tool-simulations';
UPDATE tools SET icon_name = 'CalendarDaysIcon' WHERE code = 'tool-revision-planner';
UPDATE tools SET icon_name = 'ClipboardDocumentCheckIcon' WHERE code = 'tool-syllabus-coverage';
UPDATE tools SET icon_name = 'ArrowTrendingDownIcon' WHERE code = 'tool-pass-rate';
UPDATE tools SET icon_name = 'DocumentTextIcon' WHERE code = 'tool-past-papers';
UPDATE tools SET icon_name = 'GlobeAmericasIcon' WHERE code = 'tool-country-compare';
UPDATE tools SET icon_name = 'ChartPieIcon' WHERE code = 'tool-ratio-analyzer';
UPDATE tools SET icon_name = 'ChartBarIcon' WHERE code = 'tool-budget-variance';
UPDATE tools SET icon_name = 'CalendarIcon' WHERE code = 'tool-personalized-calendar';
UPDATE tools SET icon_name = 'CalendarDaysIcon' WHERE code = 'tool-annual-events';
UPDATE tools SET icon_name = 'BellAlertIcon' WHERE code = 'tool-renewal-reminder';
UPDATE tools SET icon_name = 'TrophyIcon' WHERE code = 'tool-cpd-vault';
UPDATE tools SET icon_name = 'MapPinIcon' WHERE code = 'tool-cpd-events';
UPDATE tools SET icon_name = 'IdentificationIcon' WHERE code = 'tool-license-readiness';
UPDATE tools SET icon_name = 'BuildingLibraryIcon' WHERE code = 'tool-governance-assessment';
UPDATE tools SET icon_name = 'DocumentMagnifyingGlassIcon' WHERE code = 'tool-audit-quality';
UPDATE tools SET icon_name = 'BookOpenIcon' WHERE code = 'tool-practical-logbook';
UPDATE tools SET icon_name = 'BriefcaseIcon' WHERE code = 'tool-jobs-board';
UPDATE tools SET icon_name = 'ShieldCheckIcon' WHERE code = 'tool-aml-center';
UPDATE tools SET icon_name = 'UsersIcon' WHERE code = 'tool-beneficial-ownership';
UPDATE tools SET icon_name = 'ClipboardDocumentCheckIcon' WHERE code = 'tool-isqm';
UPDATE tools SET icon_name = 'SparklesIcon' WHERE code = 'tool-ifrs-s1s2';
UPDATE tools SET icon_name = 'ScaleIcon' WHERE code = 'tool-independence-checker';
UPDATE tools SET icon_name = 'HandRaisedIcon' WHERE code = 'tool-engagement-acceptance';
UPDATE tools SET icon_name = 'ClipboardDocumentListIcon' WHERE code = 'tool-ifrs-disclosure';
UPDATE tools SET icon_name = 'BuildingLibraryIcon' WHERE code = 'tool-ipsas';
UPDATE tools SET icon_name = 'BookOpenIcon' WHERE code = 'tool-standards-library';
UPDATE tools SET icon_name = 'UserGroupIcon' WHERE code = 'tool-professional-directory';
UPDATE tools SET icon_name = 'BuildingOffice2Icon' WHERE code = 'tool-training-finder';
UPDATE tools SET icon_name = 'DocumentMagnifyingGlassIcon' WHERE code = 'tool-regulatory-explorer';
UPDATE tools SET icon_name = 'NewspaperIcon' WHERE code = 'tool-icpar-news';
