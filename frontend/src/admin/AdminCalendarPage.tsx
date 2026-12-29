import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CalendarDays } from 'lucide-react';
import { api } from '../services/api';
import { LoadingState, StatusBadge, EmptyState } from '../components/ui/Common';

export function AdminCalendarPage() {
  const [status, setStatus] = useState('all');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-calendar', status],
    queryFn: async () => {
      const qs = status === 'all' ? '' : `?status=${status}`;
      const res = await api.get<{
        success: boolean;
        data: {
          events: Array<{
            id: string;
            title: string;
            eventType: string;
            eventDate: string;
            startTime?: string | null;
            location: string;
            status: string;
            bookingCode: string;
            clientName: string;
            assignments: Array<{
              assignmentId: string;
              fullName: string;
              role: string;
              responsibility: string;
            }>;
          }>;
          conflicts: Array<{ date: string; teamMemberId: string; events: string[] }>;
        };
      }>(`/calendar${qs}`);
      return res.data.data;
    },
  });

  if (isLoading || !data) return <LoadingState label="Loading event calendar..." />;

  const { events, conflicts } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl text-charcoal">Event Calendar</h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Schedule overview with automatic team assignment conflict detection.
          </p>
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="input-field w-48"
        >
          <option value="all">All Events</option>
          <option value="upcoming">Upcoming</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {conflicts.length > 0 && (
        <div className="rounded-sm border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="font-medium">Overlapping Team Assignment Warning</p>
              <ul className="mt-1 list-disc pl-4 text-xs">
                {conflicts.map((c, i) => (
                  <li key={i}>
                    {c.date}: Same staff member assigned to {c.events.join(' & ')}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {events.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-10 w-10" />}
          title="No scheduled events"
          description="Events are automatically created whenever you add a booking."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <div key={ev.id} className="card-surface flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-sm bg-beige px-2.5 py-1 text-xs font-medium text-charcoal">
                    {String(ev.eventDate).slice(0, 10)}
                    {ev.startTime ? ` · ${ev.startTime}` : ''}
                  </span>
                  <StatusBadge status={ev.status} />
                </div>
                <h3 className="mt-3 font-serif text-xl text-charcoal">{ev.title}</h3>
                <p className="mt-1 text-xs text-gold">{ev.bookingCode}</p>
                <p className="mt-2 text-sm text-charcoal/70">{ev.location}</p>
              </div>
              <div className="mt-4 border-t border-charcoal/10 pt-3">
                <p className="text-[11px] uppercase tracking-wider text-charcoal/50">
                  Assigned Team
                </p>
                {ev.assignments.length === 0 ? (
                  <p className="mt-1 text-xs text-charcoal/50">No staff assigned yet</p>
                ) : (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {ev.assignments.map((a) => (
                      <span
                        key={a.assignmentId}
                        className="rounded-sm border border-charcoal/15 bg-ivory px-2 py-0.5 text-[11px] text-charcoal/80"
                      >
                        {a.fullName} ({a.role.replace('_', ' ')})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
