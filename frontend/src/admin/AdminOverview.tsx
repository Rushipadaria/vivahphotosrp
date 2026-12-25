import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Users, CheckCircle2, Clock, IndianRupee, AlertCircle } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatINR } from '../services/constants';
import { LoadingState } from '../components/LoadingState';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';

export function AdminOverview() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/admin/dashboard/overview')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading dashboard metrics" />;

  const stats = data?.stats || {
    total_bookings: 0,
    upcoming_events: 0,
    completed_events: 0,
    pending_payments: 0,
    total_clients: 0,
    total_revenue: 0,
  };

  const cards = [
    { label: 'Total Bookings', value: stats.total_bookings, icon: CalendarDays, accent: 'text-dark' },
    { label: 'Upcoming Events', value: stats.upcoming_events, icon: Clock, accent: 'text-gold-dark' },
    { label: 'Completed Events', value: stats.completed_events, icon: CheckCircle2, accent: 'text-emerald-700' },
    { label: 'Total Clients', value: stats.total_clients, icon: Users, accent: 'text-dark' },
    { label: 'Total Revenue', value: formatINR(stats.total_revenue), icon: IndianRupee, accent: 'text-emerald-700' },
    { label: 'Pending Payments', value: formatINR(stats.pending_payments), icon: AlertCircle, accent: 'text-rose-700' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-medium text-dark">Studio Overview</h2>
          <p className="text-sm text-charcoal/65">Live statistics calculated directly from your database.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/bookings" className="btn-primary">Manage Bookings</Link>
          <Link to="/admin/albums" className="btn-secondary">Client Albums</Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="card-elegant p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.16em] text-charcoal/60">{c.label}</p>
              <c.icon className="h-4 w-4 text-gold" />
            </div>
            <p className={`mt-3 font-serif text-3xl font-semibold ${c.accent}`}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Bookings */}
        <div className="card-elegant p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-serif text-2xl font-medium text-dark">Recent Bookings</h3>
            <Link to="/admin/bookings" className="text-xs uppercase tracking-[0.16em] text-gold-dark hover:underline">
              View All
            </Link>
          </div>
          {!data?.recent_bookings?.length ? (
            <EmptyState
              title="No Bookings Yet"
              description="Create your first real booking in the Bookings module to see activity here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-beige text-[11px] uppercase tracking-[0.12em] text-charcoal/60">
                  <tr>
                    <th className="py-2 pr-3">ID / Client</th>
                    <th className="py-2 pr-3">Event</th>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige/60">
                  {data.recent_bookings.map((b: any) => (
                    <tr key={b.id}>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-dark">{b.client_name}</p>
                        <p className="text-[11px] text-charcoal/55">{b.booking_code}</p>
                      </td>
                      <td className="py-3 pr-3 text-charcoal/80">{b.event_type}</td>
                      <td className="py-3 pr-3 text-xs text-charcoal/70">{b.event_date}</td>
                      <td className="py-3"><StatusBadge status={b.booking_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Upcoming Events */}
        <div className="card-elegant p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-serif text-2xl font-medium text-dark">Upcoming Events</h3>
            <Link to="/admin/calendar" className="text-xs uppercase tracking-[0.16em] text-gold-dark hover:underline">
              Open Calendar
            </Link>
          </div>
          {!data?.upcoming_calendar?.length ? (
            <EmptyState
              title="No Upcoming Events"
              description="Scheduled events will appear here in chronological order."
            />
          ) : (
            <div className="space-y-3">
              {data.upcoming_calendar.map((ev: any) => (
                <div key={ev.id} className="flex items-center justify-between rounded-sm border border-beige/80 bg-ivory/60 p-3.5">
                  <div>
                    <p className="font-medium text-dark">{ev.event_type} — {ev.client_name}</p>
                    <p className="text-xs text-charcoal/60">{ev.event_date} {ev.event_time ? `• ${ev.event_time}` : ''} • {ev.event_location}</p>
                  </div>
                  <StatusBadge status={ev.booking_status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
