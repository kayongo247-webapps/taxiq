import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { queryOne, execute } from '@/lib/db/client';
import type { UserRole, Persona } from '@/lib/auth/access';

/**
 * Profile reads and writes.
 *
 * Replaces MOCK_USER_PROFILE and the `taxiq-profile-management` localStorage
 * blob. Only the fields the UI actually renders are selected — no SELECT *.
 */

export interface UserProfile {
  userId: number;
  email: string;
  fullName: string;
  role: UserRole;
  isAdmin: boolean;
  phone: string | null;
  jobTitle: string | null;
  organization: string | null;
  membershipId: string | null;
  timezone: string;
  bio: string | null;
  avatarInitials: string | null;
  country: string | null;
  examBody: string | null;
  persona: Persona | null;
  createdAt: string;
  updatedAt: string | null;
}

interface ProfileRow extends RowDataPacket {
  user_id: number;
  email: string;
  full_name: string;
  role: string;
  is_admin: number;
  phone: string | null;
  job_title: string | null;
  organization: string | null;
  membership_id: string | null;
  timezone: string | null;
  bio: string | null;
  avatar_initials: string | null;
  country: string | null;
  exam_body: string | null;
  persona: string | null;
  created_at: Date;
  updated_at: Date | null;
}

/**
 * Derive two initials when the profile has none stored.
 *
 * Only word-initial LETTERS count. Naively taking the first character of the
 * last whitespace-separated token produced "A(" for "Aline Uwase (demo)" —
 * parenthetical suffixes, honorifics in brackets and trailing punctuation are
 * common enough in real names that this needs to be deliberate.
 */
function initialsFrom(fullName: string): string {
  const letters = fullName
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}]/gu, ''))
    .filter(Boolean);
  if (letters.length === 0) return '?';
  if (letters.length === 1) return letters[0].slice(0, 2).toUpperCase();
  return (letters[0][0] + letters[letters.length - 1][0]).toUpperCase();
}

/** ONE query. */
export async function getProfile(userId: number): Promise<UserProfile | null> {
  const row = await queryOne<ProfileRow>(
    `SELECT u.id AS user_id, u.email, u.full_name, u.role, u.is_admin,
            p.phone, p.job_title, p.organization, p.membership_id, p.timezone,
            p.bio, p.avatar_initials, p.country, p.exam_body, p.persona,
            u.created_at, u.updated_at
       FROM app_users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
      WHERE u.id = ? AND u.is_active = TRUE
      LIMIT 1`,
    [userId]
  );
  if (!row) return null;

  return {
    userId: row.user_id,
    email: row.email,
    fullName: row.full_name,
    role: row.role as UserRole,
    isAdmin: row.is_admin === 1,
    phone: row.phone,
    jobTitle: row.job_title,
    organization: row.organization,
    membershipId: row.membership_id,
    timezone: row.timezone ?? 'Africa/Kigali',
    bio: row.bio,
    avatarInitials: row.avatar_initials ?? initialsFrom(row.full_name),
    country: row.country,
    examBody: row.exam_body,
    persona: (row.persona as Persona | null) ?? null,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at ? row.updated_at.toISOString() : null,
  };
}

export interface ProfileUpdate {
  fullName?: string;
  phone?: string | null;
  jobTitle?: string | null;
  organization?: string | null;
  membershipId?: string | null;
  timezone?: string;
  bio?: string | null;
  country?: string | null;
  examBody?: string | null;
  persona?: Persona | null;
}

/**
 * Update the profile.
 *
 * NOTE what is absent: role, is_admin, email. A user may not raise their own
 * tier, grant themselves admin, or move their account to another address
 * through this path — those are not in the accepted shape at all, so a crafted
 * body cannot reach them.
 */
export async function updateProfile(userId: number, patch: ProfileUpdate): Promise<void> {
  if (patch.fullName !== undefined) {
    await execute(`UPDATE app_users SET full_name = ? WHERE id = ?`, [patch.fullName, userId]);
  }

  // Upsert so a user created before user_profiles existed still gets a row.
  await execute(
    `INSERT INTO user_profiles
       (user_id, phone, job_title, organization, membership_id, timezone, bio, country, exam_body, persona)
     VALUES (?, ?, ?, ?, ?, COALESCE(?, 'Africa/Kigali'), ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       phone         = COALESCE(VALUES(phone), phone),
       job_title     = COALESCE(VALUES(job_title), job_title),
       organization  = COALESCE(VALUES(organization), organization),
       membership_id = COALESCE(VALUES(membership_id), membership_id),
       timezone      = COALESCE(VALUES(timezone), timezone),
       bio           = COALESCE(VALUES(bio), bio),
       country       = COALESCE(VALUES(country), country),
       exam_body     = COALESCE(VALUES(exam_body), exam_body),
       persona       = COALESCE(VALUES(persona), persona)`,
    [
      userId,
      patch.phone ?? null,
      patch.jobTitle ?? null,
      patch.organization ?? null,
      patch.membershipId ?? null,
      patch.timezone ?? null,
      patch.bio ?? null,
      patch.country ?? null,
      patch.examBody ?? null,
      patch.persona ?? null,
    ]
  );
}
