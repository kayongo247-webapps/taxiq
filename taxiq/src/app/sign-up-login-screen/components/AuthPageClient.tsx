'use client';
import React, { useState } from 'react';

import { useForm } from 'react-hook-form';
import AppLogo from '@/components/ui/AppLogo';
import { EyeIcon, EyeSlashIcon, CheckIcon } from '@heroicons/react/24/outline';

type LoginForm = { email: string; password: string; remember: boolean };
type SignupForm = {
  name: string;
  email: string;
  password: string;
  persona: string;
  terms: boolean;
};

/**
 * The hardcoded MOCK_CREDENTIALS array that used to live here — three accounts
 * with plaintext passwords, shipped in the client bundle and rendered on screen
 * with copy-to-clipboard buttons — has been deleted. Demo accounts now live in
 * the database with randomly generated passwords; see db/scripts/seed-demo-users.mjs.
 *
 * Authentication happens server-side. Nothing on this screen decides anything:
 * it collects a password, posts it, and follows the redirect. The session
 * arrives as an httpOnly cookie this code cannot read.
 */

/** Persona is a self-declared audience. It grants no entitlement — every new account starts on the free tier. */
const PERSONAS = [
  { id: 'Student', label: 'Student', desc: 'CPA/CAT exam prep & pathway' },
  { id: 'Practitioner', label: 'Practitioner', desc: 'Tax, CPD & compliance' },
  { id: 'Firm', label: 'Firm', desc: 'Audit, AML & firm tools' },
];

/** Only same-origin relative paths, so ?next= cannot become an open redirect. */
function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/user-dashboard';
  return raw;
}

