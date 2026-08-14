/**
 * ============================================================
 * TAXIQ AFRICA — CENTRALIZED MOCK DATA & SUPABASE-READY TYPES
 * ============================================================
 *
 * This file is the single source of truth for ALL mock data
 * used across the app. Every dataset here maps 1-to-1 with a
 * planned Supabase table. Field names, types, and relationships
 * are locked so Claude Code can generate migrations directly.
 *
 * TABLE MAP
 * ─────────────────────────────────────────────────────────────
 * MockUser            → users
 * MockUserProfile     → user_profiles
 * MockCpdRecord       → cpd_records
 * MockQuizSession     → quiz_sessions
 * MockPaperProgress   → paper_progress
 * MockToolUsage       → tool_usage
 * MockCalcHistory     → calculator_history
 * MockEvent           → events
 * MockActivityItem    → activity_feed
 * MockFirmMember      → firm_members
 * MockInvite          → firm_invites
 * MockToolAccess      → firm_tool_access
 * MockSubscription    → subscriptions
 * MockInvoice         → invoices
 * MockPaymentMethod   → payment_methods
 * MockNotification    → notifications (user_preferences)
 * MockAdminKpi        → admin_kpi_snapshots
 * MockTopTool         → admin_top_tools
 * ============================================================
 */

// ─── Shared Enums / Union Types ──────────────────────────────────────────────

export type UserRole = 'free' | 'student' | 'practitioner' | 'firm';
export type FirmRole = 'Admin' | 'Manager' | 'Member' | 'Viewer';
export type MemberStatus = 'Active' | 'Pending' | 'Inactive';
export type InviteStatus = 'Pending' | 'Accepted' | 'Expired' | 'Revoked';
export type PaperStatus = 'passed' | 'in-progress' | 'not-started';
export type PaperLevel = 'Foundation' | 'Intermediate' | 'Advanced';
export type ActivityType = 'quiz' | 'tool' | 'study' | 'achievement' | 'paper';
export type EventType = 'CPD' | 'Deadline' | 'Exam' | 'Workshop';
export type SubscriptionStatus = 'active' | 'cancelled' | 'past_due' | 'trialing';
export type InvoiceStatus = 'paid' | 'pending' | 'failed';
export type ExamBody = 'ICPAR' | 'ICPAK' | 'ICPAU' | 'NBAA';
export type Country = 'Rwanda' | 'Kenya' | 'Uganda' | 'Tanzania';
export type TrendDirection = 'up' | 'down' | 'flat';
export type ToolCategory =
  | 'Calculator'
  | 'Quiz'
  | 'Learning'
  | 'Compliance'
  | 'Research'
  | 'Payroll';

// ─── users ───────────────────────────────────────────────────────────────────
// Supabase table: users (extends auth.users)

export interface MockUser {
  id: string; // uuid — maps to auth.users.id
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string; // ISO 8601
  updated_at: string;
}

// ─── user_profiles ────────────────────────────────────────────────────────────
// Supabase table: user_profiles (1-to-1 with users)

export interface MockUserProfile {
  id: string; // uuid — FK → users.id
  full_name: string;
  email: string;
  phone: string;
  job_title: string;
  organization: string;
  membership_id: string; // e.g. ICPAR-TC-2024-0081
  timezone: string; // e.g. Africa/Kigali
  bio: string;
  avatar_initials: string; // 2-char fallback, e.g. "CU"
  country: Country;
  exam_body: ExamBody;
  created_at: string;
  updated_at: string;
}

export const MOCK_USER_PROFILE: MockUserProfile = {
  id: 'user-001',
  full_name: 'Claudine Uwimana',
  email: 'c.uwimana@taxiq.africa',
  phone: '+250 788 123 456',
  job_title: 'Team Coordinator',
  organization: 'ICPAR Firm — Kigali',
  membership_id: 'ICPAR-TC-2024-0081',
  timezone: 'Africa/Kigali',
  bio: 'Managing CPD compliance and tool access for a team of 14 practitioners across Rwanda.',
  avatar_initials: 'CU',
  country: 'Rwanda',
  exam_body: 'ICPAR',
  created_at: '2024-01-15T08:00:00Z',
  updated_at: '2026-07-28T10:30:00Z',
};

// ─── cpd_records ─────────────────────────────────────────────────────────────
// Supabase table: cpd_records

export interface MockCpdRecord {
  id: string; // uuid
  user_id: string; // FK → users.id
  year: number; // e.g. 2026
  hours_completed: number;
  hours_required: number; // typically 40
  structured_hours: number;
  structured_hours_min: number; // typically 20
  unstructured_hours: number;
  is_at_risk: boolean; // computed: hours_completed < hours_required * 0.5
  created_at: string;
  updated_at: string;
}

export const MOCK_CPD_RECORD: MockCpdRecord = {
  id: 'cpd-001',
  user_id: 'user-001',
  year: 2026,
  hours_completed: 12,
  hours_required: 40,
  structured_hours: 8,
  structured_hours_min: 20,
  unstructured_hours: 4,
  is_at_risk: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-07-28T10:30:00Z',
};

// ─── quiz_sessions ────────────────────────────────────────────────────────────
// Supabase table: quiz_sessions

export interface MockQuizSession {
  id: string; // uuid
  user_id: string; // FK → users.id
  session_date: string; // ISO 8601 date string, e.g. "2026-07-01"
  score_pct: number; // 0–100
  questions_answered: number;
  paper_code: string; // e.g. "F2.4"
  paper_name: string; // e.g. "Taxation"
  pass_rate_benchmark: number; // e.g. 58 (ICPAR benchmark)
  passed: boolean; // score_pct >= pass_rate_benchmark
  created_at: string;
}

