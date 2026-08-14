import React from 'react';
import {
  ShieldCheckIcon,
  InformationCircleIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';

const COUNTRIES = ['Rwanda', 'Kenya', 'Uganda', 'Tanzania'];

export default function StatsBar() {
  return (
    <div className="bg-card border-t border-b border-border py-4 px-6 lg:px-10 xl:px-16">
      <div className="max-w-screen-2xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm">
        {/* Trust statement */}
        <div className="flex items-center gap-2 text-muted-foreground shrink-0">
          <ShieldCheckIcon className="w-4 h-4 text-primary shrink-0" />
          <span className="text-xs">Trusted by candidates and institutions across East Africa</span>
        </div>

        {/* Country badges */}
        <div className="flex items-center gap-3">
          {COUNTRIES?.map((c) => (
            <div key={c} className="flex items-center gap-1.5">
              <CheckCircleIcon className="w-3.5 h-3.5 text-primary" />
              <span className="text-muted-foreground text-xs font-medium">{c}</span>
            </div>
          ))}
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-1.5 max-w-xs">
          <InformationCircleIcon className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
          <p className="text-muted-foreground text-[10px] leading-relaxed">
            Questions are original practice items mapped by professional body, level and paper area.
            Not official past papers. Tax laws are updated periodically.
          </p>
        </div>
      </div>
    </div>
  );
}
