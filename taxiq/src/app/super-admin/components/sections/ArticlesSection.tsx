'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { PencilSquareIcon, XCircleIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Skeleton } from '@/components/states/DataStates';
import { useElevatedFetch } from '../useElevatedFetch';
import ReauthModal from '../ReauthModal';

interface ArticleRow {
  slug: string;
  title: string;
  category: string;
  status: 'draft' | 'published';
  relatedToolCode: string | null;
  updatedAt: string;
}

interface ArticleDetail extends ArticleRow {
  seoTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  excerpt: string;
  contentMd: string;
  readMinutes: number;
  relatedArticleSlug: string | null;
  authorName: string;
  faqs: { question: string; answer: string }[];
}

/**
 * Articles editor (Phase 10). Content edits (title, body, category, related
 * links, FAQs) save with a plain fetch — publishing (status -> 'published')
 * goes through useElevatedFetch's step-up re-auth, same division the API
 * route itself enforces server-side (PATCH /api/admin/articles/:slug): this
 * client-side gate is a UX nicety, the route is the real guarantee.
 */
export default function ArticlesSection() {
  const { run, reauthModalOpen, reauthing, reauthError, submitPassword, cancelReauth } =
    useElevatedFetch();
  const [articles, setArticles] = useState<ArticleRow[] | null>(null);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [detail, setDetail] = useState<ArticleDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    fetch('/api/admin/articles', { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d: { articles: ArticleRow[] }) => setArticles(d.articles));
  }, []);
  useEffect(load, [load]);

  const openEditor = async (slug: string) => {
    setEditingSlug(slug);
    setLoadingDetail(true);
    setSaveError(null);
    const res = await fetch(`/api/admin/articles/${slug}`, { credentials: 'same-origin' });
    const d = await res.json();
    setDetail(res.ok ? d.article : null);
    setLoadingDetail(false);
  };

  const closeEditor = () => {
    setEditingSlug(null);
    setDetail(null);
    setSaveError(null);
  };

  const save = async (statusOverride?: 'draft' | 'published') => {
    if (!detail) return;
    setSaving(true);
    setSaveError(null);
    const res = await run(() =>
      fetch(`/api/admin/articles/${detail.slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          title: detail.title,
          seoTitle: detail.seoTitle,
          metaDescription: detail.metaDescription,
          primaryKeyword: detail.primaryKeyword,
          excerpt: detail.excerpt,
          contentMd: detail.contentMd,
          category: detail.category,
          readMinutes: detail.readMinutes,
          relatedToolCode: detail.relatedToolCode,
          relatedArticleSlug: detail.relatedArticleSlug,
          faqs: detail.faqs,
          ...(statusOverride ? { status: statusOverride } : {}),
        }),
      })
    );
    setSaving(false);
    if (res.ok) {
      closeEditor();
      load();
    } else {
      const d = await res.json().catch(() => null);
      if (d?.error !== 'REAUTH_REQUIRED') setSaveError(d?.error ?? 'Could not save.');
    }
  };

  const updateFaq = (index: number, field: 'question' | 'answer', value: string) => {
    if (!detail) return;
    const faqs = [...detail.faqs];
    faqs[index] = { ...faqs[index], [field]: value };
    setDetail({ ...detail, faqs });
  };
  const addFaq = () => {
    if (!detail) return;
    setDetail({ ...detail, faqs: [...detail.faqs, { question: '', answer: '' }] });
  };
  const removeFaq = (index: number) => {
    if (!detail) return;
    setDetail({ ...detail, faqs: detail.faqs.filter((_, i) => i !== index) });
  };

  if (!articles)
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-12 rounded-xl" />
        ))}
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <ReauthModal
        open={reauthModalOpen}
        busy={reauthing}
        error={reauthError}
        onSubmit={submitPassword}
        onCancel={cancelReauth}
      />
      <div>
        <h2 className="font-display font-bold text-xl text-foreground">Articles</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Content lives here, not in a deploy. Publishing requires re-auth.
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="p-3 text-xs font-semibold text-muted-foreground uppercase">Title</th>
              <th className="p-3 text-xs font-semibold text-muted-foreground uppercase">
                Category
              </th>
              <th className="p-3 text-xs font-semibold text-muted-foreground uppercase">Status</th>
              <th className="p-3 text-xs font-semibold text-muted-foreground uppercase">Updated</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {articles.map((a) => (
              <tr key={a.slug} className="border-b border-border last:border-0">
                <td className="p-3 text-foreground">{a.title}</td>
                <td className="p-3">
                  <span className="text-xs font-semibold bg-muted px-2 py-0.5 rounded-full">
                    {a.category}
                  </span>
                </td>
                <td className="p-3">
                  {a.status === 'published' ? (
                    <span className="text-success text-xs font-semibold">Published</span>
                  ) : (
                    <span className="text-muted-foreground text-xs">Draft</span>
                  )}
                </td>
                <td className="p-3 text-xs text-muted-foreground">
                  {new Date(a.updatedAt).toLocaleDateString('en-RW', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </td>
                <td className="p-3 text-right">
                  <button
                    onClick={() => openEditor(a.slug)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <PencilSquareIcon className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingSlug && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-foreground">Edit article</h3>
              <button onClick={closeEditor}>
                <XCircleIcon className="w-6 h-6 text-muted-foreground" />
              </button>
            </div>

            {loadingDetail || !detail ? (
              <div className="flex flex-col gap-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 rounded-xl" />
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Title (H1)</label>
                  <input
                    className="input-field"
                    value={detail.title}
                    onChange={(e) => setDetail({ ...detail, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">
                    SEO title ({detail.seoTitle.length}/70)
                  </label>
                  <input
                    className="input-field"
                    maxLength={70}
                    value={detail.seoTitle}
                    onChange={(e) => setDetail({ ...detail, seoTitle: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">
                    Meta description ({detail.metaDescription.length}/170)
                  </label>
                  <textarea
                    className="input-field"
                    rows={2}
                    maxLength={170}
                    value={detail.metaDescription}
                    onChange={(e) => setDetail({ ...detail, metaDescription: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Excerpt (card teaser)</label>
                  <textarea
                    className="input-field"
                    rows={2}
                    value={detail.excerpt}
                    onChange={(e) => setDetail({ ...detail, excerpt: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">
                    Content (Markdown-lite — ## / ### headings, blank-line paragraphs, - lists,
                    **bold**, [text](url) links)
                  </label>
                  <textarea
                    className="input-field font-mono text-xs"
                    rows={14}
                    value={detail.contentMd}
                    onChange={(e) => setDetail({ ...detail, contentMd: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Category</label>
                    <input
                      className="input-field"
                      value={detail.category}
                      onChange={(e) => setDetail({ ...detail, category: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Read minutes</label>
                    <input
                      type="number"
                      className="input-field"
                      value={detail.readMinutes}
                      onChange={(e) =>
                        setDetail({ ...detail, readMinutes: Number(e.target.value) })
                      }
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">
                      Related tool code (funnel link)
                    </label>
                    <input
                      className="input-field"
                      value={detail.relatedToolCode ?? ''}
                      onChange={(e) =>
                        setDetail({ ...detail, relatedToolCode: e.target.value || null })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Related article slug</label>
                    <input
                      className="input-field"
                      value={detail.relatedArticleSlug ?? ''}
                      onChange={(e) =>
                        setDetail({ ...detail, relatedArticleSlug: e.target.value || null })
                      }
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium">FAQ block (FAQPage JSON-LD)</label>
                    <button
                      onClick={addFaq}
                      className="flex items-center gap-1 text-xs font-semibold text-primary"
                    >
                      <PlusIcon className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  <div className="flex flex-col gap-3">
                    {detail.faqs.map((faq, i) => (
                      <div
                        key={i}
                        className="border border-border rounded-xl p-3 flex flex-col gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            className="input-field flex-1"
                            placeholder="Question"
                            value={faq.question}
                            onChange={(e) => updateFaq(i, 'question', e.target.value)}
                          />
                          <button onClick={() => removeFaq(i)} className="text-danger shrink-0">
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                        <textarea
                          className="input-field"
                          rows={2}
                          placeholder="Answer"
                          value={faq.answer}
                          onChange={(e) => updateFaq(i, 'answer', e.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {saveError && <p className="text-xs text-danger">{saveError}</p>}

                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={() => save()}
                    disabled={saving}
                    className="btn-primary flex-1 py-2.5 text-sm"
                  >
                    {saving ? 'Saving…' : 'Save draft'}
                  </button>
                  {detail.status !== 'published' && (
                    <button
                      onClick={() => save('published')}
                      disabled={saving}
                      className="flex-1 py-2.5 text-sm font-semibold rounded-xl bg-success text-white hover:opacity-90 transition-opacity"
                    >
                      Publish (requires re-auth)
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
