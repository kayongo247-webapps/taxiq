import React from 'react';
import {
  MapIcon,
  BanknotesIcon,
  ClipboardDocumentListIcon,
  CheckCircleIcon,
  FolderOpenIcon,
  AcademicCapIcon,
  CalculatorIcon,
  ExclamationTriangleIcon,
  GlobeAltIcon,
  FolderIcon,
  ReceiptPercentIcon,
  ScaleIcon,
  BuildingLibraryIcon,
  MagnifyingGlassIcon,
  TableCellsIcon,
  PresentationChartLineIcon,
  WrenchScrewdriverIcon,
  BuildingOffice2Icon,
  BookOpenIcon,
  RssIcon,
  QuestionMarkCircleIcon,
  PencilSquareIcon,
  BeakerIcon,
  CalendarDaysIcon,
  ClipboardDocumentCheckIcon,
  ArrowTrendingDownIcon,
  DocumentTextIcon,
  GlobeAmericasIcon,
  ChartPieIcon,
  ChartBarIcon,
  CalendarIcon,
  BellAlertIcon,
  TrophyIcon,
  MapPinIcon,
  IdentificationIcon,
  BriefcaseIcon,
  ShieldCheckIcon,
  UsersIcon,
  SparklesIcon,
  HandRaisedIcon,
  UserGroupIcon,
  DocumentMagnifyingGlassIcon,
  NewspaperIcon,
  CheckBadgeIcon,
} from '@heroicons/react/24/outline';

/*
 * ToolIcon — the single line-icon registry (Phase 9c).
 *
 * All 56 tools previously used EMOJI as icons (🗺️, 💰, 📋 …), which render
 * inconsistently across platforms and read as unfinished. They now resolve to
 * Heroicons by name — the `icon_name` string stored on each tool (and, from
 * migration 025, on the tools table's long-reserved icon_name column).
 *
 * WHY HEROICONS, NOT LUCIDE (both were installed): 53 files already imported
 * @heroicons/react and ZERO imported lucide-react. Heroicons is authored by the
 * Tailwind team, so its stroke weight and 24px grid already match this
 * Tailwind-built UI. Migrating to the unused library would save nothing and add
 * churn. lucide-react is removed from package.json this phase.
 *
 * An unknown name falls back to WrenchScrewdriverIcon rather than throwing —
 * a missing icon should degrade to a generic tool glyph, never crash a card.
 */

const REGISTRY: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  MapIcon,
  BanknotesIcon,
  ClipboardDocumentListIcon,
  CheckCircleIcon,
  FolderOpenIcon,
  AcademicCapIcon,
  CalculatorIcon,
  ExclamationTriangleIcon,
  GlobeAltIcon,
  FolderIcon,
  ReceiptPercentIcon,
  ScaleIcon,
  BuildingLibraryIcon,
  MagnifyingGlassIcon,
  TableCellsIcon,
  PresentationChartLineIcon,
  WrenchScrewdriverIcon,
  BuildingOffice2Icon,
  BookOpenIcon,
  RssIcon,
  QuestionMarkCircleIcon,
  PencilSquareIcon,
  BeakerIcon,
  CalendarDaysIcon,
  ClipboardDocumentCheckIcon,
  ArrowTrendingDownIcon,
  DocumentTextIcon,
  GlobeAmericasIcon,
  ChartPieIcon,
  ChartBarIcon,
  CalendarIcon,
  BellAlertIcon,
  TrophyIcon,
  MapPinIcon,
  IdentificationIcon,
  BriefcaseIcon,
  ShieldCheckIcon,
  UsersIcon,
  SparklesIcon,
  HandRaisedIcon,
  UserGroupIcon,
  DocumentMagnifyingGlassIcon,
  NewspaperIcon,
  CheckBadgeIcon,
};

export function ToolIcon({ name, className }: { name: string; className?: string }) {
  const Icon = REGISTRY[name] ?? WrenchScrewdriverIcon;
  return <Icon className={className} aria-hidden="true" />;
}

export default ToolIcon;
