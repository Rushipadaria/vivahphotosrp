import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Users,
  IndianRupee,
  ArrowRight,
  MessageSquare,
} from 'lucide-react';
import { api } from '../services/api';
import { LoadingState, StatusBadge } from '../components/ui/Common';

export function AdminOverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: {
          stats: {
            totalBookings: number;
            upcomingBookings: number;
            completedEvents: number;
            pendingPayments: number;
            totalClients: number;
            totalRevenue: number;
            paymentsThisMonth: number;
            submittedAlbums: number;
            newContactMessages: number;
          };
          recentBookings: Array<{
            id: string;
            bookingCode: string;
            clientName: string;
            eventType: string;
            eventDate: string;
            eventLocation: string;
            totalAmount: number;
            remainingAmount: number;
            bookingStatus: string;
            paymentStatus: string;
          }>;
          upcomingEvents: Array<{
            id: string;
            title: string;
            eventType: string;
            eventDate: string;
            location: string;
            status: string;
            clientName: string;
          }>;
        };
      }>('/admin/dashboard');
      return res.data.data;
    },
  });

  if (isLoading || !data) {
    return <LoadingState label="Loading dashboard metrics..." />;
  }

  const { stats, recentBookings, upcomingEvents } = data;
  const kpis = [
    { label: 'Total Bookings', value: stats.totalBookings, icon: BookOpen },
    { label: 'Upcoming Events', value: stats.upcomingBookings, icon: CalendarDays },
    { label: 'Completed Events', value: stats.completedEvents, icon: CheckCircle2 },
    {
      label: 'Pending Payments',
      value: `₹${stats.pendingPayments.toLocaleString('en-IN')}`,
      icon: CreditCard,
    },
    { label: 'Total Clients', value: stats.totalClients, icon: Users },
    {
      label: 'Total Revenue',
      value: `₹${stats.totalRevenue.toLocaleString('en-IN')}`,
      icon: IndianRupee,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl text-charcoal">Studio Overview</h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Live metrics from your PostgreSQL database.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {stats.newContactMessages > 0 && (
            <Link to="/admin/messages" className="btn-outline px-4 py-2 text-xs">
              <MessageSquare className="h-3.5 w-3.5 text-gold" />
              {stats.newContactMessages} New Inquiries
            </Link>
          )}
          <Link to="/admin/bookings" className="btn-primary px-4 py-2 text-xs">
            Manage Bookings
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="card-surface flex items-center justify-between p-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-charcoal/55">
                  {kpi.label}
                </p>
                <p className="mt-2 font-serif text-3xl text-charcoal">{kpi.value}</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-sm bg-beige text-gold">
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl text-charcoal">Recent Bookings</h2>
            <Link
              to="/admin/bookings"
              className="inline-flex items-center gap-1 text-xs font-medium text-gold hover:text-gold-dark"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <p className="py-10 text-center text-sm text-charcoal/55">
              No bookings recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-charcoal/10 text-[11px] uppercase tracking-wider text-charcoal/55">
                    <th className="pb-3 pr-4">Booking</th>
                    <th className="pb-3 pr-4">Client</th>
                    <th className="pb-3 pr-4">Event Date</th>
                    <th className="pb-3 pr-4">Balance</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/5">
                  {recentBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="py-3 pr-4 font-medium text-charcoal">{b.bookingCode}</td>
                      <td className="py-3 pr-4">
                        <p className="text-charcoal">{b.clientName}</p>
                        <p className="text-xs text-charcoal/55">{b.eventType}</p>
                      </td>
                      <td className="py-3 pr-4 text-charcoal/75">
                        {String(b.eventDate).slice(0, 10)}
                      </td>
                      <td className="py-3 pr-4 text-charcoal">
                        ₹{b.remainingAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={b.bookingStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card-surface p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl text-charcoal">Upcoming Events</h2>
            <Link
              to="/admin/calendar"
              className="inline-flex items-center gap-1 text-xs font-medium text-gold hover:text-gold-dark"
            >
              Calendar <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="py-10 text-center text-sm text-charcoal/55">
              No upcoming events scheduled.
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start justify-between rounded-sm border border-charcoal/10 bg-ivory/60 p-3.5"
                >
                  <div>
                    <p className="text-sm font-medium text-charcoal">{ev.title}</p>
                    <p className="mt-0.5 text-xs text-charcoal/60">{ev.location}</p>
                  </div>
                  <span className="shrink-0 rounded-sm bg-beige px-2.5 py-1 text-[11px] font-medium text-charcoal">
                    {String(ev.eventDate).slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
