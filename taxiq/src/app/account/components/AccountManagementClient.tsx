'use client';
import React, { useState, useEffect } from 'react';
import {
  UserCircleIcon,
  BellIcon,
  ShieldCheckIcon,
  ArrowDownTrayIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeSlashIcon,
  CameraIcon,
  KeyIcon,
  DevicePhoneMobileIcon,
  ClockIcon,
  DocumentArrowDownIcon,
  TrashIcon,
  ExclamationTriangleIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProfileData {
  fullName: string;
  email: string;
  phone: string;
  jobTitle: string;
  organization: string;
  membershipId: string;
  timezone: string;
  bio: string;
}

interface NotificationSettings {
  teamUpdates: boolean;
  cpdDeadlines: boolean;
  toolAccessChanges: boolean;
  weeklyReport: boolean;
  memberJoins: boolean;
  systemAlerts: boolean;
  emailDigest: 'daily' | 'weekly' | 'never';
}

interface SecurityData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  twoFactorEnabled: boolean;
  sessionTimeout: '30min' | '1hr' | '4hr' | '8hr';
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SECTIONS = [
  { id: 'profile', label: 'Profile Info', icon: UserCircleIcon, color: 'text-sky-400' },
  { id: 'notifications', label: 'Notifications', icon: BellIcon, color: 'text-amber-400' },
  { id: 'security', label: 'Password & Security', icon: ShieldCheckIcon, color: 'text-success' },
  { id: 'export', label: 'Data Export', icon: ArrowDownTrayIcon, color: 'text-violet-400' },
];

const TIMEZONES = [
  'Africa/Kigali (UTC+2)',
  'Africa/Nairobi (UTC+3)',
  'Africa/Kampala (UTC+3)',
  'Africa/Dar_es_Salaam (UTC+3)',
];

const DEFAULT_PROFILE: ProfileData = {
  fullName: 'Claudine Uwimana',
  email: 'c.uwimana@taxiq.africa',
  phone: '+250 788 123 456',
  jobTitle: 'Team Coordinator',
  organization: 'ICPAR Firm — Kigali',
  membershipId: 'ICPAR-TC-2024-0081',
  timezone: 'Africa/Kigali (UTC+2)',
  bio: 'Managing CPD compliance and tool access for a team of 14 practitioners across Rwanda.',
};

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  teamUpdates: true,
  cpdDeadlines: true,
  toolAccessChanges: true,
  weeklyReport: true,
  memberJoins: false,
  systemAlerts: true,
  emailDigest: 'weekly',
};

const EXPORT_OPTIONS = [
  {
    id: 'team-cpd',
    label: 'Team CPD Report',
    description: 'All CPD hours, categories, and compliance status for your team',
    format: 'CSV / PDF',
    icon: DocumentArrowDownIcon,
    color: 'text-violet-400',
    bg: 'bg-violet-400/10',
  },
  {
    id: 'tool-usage',
    label: 'Tool Usage Log',
    description: 'Calculator runs, quiz attempts, and tool access history',
    format: 'CSV',
    icon: ArrowDownTrayIcon,
    color: 'text-sky-400',
    bg: 'bg-sky-400/10',
  },
  {
    id: 'member-list',
    label: 'Member Directory',
    description: 'Full team roster with roles, membership IDs, and status',
    format: 'CSV / XLSX',
    icon: UserCircleIcon,
    color: 'text-amber-400',
    bg: 'bg-amber-400/10',
  },
  {
    id: 'performance',
    label: 'Performance Summary',
    description: 'Aggregated quiz scores, tool adoption, and engagement metrics',
    format: 'PDF',
    icon: DocumentArrowDownIcon,
    color: 'text-success',
    bg: 'bg-success/10',
  },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-border last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary/40 ${checked ? 'bg-primary' : 'bg-muted'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-5' : 'translate-x-0'}`}
        />
      </button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
        {label}
      </label>
      {children}
    </div>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  type = 'text',
  readOnly,
}: {
  value: string;
  onChange?: (v: string) => void;
  placeholder?: string;
  type?: string;
  readOnly?: boolean;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      readOnly={readOnly}
      className={`w-full px-3.5 py-2.5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`}
    />
  );
}

