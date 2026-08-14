'use client';
import React, { useState, useEffect } from 'react';
import {
  UserCircleIcon,
  BellIcon,
  ShieldCheckIcon,
  PaintBrushIcon,
  CreditCardIcon,
  CameraIcon,
  KeyIcon,
  DevicePhoneMobileIcon,
  ClockIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeSlashIcon,
  SparklesIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  StarIcon,
} from '@heroicons/react/24/outline';

// ─── Types ────────────────────────────────────────────────────────────────────

interface AccountDetails {
  fullName: string;
  email: string;
  phone: string;
  jobTitle: string;
  organization: string;
  membershipId: string;
  timezone: string;
  bio: string;
}

interface SubscriptionInfo {
  plan: 'free' | 'premium' | 'firm';
  status: 'active' | 'trial' | 'expired' | 'cancelled';
  renewalDate: string;
  billingCycle: 'monthly' | 'annual';
  seats: number;
  usedSeats: number;
  features: string[];
}

interface NotificationPrefs {
  examReminders: boolean;
  cpdDeadlines: boolean;
  newTools: boolean;
  weeklyDigest: boolean;
  membershipRenewal: boolean;
  taxUpdates: boolean;
  emailDigest: 'daily' | 'weekly' | 'never';
}

interface AppearancePrefs {
  theme: 'light' | 'dark' | 'system';
  fontSize: 'sm' | 'md' | 'lg';
  language: string;
  country: string;
}

interface SecurityPrefs {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  twoFactorEnabled: boolean;
  sessionTimeout: '30min' | '1hr' | '4hr' | '8hr';
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SECTIONS = [
  {
    id: 'account',
    label: 'Account Details',
    icon: UserCircleIcon,
    color: 'text-sky-400',
    bg: 'bg-sky-400/10',
  },
  {
    id: 'subscription',
    label: 'Subscription',
    icon: CreditCardIcon,
    color: 'text-primary',
    bg: 'bg-primary/10',
  },
  {
    id: 'preferences',
    label: 'Preferences',
    icon: PaintBrushIcon,
    color: 'text-violet-400',
    bg: 'bg-violet-400/10',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: BellIcon,
    color: 'text-amber-400',
    bg: 'bg-amber-400/10',
  },
  {
    id: 'security',
    label: 'Security',
    icon: ShieldCheckIcon,
    color: 'text-success',
    bg: 'bg-success/10',
  },
];

const TIMEZONES = [
  'Africa/Kigali (UTC+2)',
  'Africa/Nairobi (UTC+3)',
  'Africa/Kampala (UTC+3)',
  'Africa/Dar_es_Salaam (UTC+3)',
];

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'sw', label: 'Kiswahili' },
  { code: 'rw', label: 'Kinyarwanda' },
];

const COUNTRIES = [
  { code: 'Rwanda', flag: '🇷🇼' },
  { code: 'Kenya', flag: '🇰🇪' },
  { code: 'Uganda', flag: '🇺🇬' },
  { code: 'Tanzania', flag: '🇹🇿' },
];

const DEFAULT_ACCOUNT: AccountDetails = {
  fullName: 'Claudine Uwimana',
  email: 'c.uwimana@taxiq.africa',
  phone: '+250 788 123 456',
  jobTitle: 'Senior Tax Practitioner',
  organization: 'ICPAR Firm — Kigali',
  membershipId: 'ICPAR-TC-2024-0081',
  timezone: 'Africa/Kigali (UTC+2)',
  bio: 'Managing CPD compliance and tool access for a team of 14 practitioners across Rwanda.',
};

const DEFAULT_SUBSCRIPTION: SubscriptionInfo = {
  plan: 'premium',
  status: 'active',
  renewalDate: '2025-08-15',
  billingCycle: 'annual',
  seats: 20,
  usedSeats: 14,
  features: [
    'All tax calculators',
    'Unlimited tool usage',
    'CPD tracking & reports',
    'Team management (20 seats)',
    'Priority support',
    'Data export (CSV/PDF)',
  ],
};

const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  examReminders: true,
  cpdDeadlines: true,
  newTools: false,
  weeklyDigest: true,
  membershipRenewal: true,
  taxUpdates: false,
  emailDigest: 'weekly',
};

const DEFAULT_APPEARANCE: AppearancePrefs = {
  theme: 'dark',
  fontSize: 'md',
  language: 'en',
  country: 'Rwanda',
};

const PLAN_COLORS: Record<string, string> = {
  free: 'text-muted-foreground',
  premium: 'text-primary',
  firm: 'text-violet-400',
};

