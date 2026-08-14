'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircleIcon,
  XCircleIcon,
  PencilSquareIcon,
  ArrowUpTrayIcon,
  ClockIcon,
  ArrowsRightLeftIcon,
} from '@heroicons/react/24/outline';
import { Skeleton, EmptyState } from '@/components/states/DataStates';
import { useElevatedFetch } from '../useElevatedFetch';
import ReauthModal from '../ReauthModal';

type Status = 'draft' | 'reviewed' | 'published' | 'retired';

interface QueueItem {
  id: number;
  paperCode: string | null;
  questionText: string;
  topic: string | null;
  difficulty: string;
  status: Status;
  version: number;
  updatedAt: string;
  lastReviewDecision: string | null;
  lastReviewNotes: string | null;
}
interface OptionDetail {
  id: number;
  label: string;
  text: string;
  isCorrect: boolean;
}
interface QuestionDetail {
  id: number;
  questionText: string;
  explanationText: string | null;
  topic: string | null;
  difficulty: string;
  status: Status;
  version: number;
  options: OptionDetail[];
  revisions: { version: number; editedBy: string | null; editedAt: string }[];
}

const STATUS_COLOR: Record<Status, string> = {
  draft: 'bg-muted text-muted-foreground',
  reviewed: 'bg-primary/10 text-primary',
  published: 'bg-success/10 text-success',
  retired: 'bg-danger/10 text-danger',
};

/**
 * The review queue, a question's detail + diff view, and bulk import — the
 * three things rule (d) says the mock does not cover. Built for volume: server
 * pagination (lib/admin/questions.ts::listReviewQueue), not a client-side
 * filter over everything.
 */