export const MOCK_QUIZ_SESSIONS: MockQuizSession[] = [
  {
    id: 'qs-001',
    user_id: 'user-001',
    session_date: '2026-07-01',
    score_pct: 52,
    questions_answered: 15,
    paper_code: 'F1.3',
    paper_name: 'Financial Accounting',
    pass_rate_benchmark: 58,
    passed: false,
    created_at: '2026-07-01T09:00:00Z',
  },
  {
    id: 'qs-002',
    user_id: 'user-001',
    session_date: '2026-07-05',
    score_pct: 58,
    questions_answered: 20,
    paper_code: 'F2.4',
    paper_name: 'Taxation',
    pass_rate_benchmark: 58,
    passed: true,
    created_at: '2026-07-05T14:00:00Z',
  },
  {
    id: 'qs-003',
    user_id: 'user-001',
    session_date: '2026-07-09',
    score_pct: 61,
    questions_answered: 18,
    paper_code: 'F1.3',
    paper_name: 'Financial Accounting',
    pass_rate_benchmark: 58,
    passed: true,
    created_at: '2026-07-09T10:00:00Z',
  },
  {
    id: 'qs-004',
    user_id: 'user-001',
    session_date: '2026-07-13',
    score_pct: 55,
    questions_answered: 25,
    paper_code: 'F2.4',
    paper_name: 'Taxation',
    pass_rate_benchmark: 58,
    passed: false,
    created_at: '2026-07-13T11:00:00Z',
  },
  {
    id: 'qs-005',
    user_id: 'user-001',
    session_date: '2026-07-17',
    score_pct: 67,
    questions_answered: 20,
    paper_code: 'I1.4',
    paper_name: 'Auditing',
    pass_rate_benchmark: 58,
    passed: true,
    created_at: '2026-07-17T09:30:00Z',
  },
  {
    id: 'qs-006',
    user_id: 'user-001',
    session_date: '2026-07-20',
    score_pct: 72,
    questions_answered: 22,
    paper_code: 'F2.4',
    paper_name: 'Taxation',
    pass_rate_benchmark: 58,
    passed: true,
    created_at: '2026-07-20T15:00:00Z',
  },
  {
    id: 'qs-007',
    user_id: 'user-001',
    session_date: '2026-07-24',
    score_pct: 69,
    questions_answered: 18,
    paper_code: 'F1.3',
    paper_name: 'Financial Accounting',
    pass_rate_benchmark: 58,
    passed: true,
    created_at: '2026-07-24T10:00:00Z',
  },
  {
    id: 'qs-008',
    user_id: 'user-001',
    session_date: '2026-07-28',
    score_pct: 74,
    questions_answered: 30,
    paper_code: 'F2.4',
    paper_name: 'Taxation',
    pass_rate_benchmark: 58,
    passed: true,
    created_at: '2026-07-28T08:00:00Z',
  },
];

// ─── paper_progress ───────────────────────────────────────────────────────────
// Supabase table: paper_progress

export interface MockPaperProgress {
  id: string; // uuid
  user_id: string; // FK → users.id
  paper_code: string; // e.g. "F1.1"
  paper_name: string;
  level: PaperLevel;
  status: PaperStatus;
  score_pct: number | null; // null if not yet passed
  sitting_date: string | null; // ISO date of exam sitting, null if not sat
  created_at: string;
  updated_at: string;
}

export const MOCK_PAPER_PROGRESS: MockPaperProgress[] = [
  {
    id: 'pp-001',
    user_id: 'user-001',
    paper_code: 'F1.1',
    paper_name: 'Business Mathematics & QM',
    level: 'Foundation',
    status: 'passed',
    score_pct: 72,
    sitting_date: '2026-06-01',
    created_at: '2026-06-01T00:00:00Z',
    updated_at: '2026-06-15T00:00:00Z',
  },
  {
    id: 'pp-002',
    user_id: 'user-001',
    paper_code: 'F1.2',
    paper_name: 'Introduction to Law',
    level: 'Foundation',
    status: 'passed',
    score_pct: 68,
    sitting_date: '2026-06-01',
    created_at: '2026-06-01T00:00:00Z',
    updated_at: '2026-06-15T00:00:00Z',
  },
  {
    id: 'pp-003',
    user_id: 'user-001',
    paper_code: 'F1.3',
    paper_name: 'Financial Accounting',
    level: 'Foundation',
    status: 'passed',
    score_pct: 61,
    sitting_date: '2026-06-01',
    created_at: '2026-06-01T00:00:00Z',
    updated_at: '2026-06-15T00:00:00Z',
  },
  {
    id: 'pp-004',
    user_id: 'user-001',
    paper_code: 'F1.4',
    paper_name: 'Business Management & Ethics',
    level: 'Foundation',
    status: 'in-progress',
    score_pct: null,
    sitting_date: null,
    created_at: '2026-07-01T00:00:00Z',
    updated_at: '2026-07-01T00:00:00Z',
  },
  {
    id: 'pp-005',
    user_id: 'user-001',
    paper_code: 'F2.4',
    paper_name: 'Taxation',
    level: 'Foundation',
    status: 'in-progress',
    score_pct: null,
    sitting_date: null,
    created_at: '2026-07-01T00:00:00Z',
    updated_at: '2026-07-01T00:00:00Z',
  },
  {
    id: 'pp-006',
    user_id: 'user-001',
    paper_code: 'F2.1',
    paper_name: 'Management Accounting',
    level: 'Foundation',
    status: 'not-started',
    score_pct: null,
    sitting_date: null,
    created_at: '2026-07-01T00:00:00Z',
    updated_at: '2026-07-01T00:00:00Z',
  },
  {
    id: 'pp-007',
    user_id: 'user-001',
    paper_code: 'F2.2',
    paper_name: 'Economics & Business Environment',
    level: 'Foundation',
    status: 'not-started',
    score_pct: null,
    sitting_date: null,
    created_at: '2026-07-01T00:00:00Z',
    updated_at: '2026-07-01T00:00:00Z',
  },
  {
    id: 'pp-008',
    user_id: 'user-001',
    paper_code: 'F2.3',
    paper_name: 'Information Systems',
    level: 'Foundation',
    status: 'not-started',
    score_pct: null,
    sitting_date: null,
    created_at: '2026-07-01T00:00:00Z',
    updated_at: '2026-07-01T00:00:00Z',
  },
];

