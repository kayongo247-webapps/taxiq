import React from 'react';
import Link from 'next/link';
import AppLogo from '@/components/ui/AppLogo';

const FOOTER_LINKS = [
  { label: 'Tools', href: '/tool-catalog' },
  { label: 'CPA Pathway', href: '/learning-exam-prep-hub' },
  { label: 'Calculators', href: '/tool-interface-screen' },
  { label: 'Exam Prep', href: '/learning-exam-prep-hub' },
  { label: 'Dashboard', href: '/user-dashboard' },
  { label: 'Sign In', href: '/sign-up-login-screen' },
];

const COUNTRIES = [
  { code: 'Rwanda', flag: '🇷🇼' },
  { code: 'Kenya', flag: '🇰🇪' },
  { code: 'Uganda', flag: '🇺🇬' },
  { code: 'Tanzania', flag: '🇹🇿' },
];

export default function Footer() {
  return (
    <footer className="bg-card border-t border-border mt-16">
      <div className="max-w-screen-2xl mx-auto px-4 lg:px-8 xl:px-10 2xl:px-16 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <AppLogo size={32} />
              <span className="font-display font-bold text-lg">
                <span className="text-primary">TaxIQ</span>
                <span className="text-foreground"> Africa</span>
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
              Every tool for your accounting career, priced before you click. Rwanda · Kenya ·
              Uganda · Tanzania.
            </p>
            <div className="flex items-center gap-3 mt-4">
              <span className="text-xs px-3 py-1.5 rounded-full bg-foreground/5 text-muted-foreground font-medium border border-border">
                MTN MoMo
              </span>
              <span className="text-xs px-3 py-1.5 rounded-full bg-foreground/5 text-muted-foreground font-medium border border-border">
                Airtel Money
              </span>
              <span className="text-xs px-3 py-1.5 rounded-full bg-foreground/5 text-muted-foreground font-medium border border-border">
                Bank Transfer
              </span>
            </div>
          </div>

          {/* Links */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">
              Navigation
            </h2>
            <ul className="space-y-2">
              {FOOTER_LINKS?.map((link) => (
                <li key={`footer-${link?.label}`}>
                  <Link
                    href={link?.href}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {link?.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Countries */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">
              Countries
            </h2>
            <ul className="space-y-2">
              {COUNTRIES?.map((c) => (
                <li
                  key={`footer-country-${c?.code}`}
                  className="text-sm text-muted-foreground flex items-center gap-2"
                >
                  <span>{c?.flag}</span>
                  <span>{c?.code}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            © 2026 TaxIQ Africa. Independent tool — verify with ICPAR/RRA before acting.
          </p>
          <p className="text-xs text-muted-foreground">
            Data verified July 2026 · Not a substitute for professional advice
          </p>
        </div>
      </div>
    </footer>
  );
}
