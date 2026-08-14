import React from 'react';
import {
  CheckCircleIcon,
  QuestionMarkCircleIcon,
  BookOpenIcon,
  CalculatorIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';
import type { ActivityItem } from '@/lib/data/dashboard';
import { EmptyState } from '@/components/states/DataStates';

const ICON_MAP: Record<ActivityItem['activityType'], { icon: React.ReactNode; iconBg: string }> = {
  quiz: {
    icon: <QuestionMarkCircleIcon className="w-4 h-4" />,
    iconBg: 'bg-primary/10 text-primary',
  },
  tool: { icon: <CalculatorIcon className="w-4 h-4" />, iconBg: 'bg-success/10 text-success' },
  study: {
    icon: <BookOpenIcon className="w-4 h-4" />,
    iconBg: 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400',
  },
  achievement: { icon: <TrophyIcon className="w-4 h-4" />, iconBg: 'bg-warning/10 text-warning' },
  paper: { icon: <CheckCircleIcon className="w-4 h-4" />, iconBg: 'bg-success/10 text-success' },
};

/** ISO timestamp → relative display string. */
function relativeTime(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  return new Date(isoString).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export default function DashboardActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-display font-semibold text-base text-foreground">Recent Activity</h3>
        {items.length > 0 && (
          <span className="text-xs text-muted-foreground">{items.length} items</span>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Nothing here yet"
          body="Quizzes you take, tools you run and papers you pass all land on this timeline."
        />
      ) : (
        <div className="relative">
          <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
          <div className="flex flex-col gap-0">
            {items.map((item) => {
              const { icon, iconBg } = ICON_MAP[item.activityType];
              return (
                <div key={item.id} className="flex gap-4 pb-5 last:pb-0 relative">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 relative z-10 ${iconBg}`}
                  >
                    {icon}
                  </div>
                  <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground leading-snug">
                          {item.title}
                        </p>
                        {item.detail && (
                          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                            {item.detail}
                          </p>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0 mt-0.5">
                        {relativeTime(item.occurredAt)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
