'use client';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  XCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/solid';

// ─── Tooltip ────────────────────────────────────────────────────────────────
interface TooltipProps {
  content: string;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export function Tooltip({ content, children, position = 'top' }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const posClasses: Record<string, string> = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };
  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className={`absolute z-50 w-56 rounded-lg bg-foreground text-background text-xs px-3 py-2 shadow-xl pointer-events-none leading-relaxed ${posClasses[position]}`}
        >
          {content}
        </span>
      )}
    </span>
  );
}

// ─── HelpIcon ────────────────────────────────────────────────────────────────
interface HelpIconProps {
  tooltip: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export function HelpIcon({ tooltip, position = 'top' }: HelpIconProps) {
  return (
    <Tooltip content={tooltip} position={position}>
      <button
        type="button"
        tabIndex={0}
        aria-label="Help"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-muted-foreground/20 text-muted-foreground hover:bg-accent/20 hover:text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40 ml-1.5 shrink-0"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <text x="2.5" y="8" fontSize="9" fill="currentColor" fontWeight="700">
            ?
          </text>
        </svg>
      </button>
    </Tooltip>
  );
}

// ─── CurrencyInput ────────────────────────────────────────────────────────────
interface CurrencyInputProps {
  id: string;
  value: string;
  onChange: (raw: string) => void;
  label: string;
  tooltip?: string;
  placeholder?: string;
  currency?: string;
  className?: string;
  error?: string;
  hint?: string;
  autoFocus?: boolean;
  onEnter?: () => void;
}

export function CurrencyInput({
  id,
  value,
  onChange,
  label,
  tooltip,
  placeholder = '0',
  currency = 'RWF',
  className = '',
  error,
  hint,
  autoFocus,
  onEnter,
}: CurrencyInputProps) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Format number with commas for display
  const formatDisplay = (raw: string) => {
    const num = raw.replace(/[^0-9.]/g, '');
    const parts = num.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  };

  // Strip commas to get raw numeric string
  const stripFormat = (formatted: string) => formatted.replace(/,/g, '');

  const displayValue = focused ? stripFormat(value) : formatDisplay(stripFormat(value));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9.]/g, '');
    onChange(raw);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && onEnter) {
      e.preventDefault();
      onEnter();
    }
    // Arrow up/down to increment/decrement by 1000
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const num = parseFloat(stripFormat(value)) || 0;
      onChange(String(num + 1000));
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const num = parseFloat(stripFormat(value)) || 0;
      onChange(String(Math.max(0, num - 1000)));
    }
  };

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="flex items-center gap-0.5">
        <label htmlFor={id} className="text-sm font-semibold text-foreground">
          {label}
        </label>
        {tooltip && <HelpIcon tooltip={tooltip} />}
      </div>
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      <div
        className={`relative flex items-center rounded-xl border transition-all ${
          error
            ? 'border-danger bg-danger/5 focus-within:ring-2 focus-within:ring-danger/30'
            : 'border-border bg-background focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'
        }`}
      >
        <span className="pl-3 pr-1 text-xs font-semibold text-muted-foreground select-none shrink-0">
          {currency}
        </span>
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="decimal"
          value={displayValue}
          onChange={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className="flex-1 bg-transparent py-3 pr-3 pl-1 font-mono text-lg text-foreground placeholder:text-muted-foreground/40 focus:outline-none tabular-nums"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        />
        {value && parseFloat(value) > 0 && (
          <span className="pr-3 text-xs text-muted-foreground/60 font-mono shrink-0 hidden sm:block">
            ↑↓ ±1k
          </span>
        )}
      </div>
      {error && <ValidationMessage id={`${id}-error`} message={error} type="error" />}
    </div>
  );
}

// ─── ValidationMessage ────────────────────────────────────────────────────────
interface ValidationMessageProps {
  message: string;
  type?: 'error' | 'warning' | 'info';
  id?: string;
}

export function ValidationMessage({ message, type = 'error', id }: ValidationMessageProps) {
  const styles = {
    error: 'text-danger bg-danger/8 border-danger/20',
    warning: 'text-warning bg-warning/8 border-warning/20',
    info: 'text-primary bg-primary/8 border-primary/20',
  };
  const icons = {
    error: XCircleIcon,
    warning: ExclamationTriangleIcon,
    info: InformationCircleIcon,
  };
  const Icon = icons[type];
  return (
    <p
      id={id}
      role="alert"
      className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border ${styles[type]}`}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

// ─── KeyboardShortcutHint ─────────────────────────────────────────────────────
interface ShortcutHintProps {
  shortcuts: { key: string; description: string }[];
}

export function KeyboardShortcutHint({ shortcuts }: ShortcutHintProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === '?' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        aria-expanded={open}
        aria-label="Keyboard shortcuts"
      >
        <kbd className="inline-flex items-center px-1.5 py-0.5 rounded border border-border bg-muted text-[10px] font-mono">
          ⌘?
        </kbd>
        <span>Shortcuts</span>
      </button>
      {open && (
        <div className="absolute bottom-full right-0 mb-2 z-50 w-64 bg-card border border-border rounded-xl shadow-xl p-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Keyboard Shortcuts
          </p>
          <div className="flex flex-col gap-1.5">
            {shortcuts.map((s, i) => (
              <div key={i} className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">{s.description}</span>
                <kbd className="inline-flex items-center px-1.5 py-0.5 rounded border border-border bg-muted text-[10px] font-mono shrink-0">
                  {s.key}
                </kbd>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-2 text-xs text-muted-foreground hover:text-foreground w-full text-right"
          >
            Close (Esc)
          </button>
        </div>
      )}
    </div>
  );
}

// ─── useCalcKeyboardShortcuts ─────────────────────────────────────────────────
export function useCalcKeyboardShortcuts(handlers: {
  onCalculate?: () => void;
  onReset?: () => void;
  onExport?: () => void;
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && handlers.onCalculate) {
        e.preventDefault();
        handlers.onCalculate();
      }
      if (e.key === 'r' && (e.ctrlKey || e.metaKey) && !isInput && handlers.onReset) {
        e.preventDefault();
        handlers.onReset();
      }
      if (e.key === 'p' && (e.ctrlKey || e.metaKey) && handlers.onExport) {
        e.preventDefault();
        handlers.onExport();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handlers]);
}

// ─── FieldLabel ───────────────────────────────────────────────────────────────
interface FieldLabelProps {
  htmlFor: string;
  label: string;
  tooltip?: string;
  required?: boolean;
}

export function FieldLabel({ htmlFor, label, tooltip, required }: FieldLabelProps) {
  return (
    <div className="flex items-center gap-0.5 mb-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-foreground">
        {label}
        {required && <span className="text-danger ml-0.5">*</span>}
      </label>
      {tooltip && <HelpIcon tooltip={tooltip} />}
    </div>
  );
}

// ─── COMMON SHORTCUTS LIST ────────────────────────────────────────────────────
export const CALC_SHORTCUTS = [
  { key: '⌘ Enter', description: 'Recalculate / confirm' },
  { key: '↑ / ↓', description: 'Adjust amount ±1,000' },
  { key: '⌘ P', description: 'Export PDF' },
  { key: '⌘ R', description: 'Reset form' },
  { key: '⌘ ?', description: 'Toggle this panel' },
];