// ─── tool_usage ───────────────────────────────────────────────────────────────
// Supabase table: tool_usage

export interface MockToolUsage {
  id: string; // uuid
  user_id: string; // FK → users.id
  tool_id: string; // FK → tools.id (from tools.ts)
  tool_name: string;
  tool_category: string;
  tool_href: string;
  last_used_at: string; // ISO 8601
  use_count: number;
  created_at: string;
}

export const MOCK_RECENT_TOOL_USAGE: MockToolUsage[] = [
  {
    id: 'tu-001',
    user_id: 'user-001',
    tool_id: 'tool-tax-calculator',
    tool_name: 'PAYE Calculator',
    tool_category: 'Calculate',
    tool_href: '/tool-interface-screen',
    last_used_at: '2026-07-28T06:00:00Z',
    use_count: 14,
    created_at: '2026-01-15T00:00:00Z',
  },
  {
    id: 'tu-002',
    user_id: 'user-001',
    tool_id: 'tool-learning-modules',
    tool_name: 'Quiz Zone',
    tool_category: 'Exam Prep',
    tool_href: '/learning-exam-prep-hub',
    last_used_at: '2026-07-27T14:00:00Z',
    use_count: 8,
    created_at: '2026-02-01T00:00:00Z',
  },
  {
    id: 'tu-003',
    user_id: 'user-001',
    tool_id: 'tool-paper-mapper',
    tool_name: 'CPA Paper Mapper',
    tool_category: 'Getting Started',
    tool_href: '/learning-exam-prep-hub',
    last_used_at: '2026-07-27T10:00:00Z',
    use_count: 5,
    created_at: '2026-03-01T00:00:00Z',
  },
  {
    id: 'tu-004',
    user_id: 'user-001',
    tool_id: 'tool-learning-modules',
    tool_name: 'Study Materials Hub',
    tool_category: 'Learn',
    tool_href: '/learning-exam-prep-hub',
    last_used_at: '2026-07-26T09:00:00Z',
    use_count: 11,
    created_at: '2026-03-15T00:00:00Z',
  },
  {
    id: 'tu-005',
    user_id: 'user-001',
    tool_id: 'tool-dta-calculator',
    tool_name: 'Country Compare',
    tool_category: 'Analyze',
    tool_href: '/tool-interface-screen',
    last_used_at: '2026-07-25T11:00:00Z',
    use_count: 3,
    created_at: '2026-04-01T00:00:00Z',
  },
];

// ─── calculator_history ───────────────────────────────────────────────────────
// Supabase table: calculator_history

export interface MockCalcHistory {
  id: string; // uuid
  user_id: string; // FK → users.id
  tool_id: string; // FK → tools.id
  tool_name: string;
  inputs_summary: string; // human-readable summary of inputs
  result_summary: string; // human-readable summary of result
  country: Country | 'Multi';
  calculated_at: string; // ISO 8601
  created_at: string;
}

export const MOCK_CALC_HISTORY: MockCalcHistory[] = [
  {
    id: 'ch-001',
    user_id: 'user-001',
    tool_id: 'tool-tax-calculator',
    tool_name: 'PAYE Calculator',
    inputs_summary: 'Gross: RWF 850,000 · Rwanda',
    result_summary: 'Net: RWF 742,500 · Tax: RWF 107,500',
    country: 'Rwanda',
    calculated_at: '2026-07-28T08:00:00Z',
    created_at: '2026-07-28T08:00:00Z',
  },
  {
    id: 'ch-002',
    user_id: 'user-001',
    tool_id: 'tool-tax-calculator',
    tool_name: 'VAT Calculator',
    inputs_summary: 'Taxable amount: RWF 500,000 (18%)',
    result_summary: 'VAT: RWF 90,000 · Total: RWF 590,000',
    country: 'Rwanda',
    calculated_at: '2026-07-25T11:00:00Z',
    created_at: '2026-07-25T11:00:00Z',
  },
  {
    id: 'ch-003',
    user_id: 'user-001',
    tool_id: 'tool-tax-calculator',
    tool_name: 'CIT Calculator',
    inputs_summary: 'Taxable profit: RWF 2,000,000 (28%)',
    result_summary: 'CIT: RWF 560,000',
    country: 'Rwanda',
    calculated_at: '2026-07-22T14:00:00Z',
    created_at: '2026-07-22T14:00:00Z',
  },
  {
    id: 'ch-004',
    user_id: 'user-001',
    tool_id: 'tool-tax-calculator',
    tool_name: 'WHT Calculator',
    inputs_summary: 'Payment: RWF 300,000 (15%)',
    result_summary: 'WHT: RWF 45,000',
    country: 'Rwanda',
    calculated_at: '2026-07-20T10:00:00Z',
    created_at: '2026-07-20T10:00:00Z',
  },
  {
    id: 'ch-005',
    user_id: 'user-001',
    tool_id: 'tool-dta-calculator',
    tool_name: 'Country Compare',
    inputs_summary: 'Rwanda vs Kenya CIT comparison',
    result_summary: '28% vs 30%',
    country: 'Multi',
    calculated_at: '2026-07-18T09:00:00Z',
    created_at: '2026-07-18T09:00:00Z',
  },
];

// ─── events ───────────────────────────────────────────────────────────────────
// Supabase table: events

export interface MockEvent {
  id: string; // uuid
  name: string;
  event_date: string; // ISO date string, e.g. "2026-08-15"
  cpd_hours: number; // 0 if not a CPD event
  event_type: EventType;
  is_urgent: boolean;
  description: string | null;
  created_at: string;
}