export default function ContentSection() {
  const { run, reauthModalOpen, reauthing, reauthError, submitPassword, cancelReauth } =
    useElevatedFetch();

  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<Status | ''>('draft');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showImport, setShowImport] = useState(false);

  const pageSize = 20;

  const loadQueue = useCallback(() => {
    setItems(null);
    const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (statusFilter) qs.set('status', statusFilter);
    if (search.trim()) qs.set('search', search.trim());
    fetch(`/api/admin/questions?${qs}`, { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d: { items: QueueItem[]; total: number }) => {
        setItems(d.items);
        setTotal(d.total);
      });
  }, [page, statusFilter, search]);
  useEffect(loadQueue, [loadQueue]);

  return (
    <div className="flex flex-col gap-5">
      <ReauthModal
        open={reauthModalOpen}
        busy={reauthing}
        error={reauthError}
        onSubmit={submitPassword}
        onCancel={cancelReauth}
      />

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-foreground">Content Review</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {total} question{total === 1 ? '' : 's'} matching this filter
          </p>
        </div>
        <button
          onClick={() => setShowImport(true)}
          className="btn-primary px-4 py-2 text-sm inline-flex items-center gap-2"
        >
          <ArrowUpTrayIcon className="w-4 h-4" /> Bulk import
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value as Status | '');
          }}
          className="input-field text-sm py-2 w-auto"
        >
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="reviewed">Reviewed</option>
          <option value="published">Published</option>
          <option value="retired">Retired</option>
        </select>
        <input
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          placeholder="Search question text…"
          className="input-field text-sm py-2 flex-1 min-w-[200px]"
        />
      </div>

      {!items ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl">
          <EmptyState title="Nothing here" body="No questions match this filter." />
        </div>
      ) : (
        <>
          <div className="bg-card border border-border rounded-2xl divide-y divide-border">
            {items.map((q) => (
              <button
                key={q.id}
                onClick={() => setSelectedId(q.id)}
                className="w-full text-left p-4 hover:bg-muted/30 transition-colors flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm text-foreground line-clamp-2">{q.questionText}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {q.paperCode} · {q.topic ?? 'no topic'} · v{q.version} · updated{' '}
                    {q.updatedAt.slice(0, 10)}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLOR[q.status]}`}
                >
                  {q.status}
                </span>
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between text-sm">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-border disabled:opacity-40"
            >
              Prev
            </button>
            <span className="text-muted-foreground">
              Page {page} of {Math.max(1, Math.ceil(total / pageSize))}
            </span>
            <button
              disabled={page * pageSize >= total}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-border disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </>
      )}

      {selectedId !== null && (
        <QuestionDetailPanel
          id={selectedId}
          onClose={() => setSelectedId(null)}
          onChanged={loadQueue}
          elevatedRun={run}
        />
      )}
      {showImport && <ImportPanel onClose={() => setShowImport(false)} onImported={loadQueue} />}
    </div>
  );
}

// ─── Detail + review + edit + diff ─────────────────────────────────────────

function QuestionDetailPanel({
  id,
  onClose,
  onChanged,
  elevatedRun,
}: {
  id: number;
  onClose: () => void;
  onChanged: () => void;
  elevatedRun: (f: () => Promise<Response>) => Promise<Response>;
}) {
  const [detail, setDetail] = useState<QuestionDetail | null>(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState('');
  const [diffFrom, setDiffFrom] = useState<number | null>(null);
  const [diff, setDiff] = useState<{
    before: Record<string, unknown>;
    after: Record<string, unknown>;
  } | null>(null);

  const load = useCallback(() => {
    fetch(`/api/admin/questions/${id}`, { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d: QuestionDetail) => {
        setDetail(d);
        setEditText(d.questionText);
      });
  }, [id]);
  useEffect(load, [load]);

  const review = async (decision: 'approved' | 'rejected' | 'needs_changes') => {
    setBusy(true);
    const res = await fetch(`/api/admin/questions/${id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ decision, notes: notes || null }),
    });
    setBusy(false);
    if (res.ok) {
      load();
      onChanged();
      setNotes('');
    } else {
      const d = await res.json().catch(() => null);
      alert(d?.error ?? 'Could not save review.');
    }
  };

  const publish = async () => {
    setBusy(true);
    const res = await elevatedRun(() =>
      fetch(`/api/admin/questions/${id}/publish`, { method: 'POST', credentials: 'same-origin' })
    );
    setBusy(false);
    if (res.ok) {
      load();
      onChanged();
    } else {
      const d = await res.json().catch(() => null);
      if (d?.error !== 'REAUTH_REQUIRED') alert(d?.error ?? 'Could not publish.');
    }
  };

  const saveEdit = async () => {
    setBusy(true);
    const res = await fetch(`/api/admin/questions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ questionText: editText }),
    });
    setBusy(false);
    if (res.ok) {
      setEditing(false);
      load();
      onChanged();
    } else {
      const d = await res.json().catch(() => null);
      alert(d?.error ?? 'Could not save edit.');
    }
  };

  const loadDiff = async (fromVersion: number) => {
    setDiffFrom(fromVersion);
    const res = await fetch(`/api/admin/questions/${id}/diff?from=${fromVersion}`, {
      credentials: 'same-origin',
    });
    if (res.ok) setDiff(await res.json());
  };

  if (!detail) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLOR[detail.status]}`}
          >
            {detail.status} · v{detail.version}
          </span>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <XCircleIcon className="w-6 h-6" />
          </button>
        </div>

        {editing ? (
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            className="input-field w-full h-24 mb-3"
          />
        ) : (
          <p className="font-semibold text-foreground mb-3">{detail.questionText}</p>
        )}

        <div className="grid grid-cols-1 gap-1.5 mb-4">
          {detail.options.map((o) => (
            <div
              key={o.id}
              className={`text-sm px-3 py-2 rounded-lg border ${o.isCorrect ? 'border-success bg-success/10 text-success font-medium' : 'border-border text-muted-foreground'}`}
            >
              {o.label}. {o.text}
            </div>
          ))}
        </div>

        {detail.explanationText && (
          <p className="text-sm text-muted-foreground mb-4">{detail.explanationText}</p>
        )}

        <div className="flex flex-wrap gap-2 mb-4">
          {editing ? (
            <>
              <button onClick={saveEdit} disabled={busy} className="btn-primary px-4 py-2 text-sm">
                Save (returns to draft)
              </button>
              <button
                onClick={() => setEditing(false)}
                className="px-4 py-2 text-sm rounded-xl border border-border"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              {detail.status !== 'published' && (
                <button
                  onClick={() => setEditing(true)}
                  className="px-4 py-2 text-sm rounded-xl border border-border inline-flex items-center gap-1.5"
                >
                  <PencilSquareIcon className="w-4 h-4" /> Edit
                </button>
              )}
              {detail.status === 'draft' && (
                <>
                  <button
                    onClick={() => review('approved')}
                    disabled={busy}
                    className="px-4 py-2 text-sm rounded-xl bg-success/10 text-success inline-flex items-center gap-1.5"
                  >
                    <CheckCircleIcon className="w-4 h-4" /> Approve
                  </button>
                  <button
                    onClick={() => review('needs_changes')}
                    disabled={busy}
                    className="px-4 py-2 text-sm rounded-xl bg-warning/10 text-warning"
                  >
                    Needs changes
                  </button>
                  <button
                    onClick={() => review('rejected')}
                    disabled={busy}
                    className="px-4 py-2 text-sm rounded-xl bg-danger/10 text-danger inline-flex items-center gap-1.5"
                  >
                    <XCircleIcon className="w-4 h-4" /> Reject
                  </button>
                </>
              )}
              {detail.status === 'reviewed' && (
                <button onClick={publish} disabled={busy} className="btn-primary px-4 py-2 text-sm">
                  Publish (requires re-auth)
                </button>
              )}
            </>
          )}
        </div>

        {detail.status === 'draft' && !editing && (
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Review notes (optional)"
            className="input-field w-full h-16 mb-4 text-sm"
          />
        )}

        {detail.revisions.length > 0 && (
          <div className="border-t border-border pt-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2 flex items-center gap-1.5">
              <ClockIcon className="w-3.5 h-3.5" /> History
            </h4>
            <div className="flex flex-col gap-1.5">
              {detail.revisions.map((r) => (
                <div key={r.version} className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    v{r.version} · {r.editedBy ?? 'unknown'} ·{' '}
                    {r.editedAt.slice(0, 16).replace('T', ' ')}
                  </span>
                  <button
                    onClick={() => loadDiff(r.version)}
                    className="text-primary hover:underline inline-flex items-center gap-1"
                  >
                    <ArrowsRightLeftIcon className="w-3 h-3" /> Diff vs live
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {diff && diffFrom !== null && (
          <div className="border-t border-border pt-4 mt-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">
              Diff: v{diffFrom} → v{String(diff.after.version)}
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-danger/5 border border-danger/20 rounded-lg p-3">
                <p className="font-semibold text-danger mb-1">Before</p>
                <p className="text-foreground whitespace-pre-wrap">
                  {String(diff.before.questionText)}
                </p>
              </div>
              <div className="bg-success/5 border border-success/20 rounded-lg p-3">
                <p className="font-semibold text-success mb-1">After</p>
                <p className="text-foreground whitespace-pre-wrap">
                  {String(diff.after.questionText)}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Bulk import ────────────────────────────────────────────────────────────

function ImportPanel({ onClose, onImported }: { onClose: () => void; onImported: () => void }) {
  const [json, setJson] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const submit = async () => {
    setBusy(true);
    setResult(null);
    setIsError(false);
    let items: unknown;
    try {
      items = JSON.parse(json);
    } catch {
      setResult('That is not valid JSON.');
      setIsError(true);
      setBusy(false);
      return;
    }

    const res = await fetch('/api/admin/questions/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ items }),
    });
    const data = await res.json();
    setBusy(false);
    if (res.ok) {
      setResult(`Imported ${data.imported} question${data.imported === 1 ? '' : 's'} as drafts.`);
      setJson('');
      onImported();
    } else {
      setIsError(true);
      setResult(data?.error ?? 'Import failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold text-lg text-foreground">
            Bulk import questions
          </h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <XCircleIcon className="w-6 h-6" />
          </button>
        </div>
        <p className="text-sm text-muted-foreground mb-3">
          Paste a JSON array. Every row must resolve, or nothing is imported — see the error list if
          any row fails. Everything lands as <code className="font-mono">draft</code>; nothing is
          visible to candidates until reviewed and published.
        </p>
        <textarea
          value={json}
          onChange={(e) => setJson(e.target.value)}
          placeholder={
            '[\n  {\n    "paperCode": "F1.3",\n    "topic": "FA-EXAMPLE",\n    "difficulty": "standard",\n    "questionText": "…",\n    "explanationText": "…",\n    "sourceType": "original",\n    "sourceNote": null,\n    "options": [\n      {"label":"A","text":"…","isCorrect":true},\n      {"label":"B","text":"…","isCorrect":false},\n      {"label":"C","text":"…","isCorrect":false},\n      {"label":"D","text":"…","isCorrect":false}\n    ]\n  }\n]'
          }
          className="input-field w-full h-64 font-mono text-xs"
        />
        {result && (
          <pre
            className={`text-xs mt-3 whitespace-pre-wrap ${isError ? 'text-danger' : 'text-success'}`}
          >
            {result}
          </pre>
        )}
        <div className="flex gap-3 mt-4">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-border"
          >
            Close
          </button>
          <button
            onClick={submit}
            disabled={busy || !json.trim()}
            className="flex-1 btn-primary py-2.5 text-sm disabled:opacity-50"
          >
            {busy ? 'Importing…' : 'Import'}
          </button>
        </div>
      </div>
    </div>
  );
}
