'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  DocumentArrowDownIcon,
  ClockIcon,
  XCircleIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline';
import { Skeleton, ErrorState, EmptyState } from '@/components/states/DataStates';

interface MyDocument {
  documentId: number | null;
  paymentId: number | null;
  toolCode: string;
  title: string;
  kind: string;
  amountRwf: number;
  rateSetVersion: string | null;
  status: 'ready' | 'pending' | 'failed' | 'expired';
  createdAt: string;
  downloadUrl: string | null;
  failureReason: string | null;
}

const RWF = new Intl.NumberFormat('en-RW');

function statusChip(doc: MyDocument) {
  switch (doc.status) {
    case 'ready':
      return (
        <span className="text-xs font-semibold text-success bg-success/10 px-2 py-0.5 rounded-full">
          Ready
        </span>
      );
    case 'pending':
      return (
        <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
          Awaiting approval
        </span>
      );
    case 'expired':
      return (
        <span className="text-xs font-semibold text-warning bg-warning/10 px-2 py-0.5 rounded-full">
          Timed out
        </span>
      );
    case 'failed':
      return (
        <span className="text-xs font-semibold text-danger bg-danger/10 px-2 py-0.5 rounded-full">
          Not completed
        </span>
      );
  }
}

export default function MyDocumentsClient() {
  const [docs, setDocs] = useState<MyDocument[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setError(false);
    setDocs(null);
    fetch('/api/documents', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { documents: MyDocument[] }) => setDocs(d.documents))
      .catch(() => setError(true));
  }, []);

  useEffect(load, [load]);

  if (error) {
    return (
      <div className="bg-card border border-border rounded-2xl">
        <ErrorState title="Could not load your documents" onRetry={load} />
      </div>
    );
  }

  if (!docs) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
    );
  }

  if (docs.length === 0) {
    return (
      <EmptyState title="Nothing here yet" body="Run any tool — everything you buy lives here." />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {docs.map((doc) => (
        <div
          key={`${doc.documentId ?? 'p'}-${doc.paymentId ?? 'd'}`}
          className="bg-card border border-border rounded-xl p-5 flex flex-col sm:flex-row sm:items-center gap-4"
        >
          <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
            {doc.status === 'ready' ? (
              <DocumentTextIcon className="w-5 h-5 text-primary" />
            ) : doc.status === 'pending' ? (
              <ClockIcon className="w-5 h-5 text-primary" />
            ) : (
              <XCircleIcon className="w-5 h-5 text-muted-foreground" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <p className="font-semibold text-foreground truncate">{doc.title}</p>
              {statusChip(doc)}
            </div>
            <div className="flex items-center gap-3 flex-wrap text-xs text-muted-foreground">
              <span className="font-mono">{doc.kind}</span>
              <span aria-hidden>·</span>
              <span className="font-mono tabular-nums">RWF {RWF.format(doc.amountRwf)}</span>
              <span aria-hidden>·</span>
              <span className="font-mono tabular-nums">{doc.createdAt.slice(0, 10)}</span>
              {doc.rateSetVersion && (
                <>
                  <span aria-hidden>·</span>
                  {/* Shown because it is what makes a re-download reproducible:
                      the document always renders at the rates pinned here. */}
                  <span className="font-mono">{doc.rateSetVersion}</span>
                </>
              )}
            </div>
            {doc.failureReason && (
              <p className="text-xs text-muted-foreground mt-1.5">{doc.failureReason}</p>
            )}
          </div>

          <div className="shrink-0">
            {doc.status === 'ready' && doc.downloadUrl ? (
              <a
                href={doc.downloadUrl}
                className="btn-primary px-4 py-2 text-sm inline-flex items-center gap-2"
              >
                <DocumentArrowDownIcon className="w-4 h-4" /> Download
              </a>
            ) : doc.status === 'pending' ? (
              <span className="text-xs text-muted-foreground">Check your phone</span>
            ) : (
              <a
                href={`/tool-catalog/${doc.toolCode}`}
                className="px-4 py-2 text-sm rounded-xl border border-border text-foreground hover:bg-muted/40 transition-colors inline-block"
              >
                Try again
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