export const MOCK_EVENTS: MockEvent[] = [
  {
    id: 'ev-001',
    name: 'Tax Update Seminar',
    event_date: '2026-08-15',
    cpd_hours: 3,
    event_type: 'CPD',
    is_urgent: false,
    description: 'Annual RRA tax update for practitioners',
    created_at: '2026-06-01T00:00:00Z',
  },
  {
    id: 'ev-002',
    name: 'IFRS Update Workshop',
    event_date: '2026-07-30',
    cpd_hours: 4,
    event_type: 'Workshop',
    is_urgent: true,
    description: 'IFRS 17 and IFRS 9 updates for 2026',
    created_at: '2026-06-01T00:00:00Z',
  },
  {
    id: 'ev-003',
    name: 'PSATF 2026',
    event_date: '2026-10-10',
    cpd_hours: 6,
    event_type: 'CPD',
    is_urgent: false,
    description: 'Public Sector Accounting and Finance Training Forum',
    created_at: '2026-06-01T00:00:00Z',
  },
  {
    id: 'ev-004',
    name: 'ATC 2026',
    event_date: '2026-11-14',
    cpd_hours: 8,
    event_type: 'CPD',
    is_urgent: false,
    description: 'Annual Tax Conference',
    created_at: '2026-06-01T00:00:00Z',
  },
  {
    id: 'ev-005',
    name: 'Dec Exam Registration Closes',
    event_date: '2026-09-30',
    cpd_hours: 0,
    event_type: 'Deadline',
    is_urgent: true,
    description: 'Last day to register for December 2026 ICPAR sitting',
    created_at: '2026-06-01T00:00:00Z',
  },
];

// ─── activity_feed ────────────────────────────────────────────────────────────
// Supabase table: activity_feed

export interface MockActivityItem {
  id: string; // uuid
  user_id: string; // FK → users.id
  activity_type: ActivityType;
  title: string;
  detail: string;
  occurred_at: string; // ISO 8601 — used for display (relative time computed client-side)
  created_at: string;
}

export const MOCK_ACTIVITY_FEED: MockActivityItem[] = [
  {
    id: 'act-001',
    user_id: 'user-001',
    activity_type: 'quiz',
    title: 'Completed Quiz Session — F2.4 Taxation',
    detail: '30 questions · 74% score · above ICPAR pass rate',
    occurred_at: '2026-07-28T06:00:00Z',
    created_at: '2026-07-28T06:00:00Z',
  },
  {
    id: 'act-002',
    user_id: 'user-001',
    activity_type: 'tool',
    title: 'Used PAYE Calculator',
    detail: 'Calculated payroll for 4 employees · Rwanda 2026 rates',
    occurred_at: '2026-07-28T05:00:00Z',
    created_at: '2026-07-28T05:00:00Z',
  },
  {
    id: 'act-003',
    user_id: 'user-001',
    activity_type: 'study',
    title: 'Reviewed F1.3 Financial Accounting Study Materials',
    detail: 'Topics: IFRS Standards, Double Entry, Trial Balance',
    occurred_at: '2026-07-27T10:00:00Z',
    created_at: '2026-07-27T10:00:00Z',
  },
  {
    id: 'act-004',
    user_id: 'user-001',
    activity_type: 'achievement',
    title: 'Milestone reached — First 100 Quiz Questions',
    detail: 'Answered 100 questions across Foundation level papers',
    occurred_at: '2026-07-27T00:00:00Z',
    created_at: '2026-07-27T00:00:00Z',
  },
  {
    id: 'act-005',
    user_id: 'user-001',
    activity_type: 'paper',
    title: 'Marked F1.3 Financial Accounting as Passed',
    detail: 'Score: 61% · June 2026 sitting · ICPAR pass rate: 61%',
    occurred_at: '2026-07-26T00:00:00Z',
    created_at: '2026-07-26T00:00:00Z',
  },
  {
    id: 'act-006',
    user_id: 'user-001',
    activity_type: 'quiz',
    title: 'Completed Quiz Session — I1.4 Auditing',
    detail: '22 questions · 69% score',
    occurred_at: '2026-07-24T10:00:00Z',
    created_at: '2026-07-24T10:00:00Z',
  },
  {
    id: 'act-007',
    user_id: 'user-001',
    activity_type: 'tool',
    title: 'Used Country Compare — EAC Tax Rates',
    detail: 'Compared Rwanda, Kenya, Uganda, Tanzania CIT and VAT rates',
    occurred_at: '2026-07-25T11:00:00Z',
    created_at: '2026-07-25T11:00:00Z',
  },
];

// ─── firm_members ─────────────────────────────────────────────────────────────
// Supabase table: firm_members

export interface MockFirmMember {
  id: string; // uuid
  firm_id: string; // FK → firms.id
  user_id: string; // FK → users.id (null if invite not yet accepted)
  name: string;
  email: string;
  role: FirmRole;
  status: MemberStatus;
  country: Country;
  exam_body: ExamBody;
  cpd_hours: number;
  cpd_target: number;
  tools_used: number;
  quiz_score: number; // latest quiz score percentage, 0 if never attempted
  last_active_at: string | null; // ISO 8601, null if never active
  avatar_initials: string; // 2-char, e.g. "AN"
  created_at: string;
  updated_at: string;
}

