import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { formatINR } from '../services/constants';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';

export function ClientPayments() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/client/payments')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading payment history" />;

  const sum = data?.summary || { total_cost: 0, total_advance: 0, total_paid: 0, remaining_amount: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-medium text-dark">My Payments</h2>
        <p className="text-sm text-charcoal/65">Summary of your total event cost, advances, completed payments, and balance due.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-elegant p-5">
          <p className="text-xs uppercase tracking-[0.15em] text-charcoal/60">Total Event Cost</p>
          <p className="mt-2 font-serif text-3xl text-dark">{formatINR(sum.total_cost)}</p>
        </div>
        <div className="card-elegant p-5">
          <p className="text-xs uppercase tracking-[0.15em] text-charcoal/60">Advance Recorded</p>
          <p className="mt-2 font-serif text-3xl text-gold-dark">{formatINR(sum.total_advance)}</p>
        </div>
        <div className="card-elegant p-5">
          <p className="text-xs uppercase tracking-[0.15em] text-charcoal/60">Total Paid</p>
          <p className="mt-2 font-serif text-3xl text-emerald-700">{formatINR(sum.total_paid)}</p>
        </div>
        <div className="card-elegant p-5">
          <p className="text-xs uppercase tracking-[0.15em] text-charcoal/60">Pending Balance</p>
          <p className="mt-2 font-serif text-3xl text-rose-700">{formatINR(sum.remaining_amount)}</p>
        </div>
      </div>

      {!data?.history?.length ? (
        <EmptyState title="No Payment Transactions Yet" description="Your payment receipts recorded by the studio will appear here." />
      ) : (
        <div className="card-elegant overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-beige bg-ivory/70 text-[11px] uppercase tracking-[0.12em] text-charcoal/65">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Type / Method</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/70">
              {data.history.map((p: any) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 text-xs">{p.payment_date}</td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-mono text-gold-dark">{p.booking_code}</p>
                    <p className="text-charcoal/70">{p.event_type}</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-emerald-700">{formatINR(p.amount)}</td>
                  <td className="px-4 py-3 text-xs capitalize">{p.payment_type} • {p.payment_method.replace('_', ' ')}</td>
                  <td className="px-4 py-3 font-mono text-xs text-charcoal/65">{p.transaction_reference || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.payment_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
