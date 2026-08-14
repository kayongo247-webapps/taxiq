'use client';
import React, { useState, useEffect } from 'react';
import {
  UserCircleIcon,
  PaintBrushIcon,
  LanguageIcon,
  BellIcon,
  AcademicCapIcon,
  CheckCircleIcon,
  BuildingOffice2Icon,
  BriefcaseIcon,
  SunIcon,
  MoonIcon,
  ComputerDesktopIcon,
} from '@heroicons/react/24/outline';

// ─── Types ───────────────────────────────────────────────────────────────────

type UserRole = 'student' | 'practitioner' | 'firm';

interface ProfilePrefs {
  displayName: string;
  email: string;
  role: UserRole;
  bio: string;
  organization: string;
  membershipId: string;
}

interface AppearancePrefs {
  theme: 'light' | 'dark' | 'system';
  accentColor: string;
  fontSize: 'sm' | 'md' | 'lg';
}

interface LocalePrefs {
  language: string;
  country: string;
  currency: string;
  dateFormat: string;
}

interface NotificationPrefs {
  examReminders: boolean;
  cpdDeadlines: boolean;
  newTools: boolean;
  weeklyDigest: boolean;
  membershipRenewal: boolean;
  taxUpdates: boolean;
}

interface CpdPrefs {
  annualTarget: number;
  currentHours: number;
  reminderFrequency: 'weekly' | 'monthly' | 'quarterly';
  trackByCategory: boolean;
  categories: { label: string; target: number }[];
}

interface AllPrefs {
  profile: ProfilePrefs;
  appearance: AppearancePrefs;
  locale: LocalePrefs;
  notifications: NotificationPrefs;
  cpd: CpdPrefs;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'sw', label: 'Kiswahili' },
  { code: 'rw', label: 'Kinyarwanda' },
];

const COUNTRIES = [
  { code: 'Rwanda', flag: '🇷🇼', currency: 'RWF' },
  { code: 'Kenya', flag: '🇰🇪', currency: 'KES' },
  { code: 'Uganda', flag: '🇺🇬', currency: 'UGX' },
  { code: 'Tanzania', flag: '🇹🇿', currency: 'TZS' },
];

const DATE_FORMATS = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'];

const ACCENT_COLORS = [
  { label: 'Ink Blue', value: '#1E3A5F' },
  { label: 'Amber', value: '#B45309' },
  { label: 'Wine', value: '#7A2222' },
  { label: 'Sky', value: '#0369A1' },
  { label: 'Emerald', value: '#1F7A4D' },
  { label: 'Violet', value: '#6D3FB0' },
];

const DEFAULT_PREFS: AllPrefs = {
  profile: {
    displayName: 'Amara Nkusi',
    email: 'amara.student@taxiq.africa',
    role: 'student',
    bio: '',
    organization: '',
    membershipId: '',
  },
  appearance: {
    theme: 'dark',
    accentColor: '#1E3A5F',
    fontSize: 'md',
  },
  locale: {
    language: 'en',
    country: 'Rwanda',
    currency: 'RWF',
    dateFormat: 'DD/MM/YYYY',
  },
  notifications: {
    examReminders: true,
    cpdDeadlines: true,
    newTools: false,
    weeklyDigest: true,
    membershipRenewal: true,
    taxUpdates: false,
  },
  cpd: {
    annualTarget: 40,
    currentHours: 12,
    reminderFrequency: 'monthly',
    trackByCategory: true,
    categories: [
      { label: 'Technical Competence', target: 20 },
      { label: 'Ethics & Professionalism', target: 8 },
      { label: 'Management & Leadership', target: 6 },
      { label: 'Digital & Technology', target: 6 },
    ],
  },
};

const STORAGE_KEY = 'taxiq-user-preferences';

// ─── Section Nav ─────────────────────────────────────────────────────────────

const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: UserCircleIcon },
  { id: 'appearance', label: 'Appearance', icon: PaintBrushIcon },
  { id: 'locale', label: 'Language & Region', icon: LanguageIcon },
  { id: 'notifications', label: 'Notifications', icon: BellIcon },
  { id: 'cpd', label: 'CPD Targets', icon: AcademicCapIcon },
];

