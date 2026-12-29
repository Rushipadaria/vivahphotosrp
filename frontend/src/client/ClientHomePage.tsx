import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Images, CreditCard, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { LoadingState, StatusBadge } from '../components/ui/Common';

export function ClientHomePage() {
  const { data, isLoading } = useQuery({
    queryKey: ['client-overview'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: {
          client: { fullName: string; email: string; phone: string };
          bookings: Array<{
            id: string;
            bookingCode: string;
            eventType: string;
            eventDate: string;
            eventLocation: string;
            bookingStatus: string;
            remainingAmount: number;
          }>;
          paymentSummary: { totalCost: number; totalPaid: number; totalRemaining: number };
          albums: Array<{
            id: string;
            title: string;
            photoCount: number;
            selectedCount: number;
            selectionStatus: string;
          }>;
          notifications: Array<{ id: string; title: string; message: string; createdAt: string }>;
        };
      }>('/clients/me/overview');
      return res.data.data;
    },
  });

  if (isLoading || !data) return <LoadingState label="Loading your client portal..." />;

  const { client, bookings, paymentSummary, albums, notifications } = data;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.24em] text-gold">
          Welcome Back
        </p>
        <h1 className="mt-1 font-serif text-3xl text-charcoal sm:text-4xl">
          {client.fullName}
        </h1>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-charcoal/55">Bookings</p>
            <CalendarDays className="h-5 w-5 text-gold" />
          </div>
          <p className="mt-2 font-serif text-3xl text-charcoal">{bookings.length}</p>
        </div>
        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-charcoal/55">Private Albums</p>
            <Images className="h-5 w-5 text-gold" />
          </div>
          <p className="mt-2 font-serif text-3xl text-charcoal">{albums.length}</p>
        </div>
        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-charcoal/55">Remaining Balance</p>
            <CreditCard className="h-5 w-5 text-gold" />
          </div>
          <p className="mt-2 font-serif text-3xl text-charcoal">
            ₹{paymentSummary.totalRemaining.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl text-charcoal">Your Bookings</h2>
            <Link to="/client/bookings" className="text-xs font-medium text-gold hover:underline">
              View All <ArrowRight className="inline h-3.5 w-3.5" />
            </Link>
          </div>
          {bookings.length === 0 ? (
            <p className="py-6 text-sm text-charcoal/55">No bookings yet.</p>
          ) : (
            <div className="space-y-3">
              {bookings.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-sm border border-charcoal/10 bg-ivory/60 p-4"
                >
                  <div>
                    <p className="font-medium text-charcoal">{b.eventType}</p>
                    <p className="text-xs text-charcoal/60">
                      {b.bookingCode} · {String(b.eventDate).slice(0, 10)} · {b.eventLocation}
                    </p>
                  </div>
                  <StatusBadge status={b.bookingStatus} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-surface p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl text-charcoal">Your Private Albums</h2>
            <Link to="/client/albums" className="text-xs font-medium text-gold hover:underline">
              Open Galleries <ArrowRight className="inline h-3.5 w-3.5" />
            </Link>
          </div>
          {albums.length === 0 ? (
            <p className="py-6 text-sm text-charcoal/55">
              Your private galleries will appear here once published by the studio.
            </p>
          ) : (
            <div className="space-y-3">
              {albums.slice(0, 3).map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-sm border border-charcoal/10 bg-ivory/60 p-4"
                >
                  <div>
                    <p className="font-medium text-charcoal">{a.title}</p>
                    <p className="text-xs text-charcoal/60">
                      {a.photoCount} photos · {a.selectedCount} selected
                    </p>
                  </div>
                  <StatusBadge status={a.selectionStatus} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {notifications.length > 0 && (
        <div className="card-surface p-6">
          <h2 className="mb-4 font-serif text-xl text-charcoal">Recent Updates</h2>
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div key={n.id} className="rounded-sm border border-charcoal/10 bg-ivory/50 p-3.5">
                <p className="text-sm font-medium text-charcoal">{n.title}</p>
                <p className="mt-0.5 text-xs text-charcoal/70">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
