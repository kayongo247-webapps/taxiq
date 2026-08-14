'use client';
import React, { useState, useEffect } from 'react';
import {
  ChartBarIcon,
  UsersIcon,
  WrenchScrewdriverIcon,
  DocumentTextIcon,
  Cog6ToothIcon,
  ClipboardDocumentListIcon,
  ShieldCheckIcon,
  ArrowTopRightOnSquareIcon,
} from '@heroicons/react/24/outline';
import ContentSection from './sections/ContentSection';
import ToolsSection from './sections/ToolsSection';
import ArticlesSection from './sections/ArticlesSection';
import SettingsSection from './sections/SettingsSection';
import UsersSection from './sections/UsersSection';
import AuditSection from './sections/AuditSection';

/**
 * Super Admin — real data and real mutations throughout, per Phase 8 rules
 * (d)-(g). Sections kept here are the ones with genuine backend work this
 * phase: content review, tools registry, platform config, user/role admin,
 * and the audit trail. Cross-firm data and platform analytics live at their
 * own real surfaces (Firm Dashboard is per-tenant by design — see
 * lib/firm/scope.ts; /admin-insights is the read-only analytics screen) and
 * are linked from Overview rather than duplicated here.
 */

type Section = 'overview' | 'content' | 'tools' | 'articles' | 'settings' | 'users' | 'audit';

const NAV: { id: Section; label: string; icon: typeof ChartBarIcon }[] = [
  { id: 'overview', label: 'Overview', icon: ChartBarIcon },
  { id: 'content', label: 'Content Review', icon: DocumentTextIcon },
  { id: 'tools', label: 'Tools Registry', icon: WrenchScrewdriverIcon },
  { id: 'articles', label: 'Articles', icon: DocumentTextIcon },
  { id: 'settings', label: 'Platform Config', icon: Cog6ToothIcon },
  { id: 'users', label: 'Users', icon: UsersIcon },
  { id: 'audit', label: 'Audit Log', icon: ClipboardDocumentListIcon },
];

function OverviewSection() {
  const [counts, setCounts] = useState<{
    draft: number;
    reviewed: number;
    published: number;
  } | null>(null);

  useEffect(() => {
    fetch('/api/admin/questions?status=draft&pageSize=1', { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d) =>
        setCounts((c) => ({ ...(c ?? { draft: 0, reviewed: 0, published: 0 }), draft: d.total }))
      );
    fetch('/api/admin/questions?status=reviewed&pageSize=1', { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d) =>
        setCounts((c) => ({ ...(c ?? { draft: 0, reviewed: 0, published: 0 }), reviewed: d.total }))
      );
    fetch('/api/admin/questions?status=published&pageSize=1', { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d) =>
        setCounts((c) => ({
          ...(c ?? { draft: 0, reviewed: 0, published: 0 }),
          published: d.total,
        }))
      );
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-display font-bold text-xl text-foreground">Overview</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Content pipeline status. Platform-wide analytics live at Admin Insights.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Draft', value: counts?.draft, color: 'text-muted-foreground' },
          { label: 'Reviewed', value: counts?.reviewed, color: 'text-primary' },
          { label: 'Published', value: counts?.published, color: 'text-success' },
        ].map((k) => (
          <div key={k.label} className="bg-card border border-border rounded-2xl p-5">
            <p className="text-xs text-muted-foreground">{k.label}</p>
            <p className={`font-mono tabular-nums font-bold text-3xl mt-1 ${k.color}`}>
              {k.value ?? '—'}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <a
          href="/admin-insights"
          className="bg-card border border-border rounded-2xl p-5 hover:border-primary/40 transition-colors flex items-center justify-between"
        >
          <div>
            <p className="font-semibold text-foreground flex items-center gap-1.5">
              <ShieldCheckIcon className="w-4 h-4" /> Admin Insights
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Platform-wide usage, retention, and top tools — read-only.
            </p>
          </div>
          <ArrowTopRightOnSquareIcon className="w-4 h-4 text-muted-foreground shrink-0" />
        </a>
        <a
          href="/firm-dashboard"
          className="bg-card border border-border rounded-2xl p-5 hover:border-primary/40 transition-colors flex items-center justify-between"
        >
          <div>
            <p className="font-semibold text-foreground flex items-center gap-1.5">
              <UsersIcon className="w-4 h-4" /> Firm Dashboards
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Firm data is per-tenant by design — each firm&apos;s Admin manages their own roster
              and invites.
            </p>
          </div>
          <ArrowTopRightOnSquareIcon className="w-4 h-4 text-muted-foreground shrink-0" />
        </a>
      </div>
    </div>
  );
}

export default function SuperAdminClient() {
  const [section, setSection] = useState<Section>('overview');

  const renderSection = () => {
    switch (section) {
      case 'overview':
        return <OverviewSection />;
      case 'content':
        return <ContentSection />;
      case 'tools':
        return <ToolsSection />;
      case 'articles':
        return <ArticlesSection />;
      case 'settings':
        return <SettingsSection />;
      case 'users':
        return <UsersSection />;
      case 'audit':
        return <AuditSection />;
    }
  };

  return (
    <div className="max-w-screen-2xl mx-auto px-4 lg:px-8 xl:px-10 py-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-danger/10 flex items-center justify-center">
          <ShieldCheckIcon className="w-5 h-5 text-danger" />
        </div>
        <div>
          <h1 className="font-display font-bold text-2xl text-foreground">Super Admin</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Content, config, tools and access — every write is audited.
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:w-56 shrink-0">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => setSection(n.id)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                section === n.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <n.icon className="w-4 h-4" /> {n.label}
            </button>
          ))}
        </nav>
        <div className="flex-1 min-w-0">{renderSection()}</div>
      </div>
    </div>
  );
}
