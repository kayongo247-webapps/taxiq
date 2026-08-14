'use client';
import React, { useState } from 'react';
import {
  CheckIcon,
  XMarkIcon,
  SparklesIcon,
  BuildingOffice2Icon,
  AcademicCapIcon,
  BriefcaseIcon,
  ShieldCheckIcon,
  ArrowRightIcon,
  StarIcon,
  DevicePhoneMobileIcon,
  CreditCardIcon,
  LockClosedIcon,
  ArrowUturnLeftIcon,
  BoltIcon,
  GlobeAltIcon,
} from '@heroicons/react/24/outline';
import { CheckCircleIcon } from '@heroicons/react/24/solid';

// ─── Types ───────────────────────────────────────────────────────────────────
type Tier = 'student' | 'practitioner' | 'firm';
type Billing = 'monthly' | 'annual';
type PayMethod = 'mtn' | 'airtel' | 'card';

interface PricingTier {
  id: Tier;
  name: string;
  tagline: string;
  icon: React.ReactNode;
  badge?: string;
  monthlyUSD: number;
  annualUSD: number;
  color: string;
  borderColor: string;
  bgGradient: string;
  ctaLabel: string;
  highlight: boolean;
}

interface FeatureRow {
  category: string;
  features: {
    label: string;
    student: boolean | string;
    practitioner: boolean | string;
    firm: boolean | string;
  }[];
}

// ─── Data ─────────────────────────────────────────────────────────────────────
const TIERS: PricingTier[] = [
  {
    id: 'student',
    name: 'Student',
    tagline: 'Pass your CPA exams faster',
    icon: <AcademicCapIcon className="w-6 h-6" />,
    monthlyUSD: 4,
    annualUSD: 36,
    color: 'text-primary',
    borderColor: 'border-primary/40',
    bgGradient: 'from-primary/8 to-primary/3',
    ctaLabel: 'Start Learning',
    highlight: false,
  },
  {
    id: 'practitioner',
    name: 'Practitioner',
    tagline: 'Stay compliant, earn CPD hours',
    icon: <BriefcaseIcon className="w-6 h-6" />,
    badge: 'Most Popular',
    monthlyUSD: 9,
    annualUSD: 84,
    color: 'text-secondary',
    borderColor: 'border-secondary/60',
    bgGradient: 'from-secondary/10 to-secondary/4',
    ctaLabel: 'Go Practitioner',
    highlight: true,
  },
  {
    id: 'firm',
    name: 'Firm',
    tagline: 'Manage your whole team',
    icon: <BuildingOffice2Icon className="w-6 h-6" />,
    monthlyUSD: 29,
    annualUSD: 264,
    color: 'text-[var(--firm)]',
    borderColor: 'border-[var(--firm)]/40',
    bgGradient: 'from-[var(--firm)]/8 to-[var(--firm)]/3',
    ctaLabel: 'Upgrade to Firm',
    highlight: false,
  },
];

