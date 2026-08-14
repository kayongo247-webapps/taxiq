'use client';
import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/states/DataStates';

/*
 * PERFORMANCE (Phase 9f): each calculator pulls in recharts (~130 KB) via
 * CalculatorCharts. Loading all seven statically put recharts on this route's
 * initial JS even though only ONE tab shows at a time. Dynamic-importing them
 * means the active tab's calculator — and recharts — loads on demand, and
 * switching tabs fetches the next one. recharts is no longer in the route's
 * entry chunk.
 */
const calcFallback = () => <Skeleton className="h-96 rounded-2xl" />;
const PayeCalculator = dynamic(() => import('./PayeCalculator'), { loading: calcFallback });
const VatCalculator = dynamic(() => import('./VatCalculator'), { loading: calcFallback });
const CitCalculator = dynamic(() => import('./CitCalculator'), { loading: calcFallback });
const WhtCalculator = dynamic(() => import('./WhtCalculator'), { loading: calcFallback });
const PenaltyCalculator = dynamic(() => import('./PenaltyCalculator'), { loading: calcFallback });
const CountryCompareTable = dynamic(() => import('./CountryCompareTable'), {
  loading: calcFallback,
});
const PayrollRegister = dynamic(() => import('./PayrollRegister'), { loading: calcFallback });
import TutorialModal from '@/components/TutorialModal';
import GateLock from '@/components/GateLock';
import ToolIcon from '@/components/ui/ToolIcon';
import { TOOL_TUTORIALS } from '@/data/tutorialData';
import { useAccessControl } from '@/lib/useAccessControl';
import {
  UsersIcon,
  ReceiptPercentIcon,
  BuildingOffice2Icon,
  GlobeAltIcon,
  ExclamationTriangleIcon,
  TableCellsIcon,
  GlobeAmericasIcon,
  LockClosedIcon,
} from '@heroicons/react/24/outline';

const TABS = [
  { id: 'paye', label: 'PAYE', Icon: UsersIcon, gate: 'free' },
  { id: 'vat', label: 'VAT', Icon: ReceiptPercentIcon, gate: 'free' },
  { id: 'cit', label: 'CIT', Icon: BuildingOffice2Icon, gate: 'free' },
  { id: 'wht', label: 'WHT', Icon: GlobeAltIcon, gate: 'free' },
  { id: 'penalty', label: 'Penalty', Icon: ExclamationTriangleIcon, gate: 'free' },
  { id: 'payroll', label: 'Payroll', Icon: TableCellsIcon, gate: 'free' },
  { id: 'compare', label: 'Country Compare', Icon: GlobeAmericasIcon, gate: 'premium' },
];

export default function CalculatorHub() {
  const [activeTab, setActiveTab] = useState('paye');
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const { isLocked } = useAccessControl();

  const currentTutorial = TOOL_TUTORIALS?.[activeTab];
  const activeTabDef = TABS?.find((t) => t?.id === activeTab);
  const currentTabLocked = activeTabDef ? isLocked(activeTabDef?.gate) : false;

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden">
      {/* Tab bar */}
      <div className="flex gap-0 overflow-x-auto scrollbar-hide border-b border-border bg-muted/40">
        {TABS?.map((tab) => {
          const tabLocked = isLocked(tab?.gate);
          return (
            <button
              key={`calc-tab-${tab?.id}`}
              onClick={() => setActiveTab(tab?.id)}
              className={`flex items-center gap-2 px-5 py-4 text-sm font-medium whitespace-nowrap transition-all duration-150 border-b-2 ${
                activeTab === tab?.id
                  ? 'border-primary text-primary bg-card'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/60'
              } ${tabLocked ? 'opacity-60' : ''}`}
            >
              {tabLocked ? (
                <LockClosedIcon className="w-4 h-4" />
              ) : (
                <tab.Icon className="w-4 h-4" />
              )}
              {tab?.label}
            </button>
          );
        })}
      </div>
      {/* Tutorial banner */}
      {currentTutorial && !currentTabLocked && (
        <div className="flex items-center justify-between gap-4 px-6 py-3 bg-primary/5 border-b border-primary/15">
          <div className="flex items-center gap-2">
            <ToolIcon name={currentTutorial?.toolIcon ?? ''} className="w-4 h-4 text-primary" />
            <p className="text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{currentTutorial?.toolName}</span> —{' '}
              {currentTutorial?.tagline}
            </p>
          </div>
          <button
            onClick={() => setTutorialOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-accent/90 transition-colors flex-shrink-0"
          >
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
            Tutorial & Guide
          </button>
        </div>
      )}
      {/* Tab content */}
      <div className="p-6 md:p-8">
        {currentTabLocked ? (
          <div className="relative min-h-[300px]">
            <GateLock
              gate={activeTabDef?.gate ?? 'premium'}
              toolName={activeTabDef?.label}
              variant="card"
              className="min-h-[300px]"
            />
          </div>
        ) : (
          <>
            {activeTab === 'paye' && <PayeCalculator />}
            {activeTab === 'vat' && <VatCalculator />}
            {activeTab === 'cit' && <CitCalculator />}
            {activeTab === 'wht' && <WhtCalculator />}
            {activeTab === 'penalty' && <PenaltyCalculator />}
            {activeTab === 'payroll' && <PayrollRegister />}
            {activeTab === 'compare' && <CountryCompareTable />}
          </>
        )}
      </div>
      {/* Tutorial Modal */}
      {currentTutorial && (
        <TutorialModal
          data={currentTutorial}
          isOpen={tutorialOpen}
          onClose={() => setTutorialOpen(false)}
        />
      )}
    </div>
  );
}