function SelectInput({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

function SaveBar({ onSave, saved }: { onSave: () => void; saved: boolean }) {
  return (
    <div className="flex items-center justify-end gap-3 pt-4 mt-2 border-t border-border">
      {saved && (
        <span className="flex items-center gap-1.5 text-sm text-primary font-medium">
          <CheckCircleIcon className="w-4 h-4" />
          Saved
        </span>
      )}
      <button
        onClick={onSave}
        className="px-5 py-2 rounded-xl bg-primary hover:bg-accent text-primary-foreground text-sm font-bold transition-colors"
      >
        Save Changes
      </button>
    </div>
  );
}

// ─── Section: Profile ─────────────────────────────────────────────────────────

function ProfileSection({
  profile,
  onChange,
  onSave,
  saved,
}: {
  profile: ProfileData;
  onChange: (p: ProfileData) => void;
  onSave: () => void;
  saved: boolean;
}) {
  const set = (key: keyof ProfileData) => (v: string) => onChange({ ...profile, [key]: v });

  return (
    <div className="flex flex-col gap-6">
      {/* Avatar */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500 to-violet-600 flex items-center justify-center text-foreground text-2xl font-bold select-none">
            {profile.fullName
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)}
          </div>
          <button className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-muted border border-border flex items-center justify-center hover:bg-muted transition-colors">
            <CameraIcon className="w-3 h-3 text-muted-foreground" />
          </button>
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">{profile.fullName}</p>
          <p className="text-xs text-muted-foreground">{profile.jobTitle}</p>
          <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-sky-400/10 border border-sky-400/20 text-[10px] font-semibold text-sky-400">
            Team Coordinator
          </span>
        </div>
      </div>

      {/* Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Full Name">
          <TextInput
            value={profile.fullName}
            onChange={set('fullName')}
            placeholder="Your full name"
          />
        </Field>
        <Field label="Email Address">
          <TextInput
            value={profile.email}
            onChange={set('email')}
            type="email"
            placeholder="you@example.com"
          />
        </Field>
        <Field label="Phone Number">
          <TextInput value={profile.phone} onChange={set('phone')} placeholder="+250 7xx xxx xxx" />
        </Field>
        <Field label="Job Title">
          <TextInput
            value={profile.jobTitle}
            onChange={set('jobTitle')}
            placeholder="e.g. Team Coordinator"
          />
        </Field>
        <Field label="Organisation">
          <TextInput
            value={profile.organization}
            onChange={set('organization')}
            placeholder="Firm or company name"
          />
        </Field>
        <Field label="Membership ID">
          <TextInput value={profile.membershipId} readOnly />
        </Field>
        <Field label="Timezone">
          <SelectInput value={profile.timezone} onChange={set('timezone')} options={TIMEZONES} />
        </Field>
      </div>
      <Field label="Bio / About">
        <textarea
          value={profile.bio}
          onChange={(e) => set('bio')(e.target.value)}
          rows={3}
          placeholder="Brief description of your role..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition resize-none"
        />
      </Field>
      <SaveBar onSave={onSave} saved={saved} />
    </div>
  );
}

// ─── Section: Notifications ───────────────────────────────────────────────────

function NotificationsSection({
  notifs,
  onChange,
  onSave,
  saved,
}: {
  notifs: NotificationSettings;
  onChange: (n: NotificationSettings) => void;
  onSave: () => void;
  saved: boolean;
}) {
  const set = (key: keyof NotificationSettings) => (v: boolean) =>
    onChange({ ...notifs, [key]: v });

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-card border border-border rounded-2xl px-5 py-2">
        <Toggle
          checked={notifs.teamUpdates}
          onChange={set('teamUpdates')}
          label="Team Updates"
          description="Member status changes, role assignments, and team activity"
        />
        <Toggle
          checked={notifs.cpdDeadlines}
          onChange={set('cpdDeadlines')}
          label="CPD Deadlines"
          description="Alerts when team members are at risk of missing CPD targets"
        />
        <Toggle
          checked={notifs.toolAccessChanges}
          onChange={set('toolAccessChanges')}
          label="Tool Access Changes"
          description="When tool permissions are granted or revoked for your team"
        />
        <Toggle
          checked={notifs.weeklyReport}
          onChange={set('weeklyReport')}
          label="Weekly Performance Report"
          description="Automated summary of team activity every Monday"
        />
        <Toggle
          checked={notifs.memberJoins}
          onChange={set('memberJoins')}
          label="New Member Joins"
          description="Notify when someone joins your team or requests access"
        />
        <Toggle
          checked={notifs.systemAlerts}
          onChange={set('systemAlerts')}
          label="System Alerts"
          description="Platform maintenance, downtime, and critical updates"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          Email Digest Frequency
        </label>
        <div className="flex gap-2 flex-wrap">
          {(['daily', 'weekly', 'never'] as const).map((opt) => (
            <button
              key={opt}
              onClick={() => onChange({ ...notifs, emailDigest: opt })}
              className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors capitalize ${
                notifs.emailDigest === opt
                  ? 'bg-amber-400/10 border-amber-400/30 text-amber-400'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <SaveBar onSave={onSave} saved={saved} />
    </div>
  );
}

// ─── Section: Security ────────────────────────────────────────────────────────

function SecuritySection({
  security,
  onChange,
  onSave,
  saved,
}: {
  security: SecurityData;
  onChange: (s: SecurityData) => void;
  onSave: () => void;
  saved: boolean;
}) {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const set = (key: keyof SecurityData) => (v: string | boolean) =>
    onChange({ ...security, [key]: v });

  const passwordStrength = (() => {
    const p = security.newPassword;
    if (!p) return null;
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    if (score <= 1) return { label: 'Weak', color: 'bg-red-500', width: 'w-1/4' };
    if (score === 2) return { label: 'Fair', color: 'bg-amber-400', width: 'w-2/4' };
    if (score === 3) return { label: 'Good', color: 'bg-sky-400', width: 'w-3/4' };
    return { label: 'Strong', color: 'bg-primary', width: 'w-full' };
  })();

  const passwordMismatch =
    security.confirmPassword && security.newPassword !== security.confirmPassword;

  return (
    <div className="flex flex-col gap-6">
      {/* Change Password */}
      <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 mb-1">
          <KeyIcon className="w-4 h-4 text-success" />
          <h3 className="text-sm font-semibold text-foreground">Change Password</h3>
        </div>

        <Field label="Current Password">
          <div className="relative">
            <TextInput
              value={security.currentPassword}
              onChange={(v) => set('currentPassword')(v)}
              type={showCurrent ? 'text' : 'password'}
              placeholder="Enter current password"
            />
            <button
              onClick={() => setShowCurrent(!showCurrent)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-muted-foreground transition-colors"
            >
              {showCurrent ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
            </button>
          </div>
        </Field>

        <Field label="New Password">
          <div className="relative">
            <TextInput
              value={security.newPassword}
              onChange={(v) => set('newPassword')(v)}
              type={showNew ? 'text' : 'password'}
              placeholder="Min. 8 characters"
            />
            <button
              onClick={() => setShowNew(!showNew)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-muted-foreground transition-colors"
            >
              {showNew ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
            </button>
          </div>
          {passwordStrength && (
            <div className="flex items-center gap-2 mt-1.5">
              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${passwordStrength.color} ${passwordStrength.width}`}
                />
              </div>
              <span className="text-xs text-muted-foreground">{passwordStrength.label}</span>
            </div>
          )}
        </Field>

        <Field label="Confirm New Password">
          <div className="relative">
            <TextInput
              value={security.confirmPassword}
              onChange={(v) => set('confirmPassword')(v)}
              type={showConfirm ? 'text' : 'password'}
              placeholder="Re-enter new password"
            />
            <button
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-muted-foreground transition-colors"
            >
              {showConfirm ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
            </button>
          </div>
          {passwordMismatch && <p className="text-xs text-red-400 mt-1">Passwords do not match</p>}
        </Field>
      </div>

      {/* 2FA */}
      <div className="bg-card border border-border rounded-2xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-success/10 flex items-center justify-center shrink-0">
            <DevicePhoneMobileIcon className="w-5 h-5 text-success" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Two-Factor Authentication</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Add an extra layer of security to your account
            </p>
            {security.twoFactorEnabled && (
              <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-success/10 border border-success/20 text-[10px] font-semibold text-success">
                <CheckCircleIcon className="w-3 h-3" /> Enabled
              </span>
            )}
          </div>
        </div>
        <button
          onClick={() => set('twoFactorEnabled')(!security.twoFactorEnabled)}
          className={`shrink-0 px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
            security.twoFactorEnabled
              ? 'bg-card border-border text-muted-foreground hover:text-red-400 hover:border-red-400/30'
              : 'bg-success/10 border-success/30 text-success hover:bg-success/20'
          }`}
        >
          {security.twoFactorEnabled ? 'Disable' : 'Enable'}
        </button>
      </div>

      {/* Session Timeout */}
      <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <ClockIcon className="w-4 h-4 text-success" />
          <h3 className="text-sm font-semibold text-foreground">Session Timeout</h3>
        </div>
        <div className="flex gap-2 flex-wrap">
          {(['30min', '1hr', '4hr', '8hr'] as const).map((opt) => (
            <button
              key={opt}
              onClick={() => set('sessionTimeout')(opt)}
              className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                security.sessionTimeout === opt
                  ? 'bg-success/10 border-success/30 text-success'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Auto-logout after inactivity period</p>
      </div>

      <SaveBar onSave={onSave} saved={saved} />
    </div>
  );
}

// ─── Section: Data Export ─────────────────────────────────────────────────────

function ExportSection() {
  const [exporting, setExporting] = useState<string | null>(null);
  const [exported, setExported] = useState<string[]>([]);
  const [dateRange, setDateRange] = useState<'30d' | '90d' | '6m' | '1y'>('90d');

  const handleExport = (id: string) => {
    setExporting(id);
    setTimeout(() => {
      setExporting(null);
      setExported((prev) => [...prev, id]);
      setTimeout(() => setExported((prev) => prev.filter((e) => e !== id)), 3000);
    }, 1500);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Date range */}
      <div className="flex flex-col gap-2">
        <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          Export Date Range
        </label>
        <div className="flex gap-2 flex-wrap">
          {(
            [
              ['30d', 'Last 30 days'],
              ['90d', 'Last 90 days'],
              ['6m', 'Last 6 months'],
              ['1y', 'Last year'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setDateRange(val)}
              className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                dateRange === val
                  ? 'bg-violet-400/10 border-violet-400/30 text-violet-400'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Export cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {EXPORT_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isExporting = exporting === opt.id;
          const isDone = exported.includes(opt.id);
          return (
            <div
              key={opt.id}
              className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3 hover:border-border transition-colors"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-xl ${opt.bg} flex items-center justify-center shrink-0`}
                >
                  <Icon className={`w-5 h-5 ${opt.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{opt.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                    {opt.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  {opt.format}
                </span>
                <button
                  onClick={() => handleExport(opt.id)}
                  disabled={isExporting}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    isDone
                      ? 'bg-primary/10 border-primary/30 text-primary'
                      : isExporting
                        ? 'bg-card border-border text-muted-foreground cursor-not-allowed'
                        : `${opt.bg} border-transparent ${opt.color} hover:opacity-80`
                  }`}
                >
                  {isDone ? (
                    <>
                      <CheckCircleIcon className="w-3.5 h-3.5" /> Downloaded
                    </>
                  ) : isExporting ? (
                    <>
                      <span className="w-3 h-3 rounded-full border-2 border-border border-t-transparent animate-spin" />{' '}
                      Exporting…
                    </>
                  ) : (
                    <>
                      <ArrowDownTrayIcon className="w-3.5 h-3.5" /> Export
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Danger zone */}
      <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <ExclamationTriangleIcon className="w-4 h-4 text-red-400" />
          <h3 className="text-sm font-semibold text-red-400">Danger Zone</h3>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-foreground">Delete Account Data</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Permanently remove all your personal data and preferences. Team data is retained.
            </p>
          </div>
          <button className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-semibold hover:bg-red-500/20 transition-colors">
            <TrashIcon className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AccountManagementClient() {
  const [activeSection, setActiveSection] = useState('profile');
  const [profile, setProfile] = useState<ProfileData>(DEFAULT_PROFILE);
  const [notifs, setNotifs] = useState<NotificationSettings>(DEFAULT_NOTIFICATIONS);
  const [security, setSecurity] = useState<SecurityData>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    twoFactorEnabled: false,
    sessionTimeout: '4hr',
  });
  const [savedSection, setSavedSection] = useState<string | null>(null);

  const handleSave = (section: string) => {
    setSavedSection(section);
    setTimeout(() => setSavedSection(null), 2500);
  };

  const activeInfo = SECTIONS.find((s) => s.id === activeSection)!;
  const ActiveIcon = activeInfo.icon;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-5xl mx-auto px-4 lg:px-8 py-8">
        {/* Page header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
            <span>Dashboard</span>
            <ChevronRightIcon className="w-3 h-3" />
            <span className="text-muted-foreground">Account</span>
          </div>
          <h1 className="font-display font-800 text-2xl lg:text-3xl text-foreground tracking-tight">
            Account Management
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage your profile, preferences, and security settings
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar nav */}
          <aside className="lg:w-56 shrink-0">
            <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
              {SECTIONS.map((section) => {
                const Icon = section.icon;
                const active = activeSection === section.id;
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-150 ${
                      active
                        ? 'bg-card border border-border text-foreground'
                        : 'text-muted-foreground hover:text-muted-foreground hover:bg-foreground/5 border border-transparent'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? section.color : 'text-muted-foreground'}`}
                    />
                    <span>{section.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Coordinator badge */}
            <div className="hidden lg:block mt-6 p-4 bg-card border border-border rounded-2xl">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded-lg bg-sky-400/10 flex items-center justify-center">
                  <UserCircleIcon className="w-4 h-4 text-sky-400" />
                </div>
                <span className="text-xs font-semibold text-foreground">Coordinator</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                You manage 14 team members and have full access to team settings.
              </p>
            </div>
          </aside>

          {/* Content panel */}
          <main className="flex-1 min-w-0">
            <div className="bg-card border border-border rounded-2xl p-5 lg:p-6">
              {/* Section header */}
              <div className="flex items-center gap-3 mb-6 pb-5 border-b border-border">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    activeSection === 'profile'
                      ? 'bg-sky-400/10'
                      : activeSection === 'notifications'
                        ? 'bg-amber-400/10'
                        : activeSection === 'security'
                          ? 'bg-success/10'
                          : 'bg-violet-400/10'
                  }`}
                >
                  <ActiveIcon className={`w-5 h-5 ${activeInfo.color}`} />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">{activeInfo.label}</h2>
                  <p className="text-xs text-muted-foreground">
                    {activeSection === 'profile' &&
                      'Your personal information and coordinator details'}
                    {activeSection === 'notifications' && 'Control how and when you receive alerts'}
                    {activeSection === 'security' && 'Manage your password and account security'}
                    {activeSection === 'export' && 'Download your team data in various formats'}
                  </p>
                </div>
              </div>

              {activeSection === 'profile' && (
                <ProfileSection
                  profile={profile}
                  onChange={setProfile}
                  onSave={() => handleSave('profile')}
                  saved={savedSection === 'profile'}
                />
              )}
              {activeSection === 'notifications' && (
                <NotificationsSection
                  notifs={notifs}
                  onChange={setNotifs}
                  onSave={() => handleSave('notifications')}
                  saved={savedSection === 'notifications'}
                />
              )}
              {activeSection === 'security' && (
                <SecuritySection
                  security={security}
                  onChange={setSecurity}
                  onSave={() => handleSave('security')}
                  saved={savedSection === 'security'}
                />
              )}
              {activeSection === 'export' && <ExportSection />}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