const FEATURE_MATRIX: FeatureRow[] = [
  {
    category: 'CPA Exam Prep',
    features: [
      {
        label: 'Practice question bank',
        student: '500 Qs',
        practitioner: '2,000 Qs',
        firm: 'Unlimited',
      },
      {
        label: 'Mock exams (timed)',
        student: '2/month',
        practitioner: '10/month',
        firm: 'Unlimited',
      },
      { label: 'Detailed answer explanations', student: true, practitioner: true, firm: true },
      { label: 'Performance analytics', student: false, practitioner: true, firm: true },
      { label: 'AI-powered weak-area coaching', student: false, practitioner: true, firm: true },
    ],
  },
  {
    category: 'Tax Tools & Calculators',
    features: [
      { label: 'PAYE, VAT, CIT calculators', student: true, practitioner: true, firm: true },
      { label: 'Country comparison tool', student: false, practitioner: true, firm: true },
      { label: 'Penalty & interest calculator', student: false, practitioner: true, firm: true },
      {
        label: 'Payroll register (multi-employee)',
        student: false,
        practitioner: false,
        firm: true,
      },
      { label: 'Bulk calculation & CSV export', student: false, practitioner: false, firm: true },
    ],
  },
  {
    category: 'Study Materials',
    features: [
      {
        label: 'Downloadable revision guides',
        student: '3 papers',
        practitioner: 'All 18 papers',
        firm: 'All 18 papers',
      },
      { label: 'Formula sheets', student: true, practitioner: true, firm: true },
      { label: 'Practice question PDFs', student: false, practitioner: true, firm: true },
      { label: 'Offline access', student: false, practitioner: true, firm: true },
    ],
  },
  {
    category: 'CPD & Compliance',
    features: [
      { label: 'CPD hour tracker', student: false, practitioner: true, firm: true },
      { label: 'CPD certificates (PDF)', student: false, practitioner: true, firm: true },
      { label: 'Compliance deadline alerts', student: false, practitioner: true, firm: true },
      { label: 'Team CPD dashboard', student: false, practitioner: false, firm: true },
    ],
  },
  {
    category: 'Team & Admin',
    features: [
      { label: 'Team seats included', student: '1', practitioner: '1', firm: 'Up to 20' },
      { label: 'Admin console', student: false, practitioner: false, firm: true },
      { label: 'Usage reports & audit log', student: false, practitioner: false, firm: true },
      { label: 'Priority support (SLA 4h)', student: false, practitioner: false, firm: true },
    ],
  },
];

const PAYMENT_METHODS = [
  {
    id: 'mtn' as PayMethod,
    label: 'MTN Mobile Money',
    shortLabel: 'MTN MoMo',
    icon: <DevicePhoneMobileIcon className="w-5 h-5" aria-hidden="true" />,
    color: 'border-yellow-400/60 bg-yellow-400/8',
    activeColor: 'border-yellow-400 bg-yellow-400/15',
    description: 'Pay via MTN MoMo — Rwanda, Uganda, Ghana',
    fields: [
      { id: 'momo-number', label: 'MTN MoMo Number', placeholder: '+250 7XX XXX XXX', type: 'tel' },
    ],
  },
  {
    id: 'airtel' as PayMethod,
    label: 'Airtel Money',
    shortLabel: 'Airtel Money',
    icon: <DevicePhoneMobileIcon className="w-5 h-5" aria-hidden="true" />,
    color: 'border-red-400/60 bg-red-400/8',
    activeColor: 'border-red-500 bg-red-500/15',
    description: 'Pay via Airtel Money — Kenya, Uganda, Tanzania',
    fields: [
      {
        id: 'airtel-number',
        label: 'Airtel Money Number',
        placeholder: '+256 7XX XXX XXX',
        type: 'tel',
      },
    ],
  },
  {
    id: 'card' as PayMethod,
    label: 'Debit / Credit Card',
    shortLabel: 'Card',
    icon: <CreditCardIcon className="w-5 h-5" aria-hidden="true" />,
    color: 'border-primary/40 bg-primary/5',
    activeColor: 'border-primary bg-primary/12',
    description: 'Visa, Mastercard, Verve — all regions',
    fields: [
      { id: 'card-number', label: 'Card Number', placeholder: '1234 5678 9012 3456', type: 'text' },
      { id: 'card-expiry', label: 'Expiry', placeholder: 'MM / YY', type: 'text' },
      { id: 'card-cvv', label: 'CVV', placeholder: '•••', type: 'password' },
    ],
  },
];

