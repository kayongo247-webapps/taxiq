'use client';
import React, { useState } from 'react';
import PaperMapper from './PaperMapper';
import QuizZone from './QuizZone';
import StudyMaterialsHub from './StudyMaterialsHub';
import MockExamsPanel from './MockExamsPanel';
import RevisionPlanner from './RevisionPlanner';
import DownloadableStudyMaterials from './DownloadableStudyMaterials';
import TutorialModal from '@/components/TutorialModal';
import GateLock from '@/components/GateLock';
import ToolIcon from '@/components/ui/ToolIcon';
import { LEARNING_TUTORIALS } from '@/data/tutorialData';
import { useAccessControl } from '@/lib/useAccessControl';
import {
  LockClosedIcon,
  MapIcon,
  BookOpenIcon,
  ArrowDownTrayIcon,
  QuestionMarkCircleIcon,
  PencilSquareIcon,
  CalendarDaysIcon,
} from '@heroicons/react/24/outline';

const TABS = [
  { id: 'papers', label: 'CPA Paper Mapper', Icon: MapIcon, gate: 'free' },
  { id: 'study', label: 'Study Materials', Icon: BookOpenIcon, gate: 'free' },
  { id: 'downloads', label: 'Downloads', Icon: ArrowDownTrayIcon, gate: 'pack' },
  { id: 'quiz', label: 'Quiz Zone', Icon: QuestionMarkCircleIcon, gate: 'free' },
  { id: 'mock', label: 'Mock Exams', Icon: PencilSquareIcon, gate: 'pack' },
  { id: 'revision', label: 'Revision Planner', Icon: CalendarDaysIcon, gate: 'pack' },
];

export default function LearningHubClient() {
  const [activeTab, setActiveTab] = useState('papers');
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const { isLocked } = useAccessControl();

  const currentTutorial = LEARNING_TUTORIALS?.[activeTab];
  const activeTabDef = TABS?.find((t) => t?.id === activeTab);
  const currentTabLocked = activeTabDef ? isLocked(activeTabDef?.gate) : false;

  return (
    <div>
      {/* Tab nav */}
      <div className="flex gap-0 overflow-x-auto scrollbar-hide border-b border-border mb-0">
        {TABS?.map((tab) => {
          const tabLocked = isLocked(tab?.gate);
          return (
            <button
              key={`learn-tab-${tab?.id}`}
              onClick={() => setActiveTab(tab?.id)}
              className={`flex items-center gap-2 px-5 py-4 text-sm font-medium whitespace-nowrap transition-all duration-150 border-b-2 ${
                activeTab === tab?.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              } ${tabLocked ? 'opacity-60' : ''}`}
            >
              {tabLocked ? (
                <LockClosedIcon className="w-4 h-4" aria-hidden="true" />
              ) : (
                tab?.Icon && <tab.Icon className="w-4 h-4" aria-hidden="true" />
              )}
              {tab?.label}
            </button>
          );
        })}
      </div>
      {/* Tutorial banner — only for tabs that have tutorial data and are not locked */}
      {currentTutorial && !currentTabLocked && (
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-primary/5 border-b border-primary/15 mb-8">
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
      {/* No tutorial banner — add spacing */}
      {(!currentTutorial || currentTabLocked) && <div className="mb-8" />}
      <div className="fade-in">
        {currentTabLocked ? (
          <GateLock
            gate={activeTabDef?.gate ?? 'pack'}
            toolName={activeTabDef?.label}
            variant="card"
            className="min-h-[280px]"
          />
        ) : (
          <>
            {activeTab === 'papers' && <PaperMapper />}
            {activeTab === 'study' && <StudyMaterialsHub />}
            {activeTab === 'downloads' && <DownloadableStudyMaterials />}
            {activeTab === 'quiz' && <QuizZone />}
            {activeTab === 'mock' && <MockExamsPanel onGoToQuiz={() => setActiveTab('quiz')} />}
            {activeTab === 'revision' && <RevisionPlanner />}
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