export default function AuthPageClient() {
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [signupError, setSignupError] = useState('');
  const [resetNotice, setResetNotice] = useState('');

  const loginForm = useForm<LoginForm>({
    defaultValues: { email: '', password: '', remember: false },
  });
  // Persona values are capitalised to match the API contract and the
  // user_profiles.persona ENUM. A lowercase default would fail isPersona().
  const signupForm = useForm<SignupForm>({
    defaultValues: { name: '', email: '', password: '', persona: 'Student', terms: false },
  });

  const handleLogin = async (data: LoginForm) => {
    setLoading(true);
    setLoginError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: data.email, password: data.password }),
      });
      const payload = await res.json().catch(() => ({}));

      if (!res.ok) {
        // The server returns one generic message for every failure mode so the
        // screen cannot be used to discover which addresses are registered.
        setLoginError(payload?.error ?? 'Email or password is incorrect.');
        return;
      }

      setSuccess(true);
      // Full navigation, not a client route change: the session cookie was just
      // set and every guarded page must be re-rendered on the server with it.
      const next = safeNextPath(new URLSearchParams(window.location.search).get('next'));
      setTimeout(() => {
        window.location.href = next;
      }, 800);
    } catch {
      setLoginError('Could not reach the server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (data: SignupForm) => {
    setLoading(true);
    setSignupError('');
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          email: data.email,
          password: data.password,
          fullName: data.name,
          persona: data.persona,
        }),
      });
      const payload = await res.json().catch(() => ({}));

      if (!res.ok) {
        setSignupError(payload?.error ?? 'Could not create the account.');
        return;
      }

      if (payload?.signedIn === false) {
        // Address already registered. The server does not say so outright, so
        // neither do we — send them to sign in instead.
        setTab('login');
        setLoginError(payload?.message ?? 'Try signing in with that address.');
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        window.location.href = '/user-dashboard';
      }, 800);
    } catch {
      setSignupError('Could not reach the server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const email = loginForm.getValues('email');
    setLoginError('');
    if (!email) {
      setLoginError('Enter your email address first, then choose “Forgot password”.');
      return;
    }
    setLoading(true);
    try {
      await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email }),
      });
    } catch {
      /* the message below is deliberately identical either way */
    } finally {
      setLoading(false);
      setResetNotice('If that address has an account, a reset link is on its way.');
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left brand panel */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #111111 0%, #161a0e 100%)',
          borderRight: '1px solid #222222',
        }}
      >
        {/* Background decoration */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-20 left-20 w-64 h-64 rounded-full bg-primary" />
          <div className="absolute bottom-20 right-10 w-96 h-96 rounded-full bg-primary" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-12">
            <AppLogo size={44} />
            <span className="font-display font-bold text-2xl text-foreground">
              TaxIQ <span className="text-primary">Africa</span>
            </span>
          </div>

          <h2 className="font-display font-extrabold text-4xl xl:text-5xl text-foreground leading-tight mb-6">
            Every tool for your accounting career.
          </h2>
          <p className="text-muted-foreground text-lg leading-relaxed max-w-md">
            Tax calculators, CPA/CAT exam prep, CPD tracking, and firm compliance — all in one place
            for East Africa.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-4">
          {[
            { value: '56', label: 'Professional Tools' },
            { value: '18', label: 'CPA Papers' },
            { value: '4', label: 'Countries' },
            { value: 'RWF', label: 'Priced Upfront' },
          ].map((stat, i) => (
            <div key={`auth-stat-${i}`} className="glass-card rounded-xl p-4">
              <p className="font-display font-bold text-3xl text-foreground tabular-nums">
                {stat.value}
              </p>
              <p className="text-foreground/70 text-sm">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col justify-center px-6 py-12 lg:px-16 xl:px-24">
        <div className="max-w-md w-full mx-auto">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <AppLogo size={36} />
            <span className="font-display font-bold text-xl">
              <span className="text-primary">TaxIQ</span>
              <span className="text-secondary"> Africa</span>
            </span>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 bg-muted p-1 rounded-xl mb-8">
            {(['login', 'signup'] as const).map((t) => (
              <button
                key={`auth-tab-${t}`}
                onClick={() => {
                  setTab(t);
                  setSuccess(false);
                  setLoginError('');
                }}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  tab === t
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {t === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          {success ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 rounded-full bg-success/15 flex items-center justify-center mx-auto mb-4">
                <CheckIcon className="w-8 h-8 text-success" />
              </div>
              <h3 className="font-display font-bold text-xl text-foreground mb-2">
                {tab === 'login' ? 'Welcome back!' : 'Account created!'}
              </h3>
              <p className="text-muted-foreground text-sm">Redirecting to your dashboard...</p>
            </div>
          ) : tab === 'login' ? (
            <form onSubmit={loginForm.handleSubmit(handleLogin)} className="flex flex-col gap-5">
              <div>
                <h1 className="font-display font-bold text-2xl text-foreground mb-1">
                  Welcome back
                </h1>
                <p className="text-muted-foreground text-sm">
                  Sign in to your TaxIQ Africa account
                </p>
              </div>

              {/* Social auth */}
              <div className="flex gap-3">
                <button
                  type="button"
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors"
                >
                  Google
                </button>
                <button
                  type="button"
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors"
                >
                  GitHub
                </button>
              </div>

              <div className="flex items-center gap-3">
                <hr className="flex-1 border-border" />
                <span className="text-xs text-muted-foreground">or continue with email</span>
                <hr className="flex-1 border-border" />
              </div>

              {loginError && (
                <div className="bg-danger/10 border border-danger/25 rounded-lg px-4 py-3 text-sm text-danger">
                  {loginError}
                </div>
              )}

              <div>
                <label
                  className="block text-sm font-semibold text-foreground mb-1.5"
                  htmlFor="login-email"
                >
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  placeholder="you@example.com"
                  className="input-field"
                  {...loginForm.register('email', { required: 'Email is required' })}
                />
                {loginForm.formState.errors.email && (
                  <p className="text-danger text-xs mt-1">
                    {loginForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-semibold text-foreground" htmlFor="login-password">
                    Password
                  </label>
                  <a href="#" className="text-xs text-primary hover:text-accent transition-colors">
                    Forgot password?
                  </a>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPass ? 'text' : 'password'}
                    placeholder="••••••••"
                    className="input-field pr-10"
                    {...loginForm.register('password', { required: 'Password is required' })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? (
                      <EyeSlashIcon className="w-5 h-5" />
                    ) : (
                      <EyeIcon className="w-5 h-5" />
                    )}
                  </button>
                </div>
                {loginForm.formState.errors.password && (
                  <p className="text-danger text-xs mt-1">
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="remember"
                  type="checkbox"
                  className="w-4 h-4 rounded border-border accent-primary"
                  {...loginForm.register('remember')}
                />
                <label htmlFor="remember" className="text-sm text-muted-foreground">
                  Remember me for 30 days
                </label>
              </div>

              <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Signing in...
                  </span>
                ) : (
                  'Sign In'
                )}
              </button>

              <p className="text-center text-sm text-muted-foreground">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => setTab('signup')}
                  className="text-primary font-semibold hover:text-accent transition-colors"
                >
                  Create account
                </button>
              </p>

              {/* Password reset */}
              <div className="flex flex-col gap-2 mt-1">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={loading}
                  className="text-xs text-muted-foreground hover:text-primary transition-colors self-start disabled:opacity-50"
                >
                  Forgot password?
                </button>
                {resetNotice && (
                  <p className="text-xs text-muted-foreground bg-muted/60 border border-border rounded-lg px-3 py-2">
                    {resetNotice}
                  </p>
                )}
              </div>
            </form>
          ) : (
            <form onSubmit={signupForm.handleSubmit(handleSignup)} className="flex flex-col gap-5">
              <div>
                <h1 className="font-display font-bold text-2xl text-foreground mb-1">
                  Create your account
                </h1>
                <p className="text-muted-foreground text-sm">
                  Tax calculators, exam prep, and CPD tracking for East Africa
                </p>
              </div>

              {/* Social auth */}
              <div className="flex gap-3">
                <button
                  type="button"
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors"
                >
                  Google
                </button>
                <button
                  type="button"
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors"
                >
                  GitHub
                </button>
              </div>

              <div className="flex items-center gap-3">
                <hr className="flex-1 border-border" />
                <span className="text-xs text-muted-foreground">or continue with email</span>
                <hr className="flex-1 border-border" />
              </div>

              <div>
                <label
                  className="block text-sm font-semibold text-foreground mb-1.5"
                  htmlFor="signup-name"
                >
                  Full name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  placeholder="Amara Uwimana"
                  className="input-field"
                  {...signupForm.register('name', { required: 'Full name is required' })}
                />
                {signupForm.formState.errors.name && (
                  <p className="text-danger text-xs mt-1">
                    {signupForm.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  className="block text-sm font-semibold text-foreground mb-1.5"
                  htmlFor="signup-email"
                >
                  Email address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  placeholder="you@example.com"
                  className="input-field"
                  {...signupForm.register('email', {
                    required: 'Email is required',
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: 'Enter a valid email',
                    },
                  })}
                />
                {signupForm.formState.errors.email && (
                  <p className="text-danger text-xs mt-1">
                    {signupForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  className="block text-sm font-semibold text-foreground mb-1.5"
                  htmlFor="signup-password"
                >
                  Password
                </label>
                <p className="text-xs text-muted-foreground mb-1.5">Minimum 12 characters</p>
                {/* The 12-character floor must match validatePassword() in
                    lib/auth/password.ts. The server is authoritative; this only
                    saves a round trip. */}
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPass ? 'text' : 'password'}
                    placeholder="Create a strong password"
                    className="input-field pr-10"
                    {...signupForm.register('password', {
                      required: 'Password is required',
                      minLength: { value: 12, message: 'Minimum 12 characters' },
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? (
                      <EyeSlashIcon className="w-5 h-5" />
                    ) : (
                      <EyeIcon className="w-5 h-5" />
                    )}
                  </button>
                </div>
                {signupForm.formState.errors.password && (
                  <p className="text-danger text-xs mt-1">
                    {signupForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              {/* Persona selection */}
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">
                  I am a...
                </label>
                <div className="flex flex-col gap-2">
                  {PERSONAS.map((p) => (
                    <label
                      key={`signup-persona-${p.id}`}
                      className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                        signupForm.watch('persona') === p.id
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/40'
                      }`}
                    >
                      <input
                        type="radio"
                        value={p.id}
                        className="accent-primary"
                        {...signupForm.register('persona')}
                      />
                      <div>
                        <p className="text-sm font-semibold text-foreground">{p.label}</p>
                        <p className="text-xs text-muted-foreground">{p.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-start gap-2">
                <input
                  id="terms"
                  type="checkbox"
                  className="mt-0.5 w-4 h-4 rounded border-border accent-primary"
                  {...signupForm.register('terms', { required: 'You must accept the terms' })}
                />
                <label htmlFor="terms" className="text-sm text-muted-foreground">
                  I agree to the{' '}
                  <a href="#" className="text-primary hover:text-accent transition-colors">
                    Terms of Service
                  </a>{' '}
                  and{' '}
                  <a href="#" className="text-primary hover:text-accent transition-colors">
                    Privacy Policy
                  </a>
                </label>
              </div>
              {signupForm.formState.errors.terms && (
                <p className="text-danger text-xs -mt-3">
                  {signupForm.formState.errors.terms.message}
                </p>
              )}

              {signupError && (
                <div className="bg-danger/10 border border-danger/25 rounded-lg px-4 py-3 text-sm text-danger">
                  {signupError}
                </div>
              )}

              <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Creating account...
                  </span>
                ) : (
                  'Create Account — Free'
                )}
              </button>

              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setTab('login')}
                  className="text-primary font-semibold hover:text-accent transition-colors"
                >
                  Sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