// ─── Toggle ───────────────────────────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex items-center justify-between gap-4 cursor-pointer group">
      <span className="text-sm text-foreground group-hover:text-primary transition-colors">
        {label}
      </span>
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary/40 ${checked ? 'bg-primary' : 'bg-muted-foreground/30'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-5' : 'translate-x-0'}`}
        />
      </button>
    </label>
  );
}

// ─── Section Card ─────────────────────────────────────────────────────────────

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-6 flex flex-col gap-5">
      <h2 className="font-display font-700 text-lg text-foreground">{title}</h2>
      {children}
    </div>
  );
}

// ─── Field ────────────────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        {label}
      </label>
      {children}
    </div>
  );
}

function Input({
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
    />
  );
}

function Select({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function UserPreferencesClient() {
  const [prefs, setPrefs] = useState<AllPrefs>(DEFAULT_PREFS);
  const [activeSection, setActiveSection] = useState('profile');
  const [saved, setSaved] = useState(false);

  // Load from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AllPrefs>;
        setPrefs((prev) => ({
          profile: { ...prev.profile, ...parsed.profile },
          appearance: { ...prev.appearance, ...parsed.appearance },
          locale: { ...prev.locale, ...parsed.locale },
          notifications: { ...prev.notifications, ...parsed.notifications },
          cpd: { ...prev.cpd, ...parsed.cpd },
        }));
      }
    } catch {
      // ignore
    }
  }, []);

  const save = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    // Also sync country & dark mode to existing keys
    localStorage.setItem('taxiq-country', prefs.locale.country);
    if (prefs.appearance.theme === 'dark') {
      localStorage.setItem('taxiq-dark-mode', 'true');
      document.documentElement.classList.add('dark');
    } else if (prefs.appearance.theme === 'light') {
      localStorage.setItem('taxiq-dark-mode', 'false');
      document.documentElement.classList.remove('dark');
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const updateProfile = (patch: Partial<ProfilePrefs>) =>
    setPrefs((p) => ({ ...p, profile: { ...p.profile, ...patch } }));

  const updateAppearance = (patch: Partial<AppearancePrefs>) =>
    setPrefs((p) => ({ ...p, appearance: { ...p.appearance, ...patch } }));

  const updateLocale = (patch: Partial<LocalePrefs>) =>
    setPrefs((p) => ({ ...p, locale: { ...p.locale, ...patch } }));

  const updateNotifications = (patch: Partial<NotificationPrefs>) =>
    setPrefs((p) => ({ ...p, notifications: { ...p.notifications, ...patch } }));

  const updateCpd = (patch: Partial<CpdPrefs>) =>
    setPrefs((p) => ({ ...p, cpd: { ...p.cpd, ...patch } }));

  const updateCpdCategory = (idx: number, target: number) => {
    const cats = [...prefs.cpd.categories];
    cats[idx] = { ...cats[idx], target };
    updateCpd({ categories: cats });
  };

  const roleIcon =
    prefs.profile.role === 'firm' ? (
      <BuildingOffice2Icon className="w-5 h-5" />
    ) : prefs.profile.role === 'practitioner' ? (
      <BriefcaseIcon className="w-5 h-5" />
    ) : (
      <AcademicCapIcon className="w-5 h-5" />
    );

  const cpdPercent = Math.min(
    100,
    Math.round((prefs.cpd.currentHours / prefs.cpd.annualTarget) * 100)
  );

  return (
    <div className="max-w-screen-xl mx-auto px-4 lg:px-8 py-8 flex flex-col gap-8">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-1">
            Account
          </p>
          <h1 className="font-display font-800 text-3xl text-foreground">User Preferences</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Personalise your TaxIQ Africa experience. Changes are saved to your browser.
          </p>
        </div>
        <button
          onClick={save}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 ${saved ? 'bg-success/20 text-success border border-success/30' : 'btn-primary'}`}
        >
          {saved ? (
            <>
              <CheckCircleIcon className="w-4 h-4" /> Saved!
            </>
          ) : (
            'Save Preferences'
          )}
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar nav */}
        <aside className="lg:w-56 shrink-0">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
            {SECTIONS.map((s) => {
              const Icon = s.icon;
              const active = activeSection === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-150 ${active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {s.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Content */}
        <div className="flex-1 flex flex-col gap-6">
          {/* ── Profile ── */}
          {activeSection === 'profile' && (
            <>
              <SectionCard title="Profile Information">
                {/* Role selector */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    I am a
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {(['student', 'practitioner', 'firm'] as UserRole[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => updateProfile({ role: r })}
                        className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border text-sm font-medium transition-all duration-150 ${prefs.profile.role === r ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'}`}
                      >
                        {r === 'student' && <AcademicCapIcon className="w-5 h-5" />}
                        {r === 'practitioner' && <BriefcaseIcon className="w-5 h-5" />}
                        {r === 'firm' && <BuildingOffice2Icon className="w-5 h-5" />}
                        <span className="capitalize">{r}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Display Name">
                    <Input
                      value={prefs.profile.displayName}
                      onChange={(v) => updateProfile({ displayName: v })}
                      placeholder="Your name"
                    />
                  </Field>
                  <Field label="Email">
                    <Input
                      value={prefs.profile.email}
                      onChange={(v) => updateProfile({ email: v })}
                      placeholder="you@example.com"
                      type="email"
                    />
                  </Field>
                </div>

                <Field label="Bio / Short Description">
                  <textarea
                    value={prefs.profile.bio}
                    onChange={(e) => updateProfile({ bio: e.target.value })}
                    placeholder="Tell us a bit about yourself…"
                    rows={3}
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition resize-none"
                  />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label={
                      prefs.profile.role === 'student'
                        ? 'Institution / University'
                        : 'Organisation / Firm'
                    }
                  >
                    <Input
                      value={prefs.profile.organization}
                      onChange={(v) => updateProfile({ organization: v })}
                      placeholder={
                        prefs.profile.role === 'student'
                          ? 'e.g. University of Rwanda'
                          : 'e.g. Deloitte Rwanda'
                      }
                    />
                  </Field>
                  <Field label="ICPAR / Membership ID">
                    <Input
                      value={prefs.profile.membershipId}
                      onChange={(v) => updateProfile({ membershipId: v })}
                      placeholder="e.g. ICPAR-2024-0012"
                    />
                  </Field>
                </div>
              </SectionCard>

              {/* Role-specific info card */}
              <div
                className={`flex items-start gap-3 p-4 rounded-xl border ${prefs.profile.role === 'firm' ? 'border-firm/30 bg-firm/5' : prefs.profile.role === 'practitioner' ? 'border-secondary/30 bg-secondary/5' : 'border-primary/30 bg-primary/5'}`}
              >
                <span
                  className={`mt-0.5 ${prefs.profile.role === 'firm' ? 'text-firm' : prefs.profile.role === 'practitioner' ? 'text-secondary' : 'text-primary'}`}
                >
                  {roleIcon}
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground capitalize">
                    {prefs.profile.role} Account
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {prefs.profile.role === 'student' &&
                      'Access free study materials, CPA paper mapper, quiz zones, and exam prep tools.'}
                    {prefs.profile.role === 'practitioner' &&
                      'Get premium calculators, CPD tracking, audit tools, and professional resources.'}
                    {prefs.profile.role === 'firm' &&
                      'Manage team CPD, bulk compliance tools, payroll register, and firm-wide analytics.'}
                  </p>
                </div>
              </div>
            </>
          )}

          {/* ── Appearance ── */}
          {activeSection === 'appearance' && (
            <SectionCard title="Appearance & Theme">
              <Field label="Theme">
                <div className="grid grid-cols-3 gap-3">
                  {(['light', 'dark', 'system'] as const).map((t) => {
                    const ThemeIcon =
                      t === 'light' ? SunIcon : t === 'dark' ? MoonIcon : ComputerDesktopIcon;
                    return (
                      <button
                        key={t}
                        onClick={() => updateAppearance({ theme: t })}
                        className={`flex items-center justify-center gap-1.5 py-3 rounded-xl border text-sm font-medium capitalize transition-all duration-150 ${prefs.appearance.theme === t ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'}`}
                      >
                        <ThemeIcon className="w-4 h-4" aria-hidden="true" />
                        {t === 'light' ? 'Light' : t === 'dark' ? 'Dark' : 'System'}
                      </button>
                    );
                  })}
                </div>
              </Field>

              <Field label="Accent Colour">
                <div className="flex flex-wrap gap-3">
                  {ACCENT_COLORS.map((c) => (
                    <button
                      key={c.value}
                      onClick={() => updateAppearance({ accentColor: c.value })}
                      title={c.label}
                      className={`w-9 h-9 rounded-full border-2 transition-all duration-150 ${prefs.appearance.accentColor === c.value ? 'border-foreground scale-110 shadow-md' : 'border-transparent hover:scale-105'}`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Selected: <span className="font-mono">{prefs.appearance.accentColor}</span>
                </p>
              </Field>

              <Field label="Font Size">
                <div className="flex gap-3">
                  {(
                    [
                      { v: 'sm', label: 'Small' },
                      { v: 'md', label: 'Medium' },
                      { v: 'lg', label: 'Large' },
                    ] as { v: 'sm' | 'md' | 'lg'; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.v}
                      onClick={() => updateAppearance({ fontSize: f.v })}
                      className={`flex-1 py-2.5 rounded-xl border text-sm font-medium transition-all duration-150 ${prefs.appearance.fontSize === f.v ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/40'}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </Field>
            </SectionCard>
          )}

          {/* ── Locale ── */}
          {activeSection === 'locale' && (
            <SectionCard title="Language & Region">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Language">
                  <Select
                    value={prefs.locale.language}
                    onChange={(v) => updateLocale({ language: v })}
                    options={LANGUAGES.map((l) => ({ value: l.code, label: l.label }))}
                  />
                </Field>
                <Field label="Country / Jurisdiction">
                  <Select
                    value={prefs.locale.country}
                    onChange={(v) => {
                      const found = COUNTRIES.find((c) => c.code === v);
                      updateLocale({ country: v, currency: found?.currency ?? 'RWF' });
                    }}
                    options={COUNTRIES.map((c) => ({
                      value: c.code,
                      label: `${c.flag} ${c.code}`,
                    }))}
                  />
                </Field>
                <Field label="Currency">
                  <Select
                    value={prefs.locale.currency}
                    onChange={(v) => updateLocale({ currency: v })}
                    options={COUNTRIES.map((c) => ({
                      value: c.currency,
                      label: `${c.currency} — ${c.code}`,
                    }))}
                  />
                </Field>
                <Field label="Date Format">
                  <Select
                    value={prefs.locale.dateFormat}
                    onChange={(v) => updateLocale({ dateFormat: v })}
                    options={DATE_FORMATS.map((f) => ({ value: f, label: f }))}
                  />
                </Field>
              </div>

              <div className="p-4 rounded-xl bg-muted border border-border">
                <p className="text-xs text-muted-foreground font-medium mb-1">Preview</p>
                <p className="text-sm text-foreground font-mono">
                  {prefs.locale.country} · {prefs.locale.currency} · {prefs.locale.dateFormat} ·{' '}
                  {LANGUAGES.find((l) => l.code === prefs.locale.language)?.label}
                </p>
              </div>
            </SectionCard>
          )}

          {/* ── Notifications ── */}
          {activeSection === 'notifications' && (
            <SectionCard title="Notification Preferences">
              <div className="flex flex-col gap-4">
                <Toggle
                  checked={prefs.notifications.examReminders}
                  onChange={(v) => updateNotifications({ examReminders: v })}
                  label="Exam sitting reminders (ICPAR / CPA)"
                />
                <Toggle
                  checked={prefs.notifications.cpdDeadlines}
                  onChange={(v) => updateNotifications({ cpdDeadlines: v })}
                  label="CPD deadline alerts"
                />
                <Toggle
                  checked={prefs.notifications.membershipRenewal}
                  onChange={(v) => updateNotifications({ membershipRenewal: v })}
                  label="Membership renewal reminders"
                />
                <Toggle
                  checked={prefs.notifications.taxUpdates}
                  onChange={(v) => updateNotifications({ taxUpdates: v })}
                  label="RRA / tax law updates"
                />
                <Toggle
                  checked={prefs.notifications.newTools}
                  onChange={(v) => updateNotifications({ newTools: v })}
                  label="New tools & features announcements"
                />
                <Toggle
                  checked={prefs.notifications.weeklyDigest}
                  onChange={(v) => updateNotifications({ weeklyDigest: v })}
                  label="Weekly digest email"
                />
              </div>
            </SectionCard>
          )}

          {/* ── CPD ── */}
          {activeSection === 'cpd' && (
            <>
              <SectionCard title="CPD Hour Targets">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Annual CPD Target (hours)">
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={10}
                        max={120}
                        step={5}
                        value={prefs.cpd.annualTarget}
                        onChange={(e) => updateCpd({ annualTarget: Number(e.target.value) })}
                        className="flex-1 accent-primary"
                      />
                      <span className="w-14 text-center font-mono font-semibold text-primary text-sm bg-primary/10 rounded-lg py-1">
                        {prefs.cpd.annualTarget}h
                      </span>
                    </div>
                  </Field>
                  <Field label="Hours Completed So Far">
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={prefs.cpd.annualTarget}
                        step={1}
                        value={prefs.cpd.currentHours}
                        onChange={(e) => updateCpd({ currentHours: Number(e.target.value) })}
                        className="flex-1 accent-primary"
                      />
                      <span className="w-14 text-center font-mono font-semibold text-secondary text-sm bg-secondary/10 rounded-lg py-1">
                        {prefs.cpd.currentHours}h
                      </span>
                    </div>
                  </Field>
                </div>

                {/* Progress bar */}
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Progress</span>
                    <span className="font-semibold text-foreground">
                      {prefs.cpd.currentHours} / {prefs.cpd.annualTarget} hrs ({cpdPercent}%)
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${cpdPercent}%`,
                        backgroundColor:
                          cpdPercent >= 100
                            ? 'var(--success)'
                            : cpdPercent >= 60
                              ? 'var(--primary)'
                              : 'var(--secondary)',
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Reminder Frequency">
                    <Select
                      value={prefs.cpd.reminderFrequency}
                      onChange={(v) =>
                        updateCpd({ reminderFrequency: v as 'weekly' | 'monthly' | 'quarterly' })
                      }
                      options={[
                        { value: 'weekly', label: 'Weekly' },
                        { value: 'monthly', label: 'Monthly' },
                        { value: 'quarterly', label: 'Quarterly' },
                      ]}
                    />
                  </Field>
                  <div className="flex items-end">
                    <Toggle
                      checked={prefs.cpd.trackByCategory}
                      onChange={(v) => updateCpd({ trackByCategory: v })}
                      label="Track CPD by category"
                    />
                  </div>
                </div>
              </SectionCard>

              {prefs.cpd.trackByCategory && (
                <SectionCard title="CPD Category Targets">
                  <p className="text-xs text-muted-foreground -mt-2">
                    Set hour targets per ICPAR CPD category. Total should not exceed your annual
                    target.
                  </p>
                  <div className="flex flex-col gap-4">
                    {prefs.cpd.categories.map((cat, idx) => (
                      <div key={cat.label} className="flex flex-col gap-1.5">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-foreground">{cat.label}</span>
                          <span className="font-mono text-xs text-primary font-semibold">
                            {cat.target}h
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={40}
                          step={1}
                          value={cat.target}
                          onChange={(e) => updateCpdCategory(idx, Number(e.target.value))}
                          className="w-full accent-primary"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-xs pt-1 border-t border-border">
                    <span className="text-muted-foreground">Category total</span>
                    <span
                      className={`font-semibold font-mono ${prefs.cpd.categories.reduce((a, c) => a + c.target, 0) > prefs.cpd.annualTarget ? 'text-danger' : 'text-success'}`}
                    >
                      {prefs.cpd.categories.reduce((a, c) => a + c.target, 0)}h /{' '}
                      {prefs.cpd.annualTarget}h
                    </span>
                  </div>
                </SectionCard>
              )}
            </>
          )}

          {/* Save button (bottom) */}
          <div className="flex justify-end">
            <button
              onClick={save}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 ${saved ? 'bg-success/20 text-success border border-success/30' : 'btn-primary'}`}
            >
              {saved ? (
                <>
                  <CheckCircleIcon className="w-4 h-4" /> Preferences Saved!
                </>
              ) : (
                'Save Preferences'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
