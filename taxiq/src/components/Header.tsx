'use client';
import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import AppLogo from '@/components/ui/AppLogo';
import {
  SunIcon,
  MoonIcon,
  ChevronDownIcon,
  SparklesIcon,
  BuildingOffice2Icon,
  ChartPieIcon,
  UserCircleIcon,
  BanknotesIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Tools', href: '/tool-catalog' },
  { label: 'CPA Pathway', href: '/learning-exam-prep-hub' },
  { label: 'Calculators', href: '/tool-interface-screen' },
];

const ACCOUNT_LINKS = [
  { label: 'Firm Portal', href: '/firm-management', icon: BuildingOffice2Icon },
  { label: 'Subscription', href: '/firm-subscription', icon: BanknotesIcon },
  { label: 'Insights', href: '/admin-insights', icon: ChartPieIcon },
  { label: 'Profile', href: '/profile', icon: UserCircleIcon },
  { label: 'Account', href: '/account', icon: UserCircleIcon },
  { label: 'Super Admin', href: '/super-admin', icon: ShieldCheckIcon },
];

const COUNTRIES = [
  { code: 'Rwanda', flag: '🇷🇼' },
  { code: 'Kenya', flag: '🇰🇪' },
  { code: 'Uganda', flag: '🇺🇬' },
  { code: 'Tanzania', flag: '🇹🇿' },
];

interface HeaderProps {
  darkMode: boolean;
  toggleDark: () => void;
  country: string;
  onCountryChange: (c: string) => void;
}

export default function Header({ darkMode, toggleDark, country, onCountryChange }: HeaderProps) {
  const [countryOpen, setCountryOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  const currentFlag = COUNTRIES.find((c) => c.code === country)?.flag ?? '🇷🇼';

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-card border-b border-border shadow-sm">
      <div className="max-w-screen-2xl mx-auto px-4 lg:px-8 xl:px-10 2xl:px-16 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <AppLogo size={32} />
          <span className="font-display font-800 text-lg tracking-tight">
            <span className="text-primary">TaxIQ</span>
            <span className="text-foreground"> Africa</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-0.5">
          {NAV_LINKS.map((link) => (
            <Link
              key={`nav-${link.label}`}
              href={link.href}
              className="px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors duration-150"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-1.5">
          {/* Country switcher — desktop only */}
          <div className="relative hidden md:block">
            <button
              onClick={() => setCountryOpen(!countryOpen)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-sm font-medium hover:bg-foreground/5 transition-colors duration-150"
              aria-label={`Switch country, currently ${country}`}
            >
              <span>{currentFlag}</span>
              <span className="hidden lg:block text-muted-foreground text-xs">{country}</span>
              <ChevronDownIcon className="w-3 h-3 text-muted-foreground" />
            </button>
            {countryOpen && (
              <div className="absolute right-0 top-full mt-1 bg-card border border-border rounded-xl shadow-xl overflow-hidden z-50 min-w-[140px]">
                {COUNTRIES.map((c) => (
                  <button
                    key={`country-${c.code}`}
                    onClick={() => {
                      onCountryChange(c.code);
                      setCountryOpen(false);
                    }}
                    className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-foreground/5 transition-colors ${country === c.code ? 'text-primary font-semibold' : 'text-foreground'}`}
                  >
                    <span>{c.flag}</span>
                    <span>{c.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dark mode toggle */}
          <button
            onClick={toggleDark}
            className="p-2 rounded-lg hover:bg-foreground/5 transition-colors duration-150"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? (
              <SunIcon className="w-5 h-5 text-primary" />
            ) : (
              <MoonIcon className="w-5 h-5 text-muted-foreground" />
            )}
          </button>

          {/* Account dropdown */}
          <div className="relative hidden sm:block" ref={accountRef}>
            <button
              onClick={() => setAccountOpen(!accountOpen)}
              className="flex items-center gap-1.5 rounded-lg border border-border hover:bg-foreground/5 transition-colors duration-150 text-foreground px-3 py-2"
              aria-label="Account menu"
            >
              <UserCircleIcon className="w-5 h-5 text-muted-foreground" />
              <ChevronDownIcon
                className={`w-3 h-3 text-muted-foreground transition-transform duration-150 ${accountOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {accountOpen && (
              <div className="absolute right-0 top-full mt-1 bg-card border border-border rounded-xl shadow-xl overflow-hidden z-50 min-w-[180px]">
                {ACCOUNT_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground hover:bg-foreground/5 transition-colors"
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Auth + Upgrade — desktop only */}
          <Link
            href="/sign-up-login-screen"
            className="hidden sm:block text-sm px-3 py-1.5 rounded-lg border border-border text-foreground hover:text-primary hover:bg-foreground/5 transition-colors font-medium"
          >
            Sign In
          </Link>
          <Link
            href="/upgrade"
            className="hidden sm:flex items-center gap-1.5 bg-primary hover:bg-accent text-primary-foreground text-sm px-3.5 py-1.5 rounded-lg font-bold transition-colors"
          >
            <SparklesIcon className="w-3.5 h-3.5" />
            Upgrade
          </Link>
        </div>
      </div>
    </header>
  );
}