export const MOCK_FIRM_MEMBERS: MockFirmMember[] = [
  {
    id: 'fm-001',
    firm_id: 'firm-001',
    user_id: 'user-001',
    name: 'Amara Nkurunziza',
    email: 'amara@kigalifirm.rw',
    role: 'Admin',
    status: 'Active',
    country: 'Rwanda',
    exam_body: 'ICPAR',
    cpd_hours: 28,
    cpd_target: 40,
    tools_used: 18,
    quiz_score: 84,
    last_active_at: '2026-07-28T06:00:00Z',
    avatar_initials: 'AN',
    created_at: '2025-01-15T00:00:00Z',
    updated_at: '2026-07-28T06:00:00Z',
  },
  {
    id: 'fm-002',
    firm_id: 'firm-001',
    user_id: 'user-002',
    name: 'David Ochieng',
    email: 'david@kigalifirm.rw',
    role: 'Manager',
    status: 'Active',
    country: 'Kenya',
    exam_body: 'ICPAK',
    cpd_hours: 35,
    cpd_target: 40,
    tools_used: 22,
    quiz_score: 91,
    last_active_at: '2026-07-27T00:00:00Z',
    avatar_initials: 'DO',
    created_at: '2025-01-15T00:00:00Z',
    updated_at: '2026-07-27T00:00:00Z',
  },
  {
    id: 'fm-003',
    firm_id: 'firm-001',
    user_id: 'user-003',
    name: 'Grace Nakato',
    email: 'grace@kigalifirm.rw',
    role: 'Member',
    status: 'Active',
    country: 'Uganda',
    exam_body: 'ICPAU',
    cpd_hours: 14,
    cpd_target: 40,
    tools_used: 9,
    quiz_score: 72,
    last_active_at: '2026-07-25T00:00:00Z',
    avatar_initials: 'GN',
    created_at: '2025-02-01T00:00:00Z',
    updated_at: '2026-07-25T00:00:00Z',
  },
  {
    id: 'fm-004',
    firm_id: 'firm-001',
    user_id: null as unknown as string,
    name: 'Samuel Mwangi',
    email: 'samuel@kigalifirm.rw',
    role: 'Member',
    status: 'Pending',
    country: 'Kenya',
    exam_body: 'ICPAK',
    cpd_hours: 0,
    cpd_target: 40,
    tools_used: 0,
    quiz_score: 0,
    last_active_at: null,
    avatar_initials: 'SM',
    created_at: '2026-07-28T00:00:00Z',
    updated_at: '2026-07-28T00:00:00Z',
  },
  {
    id: 'fm-005',
    firm_id: 'firm-001',
    user_id: 'user-005',
    name: 'Fatuma Hassan',
    email: 'fatuma@kigalifirm.rw',
    role: 'Viewer',
    status: 'Active',
    country: 'Tanzania',
    exam_body: 'NBAA',
    cpd_hours: 20,
    cpd_target: 40,
    tools_used: 11,
    quiz_score: 78,
    last_active_at: '2026-07-28T03:00:00Z',
    avatar_initials: 'FH',
    created_at: '2025-03-01T00:00:00Z',
    updated_at: '2026-07-28T03:00:00Z',
  },
  {
    id: 'fm-006',
    firm_id: 'firm-001',
    user_id: 'user-006',
    name: 'Patrick Uwimana',
    email: 'patrick@kigalifirm.rw',
    role: 'Member',
    status: 'Inactive',
    country: 'Rwanda',
    exam_body: 'ICPAR',
    cpd_hours: 8,
    cpd_target: 40,
    tools_used: 4,
    quiz_score: 61,
    last_active_at: '2026-07-14T00:00:00Z',
    avatar_initials: 'PU',
    created_at: '2025-04-01T00:00:00Z',
    updated_at: '2026-07-14T00:00:00Z',
  },
];

// ─── firm_invites ─────────────────────────────────────────────────────────────
// Supabase table: firm_invites

export interface MockInvite {
  id: string; // uuid
  firm_id: string; // FK → firms.id
  email: string;
  role: FirmRole;
  status: InviteStatus;
  sent_at: string; // ISO 8601
  expires_at: string; // ISO 8601
  accepted_at: string | null; // ISO 8601, null if not yet accepted
  sent_by_name: string; // denormalized for display
  invite_token: string; // used to construct invite link
  resend_count: number;
  created_at: string;
}

export const MOCK_INVITES: MockInvite[] = [
  {
    id: 'inv-001',
    firm_id: 'firm-001',
    email: 'samuel@kigalifirm.rw',
    role: 'Member',
    status: 'Pending',
    sent_at: '2026-07-28T09:14:00Z',
    expires_at: '2026-08-04T09:14:00Z',
    accepted_at: null,
    sent_by_name: 'Amara Nkurunziza',
    invite_token: 'abc123',
    resend_count: 0,
    created_at: '2026-07-28T09:14:00Z',
  },
  {
    id: 'inv-002',
    firm_id: 'firm-001',
    email: 'claire.uwase@kigalifirm.rw',
    role: 'Manager',
    status: 'Pending',
    sent_at: '2026-07-27T14:30:00Z',
    expires_at: '2026-08-03T14:30:00Z',
    accepted_at: null,
    sent_by_name: 'Amara Nkurunziza',
    invite_token: 'def456',
    resend_count: 1,
    created_at: '2026-07-27T14:30:00Z',
  },
  {
    id: 'inv-003',
    firm_id: 'firm-001',
    email: 'jean.baptiste@kigalifirm.rw',
    role: 'Viewer',
    status: 'Pending',
    sent_at: '2026-07-25T11:00:00Z',
    expires_at: '2026-08-01T11:00:00Z',
    accepted_at: null,
    sent_by_name: 'David Ochieng',
    invite_token: 'ghi789',
    resend_count: 2,
    created_at: '2026-07-25T11:00:00Z',
  },
  {
    id: 'inv-004',
    firm_id: 'firm-001',
    email: 'alice.mutoni@kigalifirm.rw',
    role: 'Member',
    status: 'Accepted',
    sent_at: '2026-07-20T10:00:00Z',
    expires_at: '2026-07-27T10:00:00Z',
    accepted_at: '2026-07-21T08:45:00Z',
    sent_by_name: 'Amara Nkurunziza',
    invite_token: 'jkl012',
    resend_count: 0,
    created_at: '2026-07-20T10:00:00Z',
  },
  {
    id: 'inv-005',
    firm_id: 'firm-001',
    email: 'eric.habimana@kigalifirm.rw',
    role: 'Member',
    status: 'Accepted',
    sent_at: '2026-07-15T16:20:00Z',
    expires_at: '2026-07-22T16:20:00Z',
    accepted_at: '2026-07-16T09:10:00Z',
    sent_by_name: 'David Ochieng',
    invite_token: 'mno345',
    resend_count: 0,
    created_at: '2026-07-15T16:20:00Z',
  },
  {
    id: 'inv-006',
    firm_id: 'firm-001',
    email: 'old.contact@external.com',
    role: 'Viewer',
    status: 'Expired',
    sent_at: '2026-07-01T09:00:00Z',
    expires_at: '2026-07-08T09:00:00Z',
    accepted_at: null,
    sent_by_name: 'Amara Nkurunziza',
    invite_token: 'pqr678',
    resend_count: 1,
    created_at: '2026-07-01T09:00:00Z',
  },
  {
    id: 'inv-007',
    firm_id: 'firm-001',
    email: 'blocked.user@firm.rw',
    role: 'Member',
    status: 'Revoked',
    sent_at: '2026-07-10T13:00:00Z',
    expires_at: '2026-07-17T13:00:00Z',
    accepted_at: null,
    sent_by_name: 'Amara Nkurunziza',
    invite_token: 'stu901',
    resend_count: 0,
    created_at: '2026-07-10T13:00:00Z',
  },
];