const PLAN_BG: Record<string, string> = {
  free: 'bg-muted/10 border-border/20',
  premium: 'bg-primary/10 border-primary/20',
  firm: 'bg-violet-400/10 border-violet-400/20',
};

const STATUS_COLORS: Record<string, string> = {
  active: 'text-success',
  trial: 'text-amber-400',
  expired: 'text-red-400',
  cancelled: 'text-muted-foreground',
};

const STATUS_BG: Record<string, string> = {
  active: 'bg-success/10 border-success/20',
  trial: 'bg-amber-400/10 border-amber-400/20',
  expired: 'bg-red-400/10 border-red-400/20',
  cancelled: 'bg-muted/10 border-border/20',
};

const STORAGE_KEY = 'taxiq-profile-management';

// ─── Shared UI Primitives ─────────────────────────────────────────────────────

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
  options: { value: string; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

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

// ─── Section: Account Details ─────────────────────────────────────────────────

function AccountSection({
  account,
  onChange,
  onSave,
  saved,
}: {
  account: AccountDetails;
  onChange: (a: AccountDetails) => void;
  onSave: () => void;
  saved: boolean;
}) {
  const set = (key: keyof AccountDetails) => (v: string) => onChange({ ...account, [key]: v });

  return (
    <div className="flex flex-col gap-6">
      {/* Avatar row */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500 to-violet-600 flex items-center justify-center text-foreground text-2xl font-bold select-none">
            {account.fullName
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
          <p className="text-sm font-semibold text-foreground">{account.fullName}</p>
          <p className="text-xs text-muted-foreground">{account.jobTitle}</p>
          <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-sky-400/10 border border-sky-400/20 text-[10px] font-semibold text-sky-400">
            {account.membershipId}
          </span>
        </div>
      </div>

      {/* Fields grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Full Name">
          <TextInput
            value={account.fullName}
            onChange={set('fullName')}
            placeholder="Your full name"
          />
        </Field>
        <Field label="Email Address">
          <TextInput
            value={account.email}
            onChange={set('email')}
            type="email"
            placeholder="you@example.com"
          />
        </Field>
        <Field label="Phone Number">
          <TextInput value={account.phone} onChange={set('phone')} placeholder="+250 7xx xxx xxx" />
        </Field>
        <Field label="Job Title">
          <TextInput
            value={account.jobTitle}
            onChange={set('jobTitle')}
            placeholder="e.g. Tax Practitioner"
          />
        </Field>
        <Field label="Organisation">
          <TextInput
            value={account.organization}
            onChange={set('organization')}
            placeholder="Firm or company name"
          />
        </Field>
        <Field label="Membership ID">
          <TextInput value={account.membershipId} readOnly />
        </Field>
        <Field label="Timezone">
          <SelectInput
            value={account.timezone}
            onChange={set('timezone')}
            options={TIMEZONES.map((t) => ({ value: t, label: t }))}
          />
        </Field>
      </div>

      <Field label="Bio / About">
        <textarea
          value={account.bio}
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

// ─── Section: Subscription ────────────────────────────────────────────────────

function SubscriptionSection({ sub }: { sub: SubscriptionInfo }) {
  const [cancelling, setCancelling] = useState(false);

  const seatPct = Math.round((sub.usedSeats / sub.seats) * 100);

  return (
    <div className="flex flex-col gap-5">
      {/* Plan card */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <StarIcon className={`w-4 h-4 ${PLAN_COLORS[sub.plan]}`} />
              <span className={`text-base font-bold capitalize ${PLAN_COLORS[sub.plan]}`}>
                {sub.plan} Plan
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Billed {sub.billingCycle} · Renews {sub.renewalDate}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold capitalize ${STATUS_BG[sub.status]} ${STATUS_COLORS[sub.status]}`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${sub.status === 'active' ? 'bg-success' : sub.status === 'trial' ? 'bg-amber-400' : 'bg-red-400'}`}
              />
              {sub.status}
            </span>
          </div>
        </div>

        {/* Seat usage */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-muted-foreground">Seat Usage</span>
            <span className="text-xs font-semibold text-foreground">
              {sub.usedSeats} / {sub.seats} seats
            </span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${seatPct >= 90 ? 'bg-red-400' : seatPct >= 70 ? 'bg-amber-400' : 'bg-primary'}`}
              style={{ width: `${seatPct}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {sub.seats - sub.usedSeats} seats available
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {sub.features.map((f) => (
            <div key={f} className="flex items-center gap-2">
              <CheckCircleIcon className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="text-xs text-muted-foreground">{f}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Billing cycle toggle */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-3">Billing Cycle</h3>
        <div className="flex gap-2">
          {(['monthly', 'annual'] as const).map((cycle) => (
            <button
              key={cycle}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors capitalize ${
                sub.billingCycle === cycle
                  ? 'bg-primary/10 border-primary/30 text-primary'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              {cycle}
              {cycle === 'annual' && (
                <span className="ml-1.5 text-[10px] font-bold text-primary">Save 20%</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Upgrade CTA (only for free/trial) */}
      {(sub.plan === 'free' || sub.status === 'trial') && (
        <div className="bg-gradient-to-br from-primary/10 to-success/5 border border-primary/20 rounded-2xl p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-foreground">Get Premium Features</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Get unlimited access to all tools, CPD tracking, and team management.
            </p>
          </div>
          <button className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-accent text-primary-foreground text-sm font-bold transition-colors">
            <SparklesIcon className="w-4 h-4" />
            Upgrade
          </button>
        </div>
      )}

      {/* Manage / Cancel */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-card border border-border text-sm font-medium text-muted-foreground hover:text-foreground hover:border-border transition-colors">
          <ArrowPathIcon className="w-4 h-4" />
          Manage Billing
        </button>
        {sub.status === 'active' && (
          <button
            onClick={() => setCancelling(!cancelling)}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/5 border border-red-500/20 text-sm font-medium text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <ExclamationTriangleIcon className="w-4 h-4" />
            Cancel Subscription
          </button>
        )}
      </div>

      {cancelling && (
        <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-4">
          <p className="text-sm text-red-300 font-medium mb-1">Are you sure you want to cancel?</p>
          <p className="text-xs text-muted-foreground mb-3">
            Your plan remains active until {sub.renewalDate}. After that, you&apos;ll be downgraded
            to the free tier.
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setCancelling(false)}
              className="px-4 py-2 rounded-xl bg-card border border-border text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Keep Plan
            </button>
            <button className="px-4 py-2 rounded-xl bg-red-500/20 border border-red-500/30 text-sm text-red-400 font-semibold hover:bg-red-500/30 transition-colors">
              Confirm Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Section: Preferences ─────────────────────────────────────────────────────

function PreferencesSection({
  prefs,
  onChange,
  onSave,
  saved,
}: {
  prefs: AppearancePrefs;
  onChange: (p: AppearancePrefs) => void;
  onSave: () => void;
  saved: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      {/* Theme */}
      <div>
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          Theme
        </p>
        <div className="flex gap-2">
          {(['light', 'dark', 'system'] as const).map((t) => (
            <button
              key={t}
              onClick={() => onChange({ ...prefs, theme: t })}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors capitalize ${
                prefs.theme === t
                  ? 'bg-violet-400/10 border-violet-400/30 text-violet-400'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Font size */}
      <div>
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          Font Size
        </p>
        <div className="flex gap-2">
          {(
            [
              ['sm', 'Small'],
              ['md', 'Medium'],
              ['lg', 'Large'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              onClick={() => onChange({ ...prefs, fontSize: val })}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                prefs.fontSize === val
                  ? 'bg-violet-400/10 border-violet-400/30 text-violet-400'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Language */}
      <Field label="Language">
        <SelectInput
          value={prefs.language}
          onChange={(v) => onChange({ ...prefs, language: v })}
          options={LANGUAGES.map((l) => ({ value: l.code, label: l.label }))}
        />
      </Field>

      {/* Country */}
      <Field label="Country / Region">
        <SelectInput
          value={prefs.country}
          onChange={(v) => onChange({ ...prefs, country: v })}
          options={COUNTRIES.map((c) => ({ value: c.code, label: `${c.flag} ${c.code}` }))}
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
  notifs: NotificationPrefs;
  onChange: (n: NotificationPrefs) => void;
  onSave: () => void;
  saved: boolean;
}) {
  const set = (key: keyof NotificationPrefs) => (v: boolean) => onChange({ ...notifs, [key]: v });

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-card border border-border rounded-2xl px-5 py-2">
        <Toggle
          checked={notifs.examReminders}
          onChange={set('examReminders')}
          label="Exam Reminders"
          description="Alerts for upcoming ICPAR exam dates and deadlines"
        />
        <Toggle
          checked={notifs.cpdDeadlines}
          onChange={set('cpdDeadlines')}
          label="CPD Deadlines"
          description="Alerts when you're at risk of missing CPD targets"
        />
        <Toggle
          checked={notifs.newTools}
          onChange={set('newTools')}
          label="New Tools"
          description="Notify when new calculators or tools are published"
        />
        <Toggle
          checked={notifs.weeklyDigest}
          onChange={set('weeklyDigest')}
          label="Weekly Digest"
          description="Summary of your activity and team updates every Monday"
        />
        <Toggle
          checked={notifs.membershipRenewal}
          onChange={set('membershipRenewal')}
          label="Membership Renewal"
          description="Reminders before your subscription renews"
        />
        <Toggle
          checked={notifs.taxUpdates}
          onChange={set('taxUpdates')}
          label="Tax Law Updates"
          description="Alerts when relevant tax regulations change"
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
  security: SecurityPrefs;
  onChange: (s: SecurityPrefs) => void;
  onSave: () => void;
  saved: boolean;
}) {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const set = (key: keyof SecurityPrefs) => (v: string | boolean) =>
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
    <div className="flex flex-col gap-5">
      {/* Change Password */}
      <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2">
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

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ProfileClient() {
  const [activeSection, setActiveSection] = useState('account');
  const [account, setAccount] = useState<AccountDetails>(DEFAULT_ACCOUNT);
  const [subscription] = useState<SubscriptionInfo>(DEFAULT_SUBSCRIPTION);
  const [notifs, setNotifs] = useState<NotificationPrefs>(DEFAULT_NOTIFICATIONS);
  const [appearance, setAppearance] = useState<AppearancePrefs>(DEFAULT_APPEARANCE);
  const [security, setSecurity] = useState<SecurityPrefs>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    twoFactorEnabled: false,
    sessionTimeout: '4hr',
  });
  const [savedSection, setSavedSection] = useState<string | null>(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.account) setAccount((prev) => ({ ...prev, ...parsed.account }));
        if (parsed.notifs) setNotifs((prev) => ({ ...prev, ...parsed.notifs }));
        if (parsed.appearance) setAppearance((prev) => ({ ...prev, ...parsed.appearance }));
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSave = (section: string) => {
    try {
      const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...existing, account, notifs, appearance })
      );
    } catch {
      // ignore
    }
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
            <span className="text-muted-foreground">Profile</span>
          </div>
          <h1 className="font-display font-800 text-2xl lg:text-3xl text-foreground tracking-tight">
            Profile Management
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage your account details, subscription, and preferences
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar nav */}
          <aside className="lg:w-56 shrink-0">
            <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
              {SECTIONS.map((section) => {
                const SectionIcon = section.icon;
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
                    <SectionIcon
                      className={`w-4 h-4 shrink-0 ${active ? section.color : 'text-muted-foreground'}`}
                    />
                    <span>{section.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Profile summary card */}
            <div className="hidden lg:block mt-6 p-4 bg-card border border-border rounded-2xl">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-violet-600 flex items-center justify-center text-foreground text-sm font-bold select-none">
                  {account.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {account.fullName}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">{account.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold capitalize ${PLAN_BG[subscription.plan]} ${PLAN_COLORS[subscription.plan]}`}
                >
                  <StarIcon className="w-2.5 h-2.5" />
                  {subscription.plan}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold capitalize ${STATUS_BG[subscription.status]} ${STATUS_COLORS[subscription.status]}`}
                >
                  {subscription.status}
                </span>
              </div>
            </div>
          </aside>

          {/* Content panel */}
          <main className="flex-1 min-w-0">
            <div className="bg-card border border-border rounded-2xl p-5 lg:p-6">
              {/* Section header */}
              <div className="flex items-center gap-3 mb-6 pb-5 border-b border-border">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${activeInfo.bg}`}
                >
                  <ActiveIcon className={`w-5 h-5 ${activeInfo.color}`} />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">{activeInfo.label}</h2>
                  <p className="text-xs text-muted-foreground">
                    {activeSection === 'account' && 'Your personal information and contact details'}
                    {activeSection === 'subscription' && 'Plan details, seat usage, and billing'}
                    {activeSection === 'preferences' && 'Theme, language, and regional settings'}
                    {activeSection === 'notifications' && 'Control how and when you receive alerts'}
                    {activeSection === 'security' && 'Manage your password and account security'}
                  </p>
                </div>
              </div>

              {activeSection === 'account' && (
                <AccountSection
                  account={account}
                  onChange={setAccount}
                  onSave={() => handleSave('account')}
                  saved={savedSection === 'account'}
                />
              )}
              {activeSection === 'subscription' && <SubscriptionSection sub={subscription} />}
              {activeSection === 'preferences' && (
                <PreferencesSection
                  prefs={appearance}
                  onChange={setAppearance}
                  onSave={() => handleSave('preferences')}
                  saved={savedSection === 'preferences'}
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
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
