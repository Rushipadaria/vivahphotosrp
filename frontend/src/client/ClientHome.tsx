import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Image, IndianRupee, Bell } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatINR } from '../services/constants';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';

export function ClientHome() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/client/dashboard')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading your dashboard" />;

  const summary = data?.payment_summary || { total_cost: 0, total_paid: 0, remaining_amount: 0 };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-gold">Welcome Back</p>
        <h2 className="mt-1 font-serif text-3xl font-medium text-dark sm:text-4xl">
          {data?.client?.full_name || 'Client'}
        </h2>
        <p className="mt-1 text-xs text-charcoal/60">Client Code: {data?.client?.client_code}</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-elegant p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.15em] text-charcoal/60">
            <span>Upcoming Events</span>
            <CalendarDays className="h-4 w-4 text-gold" />
          </div>
          <p className="mt-3 font-serif text-3xl text-dark">{data?.upcoming_events?.length || 0}</p>
        </div>
        <div className="card-elegant p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.15em] text-charcoal/60">
            <span>Published Albums</span>
            <Image className="h-4 w-4 text-gold" />
          </div>
          <p className="mt-3 font-serif text-3xl text-dark">{data?.albums_count || 0}</p>
        </div>
        <div className="card-elegant p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.15em] text-charcoal/60">
            <span>Total Paid</span>
            <IndianRupee className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-3 font-serif text-3xl text-emerald-700">{formatINR(summary.total_paid)}</p>
        </div>
        <div className="card-elegant p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.15em] text-charcoal/60">
            <span>Remaining Balance</span>
            <IndianRupee className="h-4 w-4 text-rose-700" />
          </div>
          <p className="mt-3 font-serif text-3xl text-rose-700">{formatINR(summary.remaining_amount)}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Events */}
        <div className="card-elegant p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-serif text-2xl font-medium text-dark">Upcoming Events</h3>
            <Link to="/client/bookings" className="text-xs uppercase tracking-[0.16em] text-gold-dark hover:underline">
              My Bookings
            </Link>
          </div>
          {!data?.upcoming_events?.length ? (
            <EmptyState
              title="No Upcoming Events"
              description="Your confirmed upcoming events with Vivah Photos Bharuch will appear here."
            />
          ) : (
            <div className="space-y-3">
              {data.upcoming_events.map((ev: any) => (
                <div key={ev.id} className="rounded-sm border border-beige bg-ivory/60 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-serif text-xl text-dark">{ev.event_type}</p>
                      <p className="text-xs text-charcoal/65">{ev.event_date} {ev.event_time ? `• ${ev.event_time}` : ''} • {ev.event_location}</p>
                    </div>
                    <StatusBadge status={ev.booking_status} />
                  </div>
                  {ev.selected_services?.length > 0 && (
                    <p className="mt-2 text-xs text-charcoal/70">Services: {ev.selected_services.join(', ')}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Updates */}
        <div className="card-elegant p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-serif text-2xl font-medium text-dark">Recent Updates</h3>
            <Bell className="h-4 w-4 text-gold" />
          </div>
          {!data?.notifications?.length ? (
            <EmptyState
              title="No Updates Yet"
              description="Notifications about newly published albums and updates will appear here."
            />
          ) : (
            <div className="space-y-3">
              {data.notifications.map((n: any) => (
                <div key={n.id} className="rounded-sm border border-beige bg-white p-3.5">
                  <p className="font-medium text-sm text-dark">{n.title}</p>
                  <p className="mt-0.5 text-xs text-charcoal/70">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