// ─── firm_tool_access ─────────────────────────────────────────────────────────
// Supabase table: firm_tool_access

export interface MockFirmToolAccess {
  id: string; // uuid
  firm_id: string; // FK → firms.id
  tool_id: string; // FK → tools.id
  tool_name: string;
  tool_category: string;
  enabled_for_roles: FirmRole[];
  usage_count: number; // total uses by firm members
  created_at: string;
  updated_at: string;
}

export const MOCK_FIRM_TOOL_ACCESS: MockFirmToolAccess[] = [
  {
    id: 'fta-001',
    firm_id: 'firm-001',
    tool_id: 'tool-tax-calculator',
    tool_name: 'PAYE Calculator',
    tool_category: 'Tax',
    enabled_for_roles: ['Admin', 'Manager', 'Member', 'Viewer'],
    usage_count: 142,
    created_at: '2025-01-15T00:00:00Z',
    updated_at: '2026-07-28T00:00:00Z',
  },
  {
    id: 'fta-002',
    firm_id: 'firm-001',
    tool_id: 'tool-tax-calculator',
    tool_name: 'VAT Calculator',
    tool_category: 'Tax',
    enabled_for_roles: ['Admin', 'Manager', 'Member', 'Viewer'],
    usage_count: 98,
    created_at: '2025-01-15T00:00:00Z',
    updated_at: '2026-07-28T00:00:00Z',
  },
  {
    id: 'fta-003',
    firm_id: 'firm-001',
    tool_id: 'tool-tax-calculator',
    tool_name: 'CIT Calculator',
    tool_category: 'Tax',
    enabled_for_roles: ['Admin', 'Manager', 'Member'],
    usage_count: 67,
    created_at: '2025-01-15T00:00:00Z',
    updated_at: '2026-07-28T00:00:00Z',
  },
  {
    id: 'fta-004',
    firm_id: 'firm-001',
    tool_id: 'tool-tax-calculator',
    tool_name: 'WHT Calculator',
    tool_category: 'Tax',
    enabled_for_roles: ['Admin', 'Manager'],
    usage_count: 45,
    created_at: '2025-01-15T00:00:00Z',
    updated_at: '2026-07-28T00:00:00Z',
  },
  {
    id: 'fta-005',
    firm_id: 'firm-001',
    tool_id: 'tool-payroll-register',
    tool_name: 'Payroll Register',
    tool_category: 'Payroll',
    enabled_for_roles: ['Admin', 'Manager'],
    usage_count: 88,
    created_at: '2025-01-15T00:00:00Z',
    updated_at: '2026-07-28T00:00:00Z',
  },
  {
    id: 'fta-006',
    firm_id: 'firm-001',
    tool_id: 'tool-dta-calculator',
    tool_name: 'Country Compare',
    tool_category: 'Research',
    enabled_for_roles: ['Admin', 'Manager', 'Member', 'Viewer'],
    usage_count: 34,
    created_at: '2025-01-15T00:00:00Z',
    updated_at: '2026-07-28T00:00:00Z',
  },
  {
    id: 'fta-007',
    firm_id: 'firm-001',
    tool_id: 'tool-penalty-calculator',
    tool_name: 'Penalty Calculator',
    tool_category: 'Compliance',
    enabled_for_roles: ['Admin', 'Manager', 'Member'],
    usage_count: 29,
    created_at: '2025-01-15T00:00:00Z',
    updated_at: '2026-07-28T00:00:00Z',
  },
  {
    id: 'fta-008',
    firm_id: 'firm-001',
    tool_id: 'tool-learning-modules',
    tool_name: 'Quiz Zone',
    tool_category: 'Learning',
    enabled_for_roles: ['Admin', 'Manager', 'Member', 'Viewer'],
    usage_count: 201,
    created_at: '2025-01-15T00:00:00Z',
    updated_at: '2026-07-28T00:00:00Z',
  },
];

// ─── subscriptions ────────────────────────────────────────────────────────────
// Supabase table: subscriptions

