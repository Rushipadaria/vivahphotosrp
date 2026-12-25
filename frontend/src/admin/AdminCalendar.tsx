import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatINR } from '../services/constants';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingState } from '../components/LoadingState';

const STATUS_DOT: Record<string, string> = {
  pending: 'bg-amber-500 text-white',
  confirmed: 'bg-emerald-600 text-white',
  in_progress: 'bg-sky-600 text-white',
  completed: 'bg-dark text-ivory',
  cancelled: 'bg-rose-500 text-white',
};

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function AdminCalendar() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [cursor, setCursor] = useState(new Date());
  const [selectedEvent, setSelectedEvent] = useState<any>(null);

  useEffect(() => {
    setLoading(true);
    apiRequest<any[]>('/admin/calendar')
      .then(setEvents)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const eventsByDate = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const ev of events) {
      if (!map[ev.event_date]) map[ev.event_date] = [];
      map[ev.event_date].push(ev);
    }
    return map;
  }, [events]);

  const navigate = (dir: number) => {
    const next = new Date(cursor);
    if (view === 'month') next.setMonth(next.getMonth() + dir);
    else if (view === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setDate(next.getDate() + dir);
    setCursor(next);
  };

  const monthDays = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const days: Date[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(year, month, 1 - startOffset + i);
      days.push(d);
    }
    return days;
  }, [cursor]);

  const weekDays = useMemo(() => {
    const start = new Date(cursor);
    start.setDate(cursor.getDate() - cursor.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const titleLabel =
    view === 'month'
      ? cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
      : view === 'week'
      ? `${weekDays[0].toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${weekDays[6].toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
      : cursor.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-medium text-dark">Booking Calendar</h2>
          <p className="text-sm text-charcoal/65">Color-coded monthly, weekly, and daily schedule of events.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['month', 'week', 'day'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`rounded-sm border px-3 py-1.5 text-xs uppercase tracking-[0.14em] ${
                view === v ? 'border-dark bg-dark text-ivory' : 'border-beige bg-white text-charcoal/80'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Controls & Legend */}
      <div className="card-elegant flex flex-col items-center justify-between gap-3 p-4 sm:flex-row">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => navigate(-1)} className="btn-ghost !p-2">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[200px] text-center font-serif text-xl font-medium text-dark">
            {titleLabel}
          </span>
          <button type="button" onClick={() => navigate(1)} className="btn-ghost !p-2">
            <ChevronRight className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setCursor(new Date())} className="btn-secondary !px-3 !py-1.5">
            Today
          </button>
        </div>
        <div className="flex flex-wrap gap-3 text-[11px] uppercase tracking-[0.1em] text-charcoal/70">
          {['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'].map((s) => (
            <span key={s} className="inline-flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[s].split(' ')[0]}`} />
              {s.replace('_', ' ')}
            </span>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading calendar" />
      ) : view === 'month' ? (
        <div className="card-elegant overflow-hidden">
          <div className="grid grid-cols-7 border-b border-beige bg-ivory/70 text-center text-[11px] uppercase tracking-[0.15em] text-charcoal/65">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-2.5">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-beige/70">
            {monthDays.map((d) => {
              const key = fmtDate(d);
              const inMonth = d.getMonth() === cursor.getMonth();
              const dayEvents = eventsByDate[key] || [];
              return (
                <div key={key} className={`min-h-[104px] p-2 ${inMonth ? 'bg-white' : 'bg-ivory/50 text-charcoal/35'}`}>
                  <p className="text-xs font-medium">{d.getDate()}</p>
                  <div className="mt-1 space-y-1">
                    {dayEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className={`block w-full truncate rounded-sm px-1.5 py-0.5 text-left text-[10px] font-medium ${STATUS_DOT[ev.booking_status] || 'bg-gold text-white'}`}
                      >
                        {ev.event_type} • {ev.client_name}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : view === 'week' ? (
        <div className="grid gap-3 md:grid-cols-7">
          {weekDays.map((d) => {
            const key = fmtDate(d);
            const dayEvents = eventsByDate[key] || [];
            return (
              <div key={key} className="card-elegant min-h-[200px] p-3">
                <p className="border-b border-beige pb-1.5 text-xs font-semibold uppercase text-dark">
                  {d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}
                </p>
                <div className="mt-2 space-y-2">
                  {dayEvents.length === 0 ? (
                    <p className="text-xs text-charcoal/35">No events</p>
                  ) : (
                    dayEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className={`block w-full rounded-sm p-2 text-left text-xs ${STATUS_DOT[ev.booking_status] || 'bg-gold text-white'}`}
                      >
                        <p className="font-medium">{ev.event_type}</p>
                        <p className="opacity-90">{ev.client_name}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card-elegant p-6">
          {(eventsByDate[fmtDate(cursor)] || []).length === 0 ? (
            <p className="py-10 text-center text-sm text-charcoal/55">No events scheduled on {fmtDate(cursor)}.</p>
          ) : (
            <div className="space-y-3">
              {(eventsByDate[fmtDate(cursor)] || []).map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedEvent(ev)}
                  className="flex w-full items-center justify-between rounded-sm border border-beige p-4 text-left hover:border-gold"
                >
                  <div>
                    <p className="font-serif text-xl text-dark">{ev.event_type} — {ev.client_name}</p>
                    <p className="text-xs text-charcoal/65">{ev.event_time || 'Time TBD'} • {ev.event_location}</p>
                  </div>
                  <StatusBadge status={ev.booking_status} />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/60 p-4">
          <div className="w-full max-w-lg rounded-sm bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-beige pb-3">
              <div>
                <p className="font-mono text-xs text-gold-dark">{selectedEvent.booking_code}</p>
                <h3 className="font-serif text-2xl text-dark">{selectedEvent.event_type}</h3>
              </div>
              <button type="button" onClick={() => setSelectedEvent(null)}>
                <X className="h-5 w-5 text-charcoal/60" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-sm">
              <p><span className="text-charcoal/60">Client:</span> {selectedEvent.client_name} ({selectedEvent.client_phone})</p>
              <p><span className="text-charcoal/60">Date:</span> {selectedEvent.event_date} {selectedEvent.event_time ? `• ${selectedEvent.event_time}` : ''}</p>
              <p><span className="text-charcoal/60">Location:</span> {selectedEvent.event_location}</p>
              <p><span className="text-charcoal/60">Status:</span> <StatusBadge status={selectedEvent.booking_status} /></p>
              <p><span className="text-charcoal/60">Total / Remaining:</span> {formatINR(selectedEvent.total_amount)} / <span className="text-rose-700">{formatINR(selectedEvent.remaining_amount)}</span></p>
              <p>
                <span className="text-charcoal/60">Assigned Team:</span>{' '}
                {selectedEvent.team_members?.length
                  ? selectedEvent.team_members.map((m: any) => `${m.name} (${m.role})`).join(', ')
                  : 'Unassigned'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
