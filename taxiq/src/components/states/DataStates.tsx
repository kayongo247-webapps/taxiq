'use client';
import React from 'react';

/**
 * The three real states every migrated screen owes the user.
 *
 * Skeletons mirror the FINAL LAYOUT rather than showing a spinner, so the page
 * does not jump when data lands. Empty states say what to do next in the
 * CLAUDE.md voice — calm, second person, concrete — never "No data". Error
 * states are actionable and carry a retry.
 */

/** A single shimmering block. Width/height come from the caller so it can match the real element. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-muted/60 ${className}`} aria-hidden="true" />;
}

/** Screen-reader announcement while a region loads. */
export function LoadingRegion({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-label={label}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
  icon,
}: {
  title: string;
  body: string;
  action?: { label: string; href?: string; onClick?: () => void };
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6">
      {icon && <div className="mb-3 text-muted-foreground">{icon}</div>}
      <p className="font-display font-semibold text-foreground mb-1.5">{title}</p>
      <p className="text-sm text-muted-foreground max-w-sm">{body}</p>
      {action &&
        (action.href ? (
          <a href={action.href} className="btn-primary text-sm px-4 py-2 mt-4">
            {action.label}
          </a>
        ) : (
          <button onClick={action.onClick} className="btn-primary text-sm px-4 py-2 mt-4">
            {action.label}
          </button>
        ))}
    </div>
  );
}

export function ErrorState({
  title = 'That did not load',
  body,
  onRetry,
}: {
  title?: string;
  body?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6" role="alert">
      <div className="w-10 h-10 rounded-full bg-danger/10 flex items-center justify-center mb-3">
        <svg
          className="w-5 h-5 text-danger"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
          />
        </svg>
      </div>
      <p className="font-display font-semibold text-foreground mb-1.5">{title}</p>
      <p className="text-sm text-muted-foreground max-w-sm">
        {body ?? 'The connection dropped or the server is busy. Your data is safe.'}
      </p>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary text-sm px-4 py-2 mt-4">
          Try again
        </button>
      )}
    </div>
  );
}
