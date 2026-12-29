import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { LoadingState, EmptyState } from '../components/ui/Common';

export function ClientPaymentsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['client-payments'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: {
          summary: {
            totalCost: number;
            totalAdvance: number;
            totalPaid: number;
            pendingBalance: number;
          };
          history: Array<{
            id: string;
            amount: number;
            paymentType: string;
            paymentMethod: string;
            paymentDate: string;
            referenceNumber?: string | null;
            bookingCode: string;
            eventType: string;
          }>;
        };
      }>('/clients/me/payments');
      return res.data.data;
    },
  });

  if (isLoading || !data) return <LoadingState label="Loading payment summary..." />;
  const { summary, history } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-charcoal">My Payments</h1>
        <p className="mt-1 text-sm text-charcoal/60">
          Review your package cost, payments received, and remaining balance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-surface p-5">
          <p className="text-xs uppercase tracking-wider text-charcoal/55">Total Cost</p>
          <p className="mt-2 font-serif text-2xl text-charcoal">
            ₹{summary.totalCost.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs uppercase tracking-wider text-charcoal/55">Advance</p>
          <p className="mt-2 font-serif text-2xl text-charcoal">
            ₹{summary.totalAdvance.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs uppercase tracking-wider text-charcoal/55">Total Paid</p>
          <p className="mt-2 font-serif text-2xl text-emerald-700">
            ₹{summary.totalPaid.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs uppercase tracking-wider text-charcoal/55">Pending Balance</p>
          <p className="mt-2 font-serif text-2xl text-gold-dark">
            ₹{summary.pendingBalance.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {history.length === 0 ? (
        <EmptyState title="No payments recorded yet" />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 bg-beige/40 text-[11px] uppercase tracking-wider text-charcoal/60">
              <tr>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Booking</th>
                <th className="px-4 py-3.5">Type</th>
                <th className="px-4 py-3.5">Method</th>
                <th className="px-4 py-3.5">Amount</th>
                <th className="px-4 py-3.5">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/10">
              {history.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3.5">{String(p.paymentDate).slice(0, 10)}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium">{p.bookingCode}</p>
                    <p className="text-xs text-charcoal/55">{p.eventType}</p>
                  </td>
                  <td className="px-4 py-3.5 uppercase text-xs">{p.paymentType}</td>
                  <td className="px-4 py-3.5 uppercase text-xs">
                    {p.paymentMethod.replace('_', ' ')}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-emerald-700">
                    ₹{p.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-charcoal/60">
                    {p.referenceNumber || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
