import React from 'react';
import type { Metadata } from 'next';
import AppLayout from '@/components/AppLayout';
import CalculatorHub from './components/CalculatorHub';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { SITE_ORIGIN } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'Tax Calculator | TaxIQ Africa',
  description:
    'PAYE, VAT, CIT, WHT, PIT, Payslip & Penalty calculators for Rwanda — 2026 rates, verified against RW-2026.1.',
  alternates: { canonical: `${SITE_ORIGIN}/tool-interface-screen` },
};

export default function ToolInterfacePage() {
  return (
    <AppLayout>
      <div className="max-w-screen-2xl mx-auto px-4 lg:px-8 xl:px-10 2xl:px-16 py-10">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-2.5 py-1 rounded-full bg-muted">
              Calculate
            </span>
            <span className="text-xs text-muted-foreground">·</span>
            <span className="text-xs text-muted-foreground">Verified Jul 2026</span>
          </div>
          <h1 className="font-display font-bold text-3xl md:text-4xl text-foreground">
            Tax Calculator
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            PAYE, VAT, CIT, WHT, PIT, Payslip & Penalty — multi-country East Africa rates
          </p>
        </div>
        <CalculatorHub />
        <div className="flex items-start gap-2 mt-6 px-4 py-3 bg-warning/8 border border-warning/20 rounded-xl">
          <ExclamationTriangleIcon
            className="w-4 h-4 text-warning flex-shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-xs text-muted-foreground">
            <strong>Guidance only.</strong> Verify all calculations with official RRA/ICPAR sources
            before acting. Rates effective July 2026.
          </p>
        </div>
      </div>
    </AppLayout>
  );
}
