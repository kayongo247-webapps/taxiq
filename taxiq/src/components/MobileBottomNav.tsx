'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  HomeIcon,
  WrenchScrewdriverIcon,
  AcademicCapIcon,
  CalculatorIcon,
  EllipsisHorizontalIcon,
  XMarkIcon,
  Cog6ToothIcon,
  ArrowDownTrayIcon,
  ChartBarIcon,
  BuildingOffice2Icon,
  SparklesIcon,
  GlobeAltIcon,
  CheckIcon,
  ChartPieIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';

const BOTTOM_TABS = [
  { label: 'Home', href: '/', icon: HomeIcon },
  { label: 'Tools', href: '/tool-catalog', icon: WrenchScrewdriverIcon },
  { label: 'CPA', href: '/learning-exam-prep-hub', icon: AcademicCapIcon },
  { label: 'Calc', href: '/tool-interface-screen', icon: CalculatorIcon },
];

const COUNTRIES = [
  { code: 'Rwanda', flag: '🇷🇼' },
  { code: 'Kenya', flag: '🇰🇪' },
  { code: 'Uganda', flag: '🇺🇬' },
  { code: 'Tanzania', flag: '🇹🇿' },
];

interface MobileBottomNavProps {
  country: string;
  onCountryChange: (c: string) => void;
}

export default function MobileBottomNav({ country, onCountryChange }: MobileBottomNavProps) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [countryExpanded, setCountryExpanded] = useState(false);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Bottom Nav Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border safe-area-pb">
        <div className="flex items-stretch h-16">
          {BOTTOM_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 ${
                  active ? 'text-primary' : 'text-muted-foreground hover:text-muted-foreground'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : 'stroke-2'}`} />
                <span className={`text-[10px] font-medium ${active ? 'text-primary' : ''}`}>
                  {tab.label}
                </span>
                {active && (
                  <span className="absolute bottom-0 w-8 h-0.5 bg-primary rounded-t-full" />
                )}
              </Link>
            );
          })}

          {/* More button */}
          <button
            onClick={() => setMoreOpen(true)}
            className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 ${
              moreOpen ? 'text-primary' : 'text-muted-foreground hover:text-muted-foreground'
            }`}
            aria-label="More options"
          >
            <EllipsisHorizontalIcon className="w-5 h-5 stroke-2" />
            <span className="text-[10px] font-medium">More</span>
          </button>
        </div>
      </nav>

      {/* More Modal Overlay */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
          onClick={() => {
            setMoreOpen(false);
            setCountryExpanded(false);
          }}
        >
          {/* Modal Sheet */}
          <div
            className="absolute bottom-0 left-0 right-0 bg-card border-t border-border rounded-t-2xl pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 bg-muted rounded-full" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-border">
              <span className="text-sm font-semibold text-foreground">More</span>
              <button
                onClick={() => {
                  setMoreOpen(false);
                  setCountryExpanded(false);
                }}
                className="p-1.5 rounded-lg hover:bg-foreground/5 transition-colors"
              >
                <XMarkIcon className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            {/* Menu Items */}
            <div className="px-4 py-3 flex flex-col gap-1">
              {/* Upgrade CTA */}
              <Link
                href="/upgrade"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-primary/10 border border-primary/20 hover:bg-accent/15 transition-colors"
              >
                <span className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                  <SparklesIcon className="w-4 h-4 text-primary" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-primary">Upgrade to Premium</p>
                  <p className="text-xs text-muted-foreground">Every tool, one upgrade</p>
                </div>
              </Link>

              {/* Secondary nav items */}
              <div className="grid grid-cols-2 gap-2 mt-1">
                <Link
                  href="/user-preferences"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-card hover:bg-foreground/5 transition-colors"
                >
                  <Cog6ToothIcon className="w-5 h-5 text-muted-foreground shrink-0" />
                  <span className="text-sm font-medium text-muted-foreground">Preferences</span>
                </Link>

                <Link
                  href="/learning-exam-prep-hub"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-card hover:bg-foreground/5 transition-colors"
                >
                  <ArrowDownTrayIcon className="w-5 h-5 text-muted-foreground shrink-0" />
                  <span className="text-sm font-medium text-muted-foreground">Downloads</span>
                </Link>

                <Link
                  href="/user-dashboard"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-card hover:bg-foreground/5 transition-colors"
                >
                  <ChartBarIcon className="w-5 h-5 text-muted-foreground shrink-0" />
                  <span className="text-sm font-medium text-muted-foreground">Progress</span>
                </Link>

                <Link
                  href="/firm-management"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-card hover:bg-violet-400/10 transition-colors"
                >
                  <BuildingOffice2Icon className="w-5 h-5 text-violet-400 shrink-0" />
                  <span className="text-sm font-medium text-violet-400">Firm</span>
                </Link>

                <Link
                  href="/admin-insights"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-card hover:bg-[#f472b6]/10 transition-colors"
                >
                  <ChartPieIcon className="w-5 h-5 text-foreground shrink-0" />
                  <span className="text-sm font-medium text-foreground">Insights</span>
                </Link>

                <Link
                  href="/account"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-card hover:bg-sky-400/10 transition-colors"
                >
                  <UserCircleIcon className="w-5 h-5 text-sky-400 shrink-0" />
                  <span className="text-sm font-medium text-sky-400">Account</span>
                </Link>
              </div>

              {/* Country switcher */}
              <div className="mt-1">
                <button
                  onClick={() => setCountryExpanded(!countryExpanded)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-card hover:bg-foreground/5 transition-colors"
                >
                  <span className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                    <GlobeAltIcon className="w-4 h-4 text-muted-foreground" />
                  </span>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium text-muted-foreground">Country</p>
                    <p className="text-xs text-muted-foreground">
                      {COUNTRIES.find((c) => c.code === country)?.flag} {country}
                    </p>
                  </div>
                  <ChartBarIcon
                    className={`w-4 h-4 text-muted-foreground transition-transform ${countryExpanded ? 'rotate-180' : ''}`}
                  />
                </button>

                {countryExpanded && (
                  <div className="mt-1 grid grid-cols-2 gap-1.5 px-1">
                    {COUNTRIES.map((c) => (
                      <button
                        key={c.code}
                        onClick={() => {
                          onCountryChange(c.code);
                          setCountryExpanded(false);
                        }}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                          country === c.code
                            ? 'bg-primary/10 border border-primary/30 text-primary font-semibold'
                            : 'bg-card text-muted-foreground hover:bg-foreground/5'
                        }`}
                      >
                        <span>{c.flag}</span>
                        <span className="flex-1 text-left">{c.code}</span>
                        {country === c.code && <CheckIcon className="w-3.5 h-3.5" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Sign in */}
              <Link
                href="/sign-up-login-screen"
                onClick={() => setMoreOpen(false)}
                className="mt-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:bg-foreground/5 transition-colors"
              >
                Sign In / Register
              </Link>
            </div>

            {/* Safe area spacer */}
            <div className="h-4" />
          </div>
        </div>
      )}
    </>
  );
}
