import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { formatINR } from '../services/constants';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';

export function ClientBookings() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<any[]>('/client/bookings')
      .then(setBookings)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading your bookings" />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-medium text-dark">My Bookings</h2>
        <p className="text-sm text-charcoal/65">View your event schedules, selected services, and booking payment summaries.</p>
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          title="No Bookings Found"
          description="Your event bookings recorded by Vivah Photos Bharuch will appear here."
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="card-elegant p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-beige pb-4">
                <div>
                  <p className="font-mono text-xs text-gold-dark">{b.booking_code}</p>
                  <h3 className="font-serif text-2xl font-medium text-dark">{b.event_type}</h3>
                  <p className="text-xs text-charcoal/65">{b.event_date} {b.event_time ? `• ${b.event_time}` : ''} • {b.event_location}</p>
                </div>
                <StatusBadge status={b.booking_status} />
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3 text-sm">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-charcoal/55">Total Amount</p>
                  <p className="mt-1 font-serif text-2xl text-dark">{formatINR(b.total_amount)}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-charcoal/55">Advance / Paid</p>
                  <p className="mt-1 font-serif text-2xl text-emerald-700">{formatINR(b.paid_amount)}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-charcoal/55">Remaining Balance</p>
                  <p className="mt-1 font-serif text-2xl text-rose-700">{formatINR(b.remaining_amount)}</p>
                </div>
              </div>

              {b.services?.length > 0 && (
                <div className="mt-4 border-t border-beige/70 pt-3">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-charcoal/55">Selected Services</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {b.services.map((s: string) => (
                      <span key={s} className="rounded-sm bg-beige/60 px-2.5 py-1 text-xs text-charcoal">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