export interface MockSubscription {
  id: string; // uuid
  firm_id: string; // FK → firms.id
  plan_id: string; // FK → plans.id
  plan_name: string;
  seats_total: number;
  seats_used: number;
  price_per_seat_usd: number;
  billing_period: 'monthly' | 'annual';
  status: SubscriptionStatus;
  current_period_start: string; // ISO date
  current_period_end: string; // ISO date
  started_at: string; // ISO date
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export const MOCK_SUBSCRIPTION: MockSubscription = {
  id: 'sub-001',
  firm_id: 'firm-001',
  plan_id: 'plan-pro',
  plan_name: 'Firm Pro',
  seats_total: 20,
  seats_used: 14,
  price_per_seat_usd: 19,
  billing_period: 'monthly',
  status: 'active',
  current_period_start: '2026-07-15',
  current_period_end: '2026-08-15',
  started_at: '2025-01-15',
  cancelled_at: null,
  created_at: '2025-01-15T00:00:00Z',
  updated_at: '2026-07-15T00:00:00Z',
};

// ─── invoices ─────────────────────────────────────────────────────────────────
// Supabase table: invoices

export interface MockInvoice {
  id: string; // uuid — also used as invoice number, e.g. "INV-2026-07"
  firm_id: string; // FK → firms.id
  subscription_id: string; // FK → subscriptions.id
  invoice_date: string; // ISO date
  amount_usd: number;
  status: InvoiceStatus;
  description: string;
  seats: number;
  pdf_url: string | null; // null until generated
  created_at: string;
}

export const MOCK_INVOICES: MockInvoice[] = [
  {
    id: 'INV-2026-07',
    firm_id: 'firm-001',
    subscription_id: 'sub-001',
    invoice_date: '2026-07-15',
    amount_usd: 380.0,
    status: 'paid',
    description: 'Firm Pro — 20 seats',
    seats: 20,
    pdf_url: null,
    created_at: '2026-07-15T00:00:00Z',
  },
  {
    id: 'INV-2026-06',
    firm_id: 'firm-001',
    subscription_id: 'sub-001',
    invoice_date: '2026-06-15',
    amount_usd: 380.0,
    status: 'paid',
    description: 'Firm Pro — 20 seats',
    seats: 20,
    pdf_url: null,
    created_at: '2026-06-15T00:00:00Z',
  },
  {
    id: 'INV-2026-05',
    firm_id: 'firm-001',
    subscription_id: 'sub-001',
    invoice_date: '2026-05-15',
    amount_usd: 380.0,
    status: 'paid',
    description: 'Firm Pro — 20 seats',
    seats: 20,
    pdf_url: null,
    created_at: '2026-05-15T00:00:00Z',
  },
  {
    id: 'INV-2026-04',
    firm_id: 'firm-001',
    subscription_id: 'sub-001',
    invoice_date: '2026-04-15',
    amount_usd: 380.0,
    status: 'paid',
    description: 'Firm Pro — 20 seats',
    seats: 20,
    pdf_url: null,
    created_at: '2026-04-15T00:00:00Z',
  },
  {
    id: 'INV-2026-03',
    firm_id: 'firm-001',
    subscription_id: 'sub-001',
    invoice_date: '2026-03-15',
    amount_usd: 285.0,
    status: 'paid',
    description: 'Firm Starter — 15 seats',
    seats: 15,
    pdf_url: null,
    created_at: '2026-03-15T00:00:00Z',
  },
  {
    id: 'INV-2026-02',
    firm_id: 'firm-001',
    subscription_id: 'sub-001',
    invoice_date: '2026-02-15',
    amount_usd: 285.0,
    status: 'paid',
    description: 'Firm Starter — 15 seats',
    seats: 15,
    pdf_url: null,
    created_at: '2026-02-15T00:00:00Z',
  },
];

// ─── payment_methods ──────────────────────────────────────────────────────────
// Supabase table: payment_methods (or managed via Stripe)

export interface MockPaymentMethod {
  id: string; // uuid
  firm_id: string; // FK → firms.id
  card_type: 'Visa' | 'Mastercard' | 'Amex';
  last_four: string; // last 4 digits
  expiry_month: number; // 1–12
  expiry_year: number; // e.g. 2028
  cardholder_name: string;
  billing_email: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export const MOCK_PAYMENT_METHOD: MockPaymentMethod = {
  id: 'pm-001',
  firm_id: 'firm-001',
  card_type: 'Visa',
  last_four: '4242',
  expiry_month: 9,
  expiry_year: 2028,
  cardholder_name: 'Claudine Uwimana',
  billing_email: 'billing@taxiq-kigali.rw',
  is_default: true,
  created_at: '2025-01-15T00:00:00Z',
  updated_at: '2026-01-15T00:00:00Z',
};

// ─── user_notification_preferences ───────────────────────────────────────────
// Supabase table: user_notification_preferences (1-to-1 with users)

export interface MockNotificationPreferences {
  id: string; // uuid
  user_id: string; // FK → users.id
  team_updates: boolean;
  cpd_deadlines: boolean;
  tool_access_changes: boolean;
  weekly_report: boolean;
  member_joins: boolean;
  system_alerts: boolean;
  exam_reminders: boolean;
  new_tools: boolean;
  membership_renewal: boolean;
  tax_updates: boolean;
  email_digest: 'daily' | 'weekly' | 'never';
  created_at: string;
  updated_at: string;
}

export const MOCK_NOTIFICATION_PREFERENCES: MockNotificationPreferences = {
  id: 'np-001',
  user_id: 'user-001',
  team_updates: true,
  cpd_deadlines: true,
  tool_access_changes: true,
  weekly_report: true,
  member_joins: false,
  system_alerts: true,
  exam_reminders: true,
  new_tools: true,
  membership_renewal: true,
  tax_updates: true,
  email_digest: 'weekly',
  created_at: '2024-01-15T00:00:00Z',
  updated_at: '2026-07-01T00:00:00Z',
};

// ─── admin_kpi_snapshots ──────────────────────────────────────────────────────
// Supabase table: admin_kpi_snapshots (aggregated, written by cron/edge function)

export interface MockAdminKpi {
  id: string; // uuid
  period_label: string; // e.g. "July 2026"
  period_start: string; // ISO date
  period_end: string; // ISO date
  active_users: number;
  tool_sessions: number;
  quiz_attempts: number;
  calculator_runs: number;
  user_retention_pct: number; // 0–100
  active_users_delta_pct: number; // e.g. 12 = +12%
  tool_sessions_delta_pct: number;
  quiz_attempts_delta_pct: number;
  calculator_runs_delta_pct: number;
  retention_delta_pct: number;
  created_at: string;
}

export const MOCK_ADMIN_KPI: MockAdminKpi = {
  id: 'akpi-001',
  period_label: 'July 2026',
  period_start: '2026-07-01',
  period_end: '2026-07-31',
  active_users: 4821,
  tool_sessions: 18340,
  quiz_attempts: 9204,
  calculator_runs: 6117,
  user_retention_pct: 61,
  active_users_delta_pct: 12,
  tool_sessions_delta_pct: 8,
  quiz_attempts_delta_pct: 21,
  calculator_runs_delta_pct: -3,
  retention_delta_pct: 5,
  created_at: '2026-08-01T00:00:00Z',
};

// ─── admin_top_tools ──────────────────────────────────────────────────────────
// Supabase table: admin_top_tools (aggregated per period)

export interface MockTopTool {
  id: string; // uuid
  period_label: string; // e.g. "July 2026"
  rank: number;
  tool_id: string; // FK → tools.id
  tool_name: string;
  tool_category: ToolCategory;
  sessions: number;
  growth_pct: number; // e.g. 14 = +14%, -2 = -2%
  created_at: string;
}

export const MOCK_TOP_TOOLS: MockTopTool[] = [
  {
    id: 'att-001',
    period_label: 'July 2026',
    rank: 1,
    tool_id: 'tool-tax-calculator',
    tool_name: 'PAYE Calculator',
    tool_category: 'Calculator',
    sessions: 2324,
    growth_pct: 14,
    created_at: '2026-08-01T00:00:00Z',
  },
  {
    id: 'att-002',
    period_label: 'July 2026',
    rank: 2,
    tool_id: 'tool-tax-calculator',
    tool_name: 'VAT Calculator',
    tool_category: 'Calculator',
    sessions: 1468,
    growth_pct: 9,
    created_at: '2026-08-01T00:00:00Z',
  },
  {
    id: 'att-003',
    period_label: 'July 2026',
    rank: 3,
    tool_id: 'tool-learning-modules',
    tool_name: 'QuizZone — F2.4',
    tool_category: 'Quiz',
    sessions: 1210,
    growth_pct: 31,
    created_at: '2026-08-01T00:00:00Z',
  },
  {
    id: 'att-004',
    period_label: 'July 2026',
    rank: 4,
    tool_id: 'tool-tax-calculator',
    tool_name: 'CIT Calculator',
    tool_category: 'Calculator',
    sessions: 917,
    growth_pct: -2,
    created_at: '2026-08-01T00:00:00Z',
  },
  {
    id: 'att-005',
    period_label: 'July 2026',
    rank: 5,
    tool_id: 'tool-learning-modules',
    tool_name: 'Study Materials',
    tool_category: 'Learning',
    sessions: 876,
    growth_pct: 18,
    created_at: '2026-08-01T00:00:00Z',
  },
  {
    id: 'att-006',
    period_label: 'July 2026',
    rank: 6,
    tool_id: 'tool-learning-modules',
    tool_name: 'Mock Exams',
    tool_category: 'Learning',
    sessions: 741,
    growth_pct: 22,
    created_at: '2026-08-01T00:00:00Z',
  },
  {
    id: 'att-007',
    period_label: 'July 2026',
    rank: 7,
    tool_id: 'tool-payroll-register',
    tool_name: 'Payroll Register',
    tool_category: 'Calculator',
    sessions: 734,
    growth_pct: 5,
    created_at: '2026-08-01T00:00:00Z',
  },
  {
    id: 'att-008',
    period_label: 'July 2026',
    rank: 8,
    tool_id: 'tool-paper-mapper',
    tool_name: 'Paper Mapper',
    tool_category: 'Learning',
    sessions: 612,
    growth_pct: 11,
    created_at: '2026-08-01T00:00:00Z',
  },
];

// ─── firm_analytics_monthly ───────────────────────────────────────────────────
// Supabase table: firm_analytics_monthly (aggregated per firm per month)

export interface MockFirmAnalyticsMonth {
  id: string;
  firm_id: string; // FK → firms.id
  month_label: string; // e.g. "Feb"
  month_start: string; // ISO date
  tool_uses: number;
  quiz_attempts: number;
  cpd_hours_logged: number;
  created_at: string;
}

export const MOCK_FIRM_ANALYTICS: MockFirmAnalyticsMonth[] = [
  {
    id: 'fam-001',
    firm_id: 'firm-001',
    month_label: 'Feb',
    month_start: '2026-02-01',
    tool_uses: 38,
    quiz_attempts: 22,
    cpd_hours_logged: 18,
    created_at: '2026-03-01T00:00:00Z',
  },
  {
    id: 'fam-002',
    firm_id: 'firm-001',
    month_label: 'Mar',
    month_start: '2026-03-01',
    tool_uses: 52,
    quiz_attempts: 31,
    cpd_hours_logged: 24,
    created_at: '2026-04-01T00:00:00Z',
  },
  {
    id: 'fam-003',
    firm_id: 'firm-001',
    month_label: 'Apr',
    month_start: '2026-04-01',
    tool_uses: 61,
    quiz_attempts: 28,
    cpd_hours_logged: 30,
    created_at: '2026-05-01T00:00:00Z',
  },
  {
    id: 'fam-004',
    firm_id: 'firm-001',
    month_label: 'May',
    month_start: '2026-05-01',
    tool_uses: 74,
    quiz_attempts: 45,
    cpd_hours_logged: 38,
    created_at: '2026-06-01T00:00:00Z',
  },
  {
    id: 'fam-005',
    firm_id: 'firm-001',
    month_label: 'Jun',
    month_start: '2026-06-01',
    tool_uses: 89,
    quiz_attempts: 52,
    cpd_hours_logged: 42,
    created_at: '2026-07-01T00:00:00Z',
  },
  {
    id: 'fam-006',
    firm_id: 'firm-001',
    month_label: 'Jul',
    month_start: '2026-07-01',
    tool_uses: 112,
    quiz_attempts: 67,
    cpd_hours_logged: 55,
    created_at: '2026-08-01T00:00:00Z',
  },
];

// ─── Derived constants (used by multiple components) ─────────────────────────

/** ICPAR pass rate benchmark — used in quiz charts and activity feed */
export const ICPAR_PASS_RATE_BENCHMARK = 58;

/** Annual CPD requirement */
export const CPD_ANNUAL_REQUIRED = 40;

/** Minimum structured CPD hours */
export const CPD_STRUCTURED_MIN = 20;

/** December 2026 exam date */
export const ICPAR_DEC_EXAM_DATE = '2026-12-07T08:00:00Z';

/** Firm seat limit for current plan */
export const FIRM_TOTAL_SEATS = 20;
