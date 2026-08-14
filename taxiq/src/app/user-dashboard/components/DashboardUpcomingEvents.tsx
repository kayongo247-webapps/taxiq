import React from 'react';
import { CalendarDaysIcon } from '@heroicons/react/24/outline';
import type { EventItem } from '@/lib/data/dashboard';
import { EmptyState } from '@/components/states/DataStates';

export default function DashboardUpcomingEvents({ events }: { events: EventItem[] }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-base text-foreground">Upcoming Events</h3>
        <CalendarDaysIcon className="w-4 h-4 text-muted-foreground" />
      </div>

      {events.length === 0 ? (
        <EmptyState
          title="Nothing on the calendar"
          body="CPD sessions, filing deadlines and exam dates appear here as they are published."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {events.map((event) => (
            <div
              key={event.id}
              className={`flex items-start gap-3 p-3 rounded-xl ${event.isUrgent ? 'bg-warning/8 border border-warning/20' : 'bg-muted/30'}`}
            >
              <div
                className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${event.isUrgent ? 'bg-warning pulse-dot' : 'bg-muted-foreground/40'}`}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground leading-snug">{event.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {new Date(`${event.eventDate}T00:00:00Z`).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    timeZone: 'UTC',
                  })}
                </p>
              </div>
              {event.cpdHours > 0 && (
                <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full shrink-0">
                  +{event.cpdHours}h CPD
                </span>
              )}
              {event.eventType === 'Deadline' && (
                <span className="text-xs font-semibold text-warning bg-warning/10 px-2 py-0.5 rounded-full shrink-0">
                  Deadline
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
