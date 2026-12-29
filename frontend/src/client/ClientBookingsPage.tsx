import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { LoadingState, EmptyState, StatusBadge } from '../components/ui/Common';

export function ClientBookingsPage() {
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['client-bookings'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: Array<{
          id: string;
          bookingCode: string;
          eventType: string;
          eventDate: string;
          eventTime?: string | null;
          eventLocation: string;
          totalAmount: number;
          paidAmount: number;
          remainingAmount: number;
          bookingStatus: string;
          paymentStatus: string;
          specialInstructions?: string | null;
        }>;
      }>('/clients/me/bookings');
      return res.data.data;
    },
  });

  if (isLoading) return <LoadingState label="Loading your bookings..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-charcoal">My Bookings</h1>
        <p className="mt-1 text-sm text-charcoal/60">
          View your confirmed event schedule, locations, and package details.
        </p>
      </div>

      {bookings.length === 0 ? (
        <EmptyState title="No bookings found" description="Your studio bookings will appear here." />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="card-surface p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-widest text-gold">
                    {b.bookingCode}
                  </p>
                  <h3 className="mt-1 font-serif text-2xl text-charcoal">{b.eventType}</h3>
                  <p className="mt-1 text-sm text-charcoal/70">
                    {String(b.eventDate).slice(0, 10)}
                    {b.eventTime ? ` at ${b.eventTime}` : ''} · {b.eventLocation}
                  </p>
                </div>
                <div className="flex gap-2">
                  <StatusBadge status={b.bookingStatus} />
                  <StatusBadge status={b.paymentStatus} />
                </div>
              </div>
              <div className="mt-5 grid gap-4 border-t border-charcoal/10 pt-4 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-charcoal/50">Total Cost</p>
                  <p className="mt-1 font-medium text-charcoal">
                    ₹{b.totalAmount.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-charcoal/50">Paid</p>
                  <p className="mt-1 font-medium text-emerald-700">
                    ₹{b.paidAmount.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-charcoal/50">Remaining</p>
                  <p className="mt-1 font-medium text-charcoal">
                    ₹{b.remainingAmount.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
