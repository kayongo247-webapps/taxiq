import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { query, decodeJsonColumn } from '@/lib/db/client';

/**
 * The 18-paper ICPAR curriculum + a user's progress against it.
 *
 * Feeds PaperMapper (Phase 6 task f). Curriculum data (fee, study hours,
 * difficulty, topics, exam tip, prerequisites) lives on paper_areas as of
 * migration 020/021 — see 021's header comment for how two paper codes were
 * corrected against Phase 2's guesses.
 */

export interface PaperWithProgress {
  id: number;
  code: string;
  paperCode: string | null;
  name: string;
  level: 'foundation' | 'intermediate' | 'advanced';
  subLevel: string | null;
  feeRwf: number | null;
  studyHours: number | null;
  difficulty: string | null;
  examTip: string | null;
  topics: string[];
  prerequisiteIds: number[];
  status: 'not-started' | 'in-progress' | 'passed';
  scorePct: number | null;
  sittingDate: string | null;
  /** True iff every prerequisite is 'passed' for this user. */
  unlocked: boolean;
  /** Published questions available for this paper. QuizZone uses this to only offer papers that actually have content. */
  questionCount: number;
}

interface PaperRow extends RowDataPacket {
  id: number;
  code: string;
  paper_code: string | null;
  name: string;
  level: string;
  sub_level: string | null;
  fee_rwf: number | null;
  study_hours: number | null;
  difficulty: string | null;
  exam_tip: string | null;
  topics: unknown; // JSON column — mysql2 returns it pre-parsed. See decodeJsonColumn().
  status: string | null;
  score_pct: string | null;
  sitting_date: Date | null;
}
interface PrereqRow extends RowDataPacket {
  paper_area_id: number;
  prerequisite_id: number;
}
interface CountRow extends RowDataPacket {
  paper_area_id: number;
  n: number;
}

/**
 * All 18 papers with this user's progress joined in, plus the full
 * prerequisite graph and published-question counts — 3 queries total
 * (papers+progress in one, prerequisites, question counts), independent of
 * how many papers or prerequisite edges exist.
 */
export async function getPaperAreasWithProgress(userId: number): Promise<PaperWithProgress[]> {
  const [papers, prereqs, counts] = await Promise.all([
    query<PaperRow>(
      `SELECT pa.id, pa.code, pa.paper_code, pa.name, el.code AS level, pa.sub_level,
              pa.fee_rwf, pa.study_hours, pa.difficulty, pa.exam_tip, pa.topics,
              up.status, up.score_pct, up.sitting_date
         FROM paper_areas pa
         JOIN exam_levels el ON el.id = pa.level_id
         JOIN professional_bodies pb ON pb.id = pa.body_id
         LEFT JOIN user_progress up ON up.paper_area_id = pa.id AND up.user_id = ?
        WHERE pb.code = 'icpar'
        ORDER BY pa.sort_order`,
      [userId]
    ),
    query<PrereqRow>(`SELECT paper_area_id, prerequisite_id FROM paper_area_prerequisites`),
    query<CountRow>(
      `SELECT paper_area_id, COUNT(*) AS n FROM question_bank WHERE status = 'published' GROUP BY paper_area_id`
    ),
  ]);
  const countByPaper = new Map(counts.map((c) => [c.paper_area_id, c.n]));

  const passedIds = new Set(papers.filter((p) => p.status === 'passed').map((p) => p.id));

  const prereqsByPaper = new Map<number, number[]>();
  for (const r of prereqs) {
    const list = prereqsByPaper.get(r.paper_area_id) ?? [];
    list.push(r.prerequisite_id);
    prereqsByPaper.set(r.paper_area_id, list);
  }

  return papers.map((p) => {
    const prerequisiteIds = prereqsByPaper.get(p.id) ?? [];
    return {
      id: p.id,
      code: p.code,
      paperCode: p.paper_code,
      name: p.name,
      level: p.level as PaperWithProgress['level'],
      subLevel: p.sub_level,
      feeRwf: p.fee_rwf,
      studyHours: p.study_hours,
      difficulty: p.difficulty,
      examTip: p.exam_tip,
      topics: decodeJsonColumn<string[]>(p.topics, []),
      prerequisiteIds,
      status: (p.status as PaperWithProgress['status']) ?? 'not-started',
      scorePct: p.score_pct === null ? null : Number(p.score_pct),
      sittingDate: p.sitting_date ? p.sitting_date.toISOString().slice(0, 10) : null,
      unlocked: prerequisiteIds.every((id) => passedIds.has(id)),
      questionCount: countByPaper.get(p.id) ?? 0,
    };
  });
}