// ─── Sub-components ───────────────────────────────────────────────────────────
function FeatureCell({ value }: { value: boolean | string }) {
  if (typeof value === 'string') {
    return <span className="text-xs font-semibold text-foreground tabular-nums">{value}</span>;
  }
  return value ? (
    <CheckCircleIcon className="w-5 h-5 text-primary mx-auto" />
  ) : (
    <XMarkIcon className="w-4 h-4 text-muted-foreground/40 mx-auto" />
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function UpgradeClient() {
  const [billing, setBilling] = useState<Billing>('annual');
  const [selectedTier, setSelectedTier] = useState<Tier>('practitioner');
  const [payMethod, setPayMethod] = useState<PayMethod>('mtn');
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const tier = TIERS.find((t) => t.id === selectedTier)!;
  const price = billing === 'annual' ? tier.annualUSD : tier.monthlyUSD * 12;
  const displayPrice = billing === 'annual' ? Math.round(tier.annualUSD / 12) : tier.monthlyUSD;
  const savings = Math.round(
    ((tier.monthlyUSD * 12 - tier.annualUSD) / (tier.monthlyUSD * 12)) * 100
  );
  const paymentMethod = PAYMENT_METHODS.find((p) => p.id === payMethod)!;

  const handleInput = (id: string, val: string) =>
    setFormValues((prev) => ({ ...prev, [id]: val }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) return;
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="text-center max-w-md fade-in">
          <div className="w-20 h-20 rounded-full bg-primary/15 flex items-center justify-center mx-auto mb-6">
            <CheckCircleIcon className="w-10 h-10 text-primary" />
          </div>
          <h2 className="font-display font-800 text-2xl mb-3">Payment Initiated!</h2>
          <p className="text-muted-foreground mb-2">
            Your <span className="font-semibold text-foreground">{tier.name}</span> upgrade is being
            processed via{' '}
            <span className="font-semibold text-foreground">{paymentMethod.label}</span>.
          </p>
          <p className="text-sm text-muted-foreground mb-8">
            You&apos;ll receive a confirmation shortly. Premium features activate within minutes of
            payment confirmation.
          </p>
          <button onClick={() => setSubmitted(false)} className="btn-secondary text-sm">
            Back to Plans
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-screen-xl mx-auto px-4 lg:px-8 py-12 space-y-16">
      {/* ── Hero ── */}
      <div className="text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/15 border border-secondary/30 text-secondary text-xs font-semibold mb-5">
          <SparklesIcon className="w-3.5 h-3.5" />
          Upgrade to Premium
        </div>
        <h1 className="font-display font-800 text-3xl sm:text-4xl lg:text-5xl leading-tight mb-4">
          The right plan for every
          <br />
          <span className="text-gradient-teal">East African tax professional</span>
        </h1>
        <p className="text-muted-foreground text-lg">
          From CPA students to multi-country firms — get the tools, materials, and analytics that
          match your career stage.
        </p>
      </div>

      {/* ── Billing Toggle ── */}
      <div className="flex justify-center">
        <div className="inline-flex items-center bg-muted rounded-xl p-1 gap-1">
          <button
            onClick={() => setBilling('monthly')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${billing === 'monthly' ? 'bg-card shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Monthly
          </button>
          <button
            onClick={() => setBilling('annual')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2 ${billing === 'annual' ? 'bg-card shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Annual
            <span className="text-xs font-bold text-success bg-success/15 px-1.5 py-0.5 rounded-full">
              Save 25%
            </span>
          </button>
        </div>
      </div>

      {/* ── Pricing Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
        {TIERS.map((t) => {
          const isSelected = selectedTier === t.id;
          const dPrice = billing === 'annual' ? Math.round(t.annualUSD / 12) : t.monthlyUSD;
          const tSavings = Math.round(
            ((t.monthlyUSD * 12 - t.annualUSD) / (t.monthlyUSD * 12)) * 100
          );
          return (
            <div
              key={t.id}
              onClick={() => setSelectedTier(t.id)}
              className={`relative rounded-2xl border-2 p-6 cursor-pointer transition-all duration-200 bg-gradient-to-b ${t.bgGradient} ${isSelected ? `${t.borderColor} shadow-lg scale-[1.02]` : 'border-border hover:border-border/80 hover:shadow-md'} ${t.highlight && !isSelected ? 'md:-mt-3 md:mb-3' : ''}`}
            >
              {t.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-xs font-bold shadow">
                    <StarIcon className="w-3 h-3" />
                    {t.badge}
                  </span>
                </div>
              )}

              {isSelected && (
                <div className="absolute top-4 right-4">
                  <CheckCircleIcon className={`w-5 h-5 ${t.color}`} />
                </div>
              )}

              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${isSelected ? 'bg-card shadow' : 'bg-card/60'} ${t.color}`}
              >
                {t.icon}
              </div>

              <h2 className="font-display font-700 text-xl mb-1">{t.name}</h2>
              <p className="text-sm text-muted-foreground mb-5">{t.tagline}</p>

              <div className="mb-5">
                <div className="flex items-end gap-1">
                  <span className="text-xs text-muted-foreground font-medium">USD</span>
                  <span className="font-display font-800 text-4xl">{dPrice}</span>
                  <span className="text-muted-foreground text-sm mb-1">/mo</span>
                </div>
                {billing === 'annual' && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Billed <span className="font-semibold text-foreground">${t.annualUSD}/yr</span>
                    <span className="ml-2 text-success font-semibold">({tSavings}% off)</span>
                  </p>
                )}
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTier(t.id);
                }}
                className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
              >
                {t.ctaLabel}
              </button>
            </div>
          );
        })}
      </div>

      {/* ── Feature Comparison Matrix ── */}
      <div>
        <div className="text-center mb-8">
          <h2 className="font-display font-700 text-2xl mb-2">What&apos;s included</h2>
          <p className="text-muted-foreground text-sm">Full feature breakdown across all plans</p>
        </div>

        <div className="rounded-2xl border border-border overflow-hidden bg-card">
          {/* Header row */}
          <div className="grid grid-cols-[1fr_repeat(3,_minmax(0,_120px))] bg-muted/60 border-b border-border">
            <div className="px-5 py-4 text-sm font-semibold text-muted-foreground">Feature</div>
            {TIERS.map((t) => (
              <div
                key={t.id}
                className={`px-3 py-4 text-center ${selectedTier === t.id ? t.color : 'text-muted-foreground'}`}
              >
                <div className="text-sm font-bold">{t.name}</div>
                {selectedTier === t.id && (
                  <div className="text-[10px] font-medium opacity-70 mt-0.5">Selected</div>
                )}
              </div>
            ))}
          </div>

          {/* Feature rows */}
          {FEATURE_MATRIX.map((section, si) => (
            <React.Fragment key={`section-${si}`}>
              {/* Category header */}
              <div className="grid grid-cols-[1fr_repeat(3,_minmax(0,_120px))] bg-muted/30 border-b border-border">
                <div className="px-5 py-2.5 col-span-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {section.category}
                  </span>
                </div>
              </div>
              {section.features.map((feat, fi) => (
                <div
                  key={`feat-${si}-${fi}`}
                  className={`grid grid-cols-[1fr_repeat(3,_minmax(0,_120px))] border-b border-border/50 transition-colors hover:bg-muted/20 ${fi === section.features.length - 1 ? '' : ''}`}
                >
                  <div className="px-5 py-3.5 text-sm text-foreground/90">{feat.label}</div>
                  <div className="px-3 py-3.5 flex items-center justify-center">
                    <FeatureCell value={feat.student} />
                  </div>
                  <div
                    className={`px-3 py-3.5 flex items-center justify-center ${selectedTier === 'practitioner' ? 'bg-secondary/5' : ''}`}
                  >
                    <FeatureCell value={feat.practitioner} />
                  </div>
                  <div className="px-3 py-3.5 flex items-center justify-center">
                    <FeatureCell value={feat.firm} />
                  </div>
                </div>
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* ── Checkout Section ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-12">
        {/* Left: Payment form */}
        <div className="lg:col-span-3 space-y-6">
          <div>
            <h2 className="font-display font-700 text-2xl mb-1">Complete your upgrade</h2>
            <p className="text-muted-foreground text-sm">
              Choose how you&apos;d like to pay — all methods are secure and instant.
            </p>
          </div>

          {/* Payment method tabs */}
          <div className="grid grid-cols-3 gap-3">
            {PAYMENT_METHODS.map((pm) => (
              <button
                key={pm.id}
                onClick={() => setPayMethod(pm.id)}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-150 ${payMethod === pm.id ? pm.activeColor : `${pm.color} hover:opacity-80`}`}
              >
                {pm.icon}
                <span className="text-xs font-semibold text-center leading-tight">
                  {pm.shortLabel}
                </span>
              </button>
            ))}
          </div>

          {/* Payment method description */}
          <p className="text-sm text-muted-foreground">{paymentMethod.description}</p>

          {/* Payment form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name field always shown */}
            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="full-name">
                Full Name
              </label>
              <input
                id="full-name"
                type="text"
                placeholder="As it appears on your account"
                className="input-field"
                value={formValues['full-name'] ?? ''}
                onChange={(e) => handleInput('full-name', e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="email">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                className="input-field"
                value={formValues['email'] ?? ''}
                onChange={(e) => handleInput('email', e.target.value)}
                required
              />
            </div>

            {/* Dynamic fields per payment method */}
            {payMethod === 'card' ? (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1.5" htmlFor="card-number">
                    Card Number
                  </label>
                  <input
                    id="card-number"
                    type="text"
                    placeholder="1234 5678 9012 3456"
                    className="input-field font-mono"
                    maxLength={19}
                    value={formValues['card-number'] ?? ''}
                    onChange={(e) => handleInput('card-number', e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5" htmlFor="card-expiry">
                      Expiry
                    </label>
                    <input
                      id="card-expiry"
                      type="text"
                      placeholder="MM / YY"
                      className="input-field font-mono"
                      maxLength={7}
                      value={formValues['card-expiry'] ?? ''}
                      onChange={(e) => handleInput('card-expiry', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" htmlFor="card-cvv">
                      CVV
                    </label>
                    <input
                      id="card-cvv"
                      type="password"
                      placeholder="•••"
                      className="input-field font-mono"
                      maxLength={4}
                      value={formValues['card-cvv'] ?? ''}
                      onChange={(e) => handleInput('card-cvv', e.target.value)}
                      required
                    />
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="mobile-number">
                  {payMethod === 'mtn' ? 'MTN MoMo Number' : 'Airtel Money Number'}
                </label>
                <input
                  id="mobile-number"
                  type="tel"
                  placeholder={payMethod === 'mtn' ? '+250 7XX XXX XXX' : '+256 7XX XXX XXX'}
                  className="input-field font-mono"
                  value={formValues['mobile-number'] ?? ''}
                  onChange={(e) => handleInput('mobile-number', e.target.value)}
                  required
                />
                <p className="text-xs text-muted-foreground mt-1.5">
                  {payMethod === 'mtn'
                    ? "You'll receive a push notification on your phone to approve the payment."
                    : 'A USSD prompt will be sent to your Airtel number to confirm payment.'}
                </p>
              </div>
            )}

            {/* Terms */}
            <label className="flex items-start gap-3 cursor-pointer group">
              <div
                onClick={() => setAgreed(!agreed)}
                className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border-2 shrink-0 transition-colors ${agreed ? 'bg-primary border-primary' : 'border-border group-hover:border-primary/50'}`}
              >
                {agreed && <CheckIcon className="w-3 h-3 text-foreground" />}
              </div>
              <span className="text-sm text-muted-foreground leading-relaxed">
                I agree to the{' '}
                <span className="text-primary underline cursor-pointer">Terms of Service</span> and{' '}
                <span className="text-primary underline cursor-pointer">Privacy Policy</span>.
                Subscriptions auto-renew; cancel anytime.
              </span>
            </label>

            <button
              type="submit"
              disabled={!agreed}
              className="btn-primary w-full py-3.5 text-base rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>
                Pay ${billing === 'annual' ? tier.annualUSD : tier.monthlyUSD}{' '}
                {billing === 'annual' ? '/year' : '/month'}
              </span>
              <ArrowRightIcon className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <ShieldCheckIcon className="w-4 h-4 text-success" />
              <span>256-bit SSL encrypted · Cancel anytime · No hidden fees</span>
            </div>
          </form>
        </div>

        {/* Right: Order summary */}
        <div className="lg:col-span-2">
          <div className="sticky top-24 space-y-5">
            <div
              className={`rounded-2xl border-2 p-6 bg-gradient-to-b ${tier.bgGradient} ${tier.borderColor}`}
            >
              <div className="flex items-center gap-3 mb-5">
                <div
                  className={`w-10 h-10 rounded-xl bg-card/80 flex items-center justify-center ${tier.color}`}
                >
                  {tier.icon}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Selected Plan</p>
                  <p className="font-display font-700 text-lg">{tier.name}</p>
                </div>
              </div>

              <div className="space-y-2.5 mb-5">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    {billing === 'annual' ? 'Annual' : 'Monthly'} subscription
                  </span>
                  <span className="font-semibold">
                    ${billing === 'annual' ? tier.annualUSD : tier.monthlyUSD}
                  </span>
                </div>
                {billing === 'annual' && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Annual discount ({savings}%)</span>
                    <span className="font-semibold text-success">
                      -${tier.monthlyUSD * 12 - tier.annualUSD}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">VAT / Tax</span>
                  <span className="font-semibold text-muted-foreground">Included</span>
                </div>
                <div className="border-t border-border pt-2.5 flex justify-between">
                  <span className="font-semibold">Total due today</span>
                  <span className="font-display font-700 text-lg">
                    ${billing === 'annual' ? tier.annualUSD : tier.monthlyUSD}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  What you get
                </p>
                {[
                  selectedTier === 'student' && 'Access to 500 practice questions',
                  selectedTier === 'student' && '2 timed mock exams per month',
                  selectedTier === 'student' && 'Revision guides for 3 CPA papers',
                  selectedTier === 'practitioner' && '2,000 practice questions + AI coaching',
                  selectedTier === 'practitioner' && 'Full CPD tracker with certificates',
                  selectedTier === 'practitioner' && 'Country comparison & penalty tools',
                  selectedTier === 'practitioner' && 'All 18 CPA paper study materials',
                  selectedTier === 'firm' && 'Up to 20 team seats',
                  selectedTier === 'firm' && 'Admin console & usage reports',
                  selectedTier === 'firm' && 'Payroll register + bulk CSV export',
                  selectedTier === 'firm' && 'Priority 4-hour SLA support',
                ]
                  .filter(Boolean)
                  .map((item, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <CheckCircleIcon className="w-4 h-4 text-primary shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Trust badges */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { Icon: LockClosedIcon, label: 'Secure Payment', sub: 'SSL encrypted' },
                { Icon: ArrowUturnLeftIcon, label: '7-day Refund', sub: 'No questions asked' },
                { Icon: BoltIcon, label: 'Instant Access', sub: 'Activate in minutes' },
                { Icon: GlobeAltIcon, label: '4 Countries', sub: 'RW · KE · UG · TZ' },
              ].map((b, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-muted/50 border border-border"
                >
                  <b.Icon className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold">{b.label}</p>
                    <p className="text-[11px] text-muted-foreground">{b.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── FAQ strip ── */}
      <div className="border-t border-border pt-12">
        <h3 className="font-display font-700 text-xl mb-6 text-center">Common questions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-4xl mx-auto">
          {[
            {
              q: 'Can I switch plans later?',
              a: 'Yes — upgrade or downgrade at any time. Prorated credits apply automatically.',
            },
            {
              q: 'Which countries are supported?',
              a: 'Rwanda (ICPAR), Kenya (KASNEB), Uganda (ICPAU), and Tanzania (NBAA) — with country-specific tax rates.',
            },
            {
              q: 'How does mobile money payment work?',
              a: 'Enter your number, then approve the push notification or USSD prompt on your phone. Instant confirmation.',
            },
            {
              q: 'Is there a free trial?',
              a: 'The Free tier gives you permanent access to core tools. Premium adds advanced features immediately on payment.',
            },
            {
              q: 'What if I need more than 20 seats?',
              a: 'Contact us for enterprise pricing — we support large firms and training institutions.',
            },
            {
              q: 'Are CPD certificates recognised?',
              a: 'Certificates are generated per ICPAR/KASNEB/ICPAU/NBAA CPD guidelines and include verifiable hours.',
            },
          ].map((faq, i) => (
            <div key={i} className="p-4 rounded-xl bg-card border border-border">
              <p className="text-sm font-semibold mb-1.5">{faq.q}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
