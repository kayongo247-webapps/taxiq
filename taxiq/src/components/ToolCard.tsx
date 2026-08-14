'use client';
import React from 'react';
import Link from 'next/link';
import GateBadge from './GateBadge';
import ToolIcon from './ui/ToolIcon';
import { ClockIcon, CheckBadgeIcon, LockClosedIcon } from '@heroicons/react/24/outline';
import { ArrowRightIcon } from '@heroicons/react/24/solid';
import { useAccessControl } from '@/lib/useAccessControl';

export interface Tool {
  id: string;
  name: string;
  description: string;
  gate: 'free' | 'premium' | 'firm' | 'pack' | 'coming-soon';
  packPrice?: number;
  timeEstimate: string;
  lastVerified: string;
  category: string;
  persona: string[];
  icon: string;
  isNew?: boolean;
  href?: string;
}

interface ToolCardProps {
  tool: Tool;
  /**
   * Server-computed lock state.
   *
   * When omitted the card falls back to useAccessControl(), which fetches
   * /api/auth/session — once PER CARD. On the 56-tool catalog that was 56
   * identical requests. Callers that already know the role (anything rendered
   * from a Server Component) should pass this instead.
   */
  locked?: boolean;
}

export default function ToolCard({ tool, locked: lockedProp }: ToolCardProps) {
  const { isLocked } = useAccessControl();
  const locked = lockedProp ?? isLocked(tool.gate);
  const isComingSoon = tool.gate === 'coming-soon';

  const href = isComingSoon ? '#' : locked ? '/upgrade' : (tool.href ?? `/tool-catalog/${tool.id}`);

  const CardWrapper = isComingSoon
    ? ({ children }: { children: React.ReactNode }) => (
        <div
          className={`relative bg-card border border-border rounded-xl p-5 flex flex-col gap-3 opacity-70 cursor-not-allowed`}
        >
          {children}
        </div>
      )
    : ({ children }: { children: React.ReactNode }) => (
        <Link
          href={href}
          className={`relative bg-card border rounded-xl p-5 flex flex-col gap-3 group transition-all duration-200 hover:scale-[1.02] hover:shadow-lg active:scale-[0.99] cursor-pointer ${
            locked
              ? 'border-dashed border-border hover:border-amber-500/40 hover:shadow-amber-500/5'
              : 'border-border hover:border-primary/30 hover:shadow-primary/5'
          }`}
        >
          {children}
        </Link>
      );

  return (
    <CardWrapper>
      {tool.isNew && (
        <div className="absolute -top-2 -right-2 bg-secondary text-secondary-foreground text-xs font-bold px-2 py-0.5 rounded-full shadow-sm z-10">
          NEW
        </div>
      )}

      <div className="flex items-start justify-between gap-2">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 transition-colors duration-200 ${
            locked && !isComingSoon ? 'bg-muted' : 'bg-primary/10 group-hover:bg-accent/15'
          }`}
        >
          {locked && !isComingSoon ? (
            <LockClosedIcon className="w-5 h-5 text-muted-foreground" />
          ) : (
            <ToolIcon name={tool.icon} className="w-6 h-6 text-primary" />
          )}
        </div>
        <GateBadge type={tool.gate} packPrice={tool.packPrice} />
      </div>

      <div>
        <h3 className="font-display font-semibold text-base text-foreground leading-snug group-hover:text-primary transition-colors duration-200">
          {tool.name}
        </h3>
        <p className="text-sm text-muted-foreground mt-1 leading-relaxed line-clamp-2">
          {tool.description}
        </p>
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <ClockIcon className="w-3.5 h-3.5" />
          {tool.timeEstimate}
        </span>
        <span className="flex items-center gap-1">
          <CheckBadgeIcon className="w-3.5 h-3.5 text-success" />
          {tool.lastVerified}
        </span>
      </div>

      <div className="flex items-center justify-between mt-auto pt-2 border-t border-border">
        <span className="text-xs font-medium text-muted-foreground px-2 py-1 rounded-full bg-muted">
          {tool.category}
        </span>
        {isComingSoon ? (
          <span className="text-xs text-muted-foreground font-medium">Notify me →</span>
        ) : locked ? (
          <span className="flex items-center gap-1 text-sm font-semibold text-warning transition-colors">
            Upgrade
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </span>
        ) : (
          <span className="flex items-center gap-1 text-sm font-semibold text-primary group-hover:text-primary transition-colors">
            Open Tool
            <ArrowRightIcon className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-150" />
          </span>
        )}
      </div>
    </CardWrapper>
  );
}
