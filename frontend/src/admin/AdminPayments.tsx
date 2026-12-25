import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatINR } from '../services/constants';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';

export function AdminPayments() {
  const [payments, setPayments] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    booking_id: '',
    amount: '',
    payment_type: 'partial',
    payment_method: 'upi',
    payment_date: new Date().toISOString().slice(0, 10),
    transaction_reference: '',
    payment_status: 'completed',
    notes: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [p, b] = await Promise.all([
        apiRequest<any[]>('/admin/payments'),
        apiRequest<any[]>('/admin/bookings'),
      ]);
      setPayments(p);
      setBookings(b);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/admin/payments', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          booking_id: Number(form.booking_id),
          amount: Number(form.amount),
        }),
      });
      setShowModal(false);
      setForm({ ...form, amount: '', transaction_reference: '', notes: '' });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this payment record? Booking balance will recalculate automatically.')) return;
    await apiRequest(`/admin/payments/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-medium text-dark">Payment Management</h2>
          <p className="text-sm text-charcoal/65">Record advance, partial, and final payments via Cash, UPI, Bank Transfer, or Other.</p>
        </div>
        <button type="button" onClick={() => setShowModal(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Record Payment
        </button>
      </div>

      {error && <div className="rounded-sm border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

      {loading ? (
        <LoadingState message="Loading payments" />
      ) : payments.length === 0 ? (
        <EmptyState
          title="No Payment Records Yet"
          description="Record real advance, partial, or final payments linked to client bookings."
          action={<button type="button" onClick={() => setShowModal(true)} className="btn-primary">Record First Payment</button>}
        />
      ) : (
        <div className="card-elegant overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-beige bg-ivory/70 text-[11px] uppercase tracking-[0.12em] text-charcoal/65">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Client / Booking</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Type / Method</th>
                <th className="px-4 py-3">Reference / Notes</th>
                <th className="px-4 py-3">Balance Left</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/70">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-ivory/40">
                  <td className="px-4 py-3 text-xs">{p.payment_date}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-dark">{p.client_name}</p>
                    <p className="font-mono text-[11px] text-gold-dark">{p.booking_code}</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-emerald-700">{formatINR(p.amount)}</td>
                  <td className="px-4 py-3 text-xs capitalize">
                    <p>{p.payment_type}</p>
                    <p className="text-charcoal/60">{p.payment_method.replace('_', ' ')}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-charcoal/70">
                    {p.transaction_reference && <p className="font-mono">{p.transaction_reference}</p>}
                    {p.notes && <p>{p.notes}</p>}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className={p.remaining_amount > 0 ? 'text-rose-700' : 'text-emerald-700'}>
                      {formatINR(p.remaining_amount)}
                    </span>
                    <div className="mt-1"><StatusBadge status={p.payment_status} /></div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => handleDelete(p.id)} className="btn-ghost !p-2 text-rose-700">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/60 p-4">
          <div className="w-full max-w-lg rounded-sm bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-beige pb-3">
              <h3 className="font-serif text-2xl text-dark">Record Payment</h3>
              <button type="button" onClick={() => setShowModal(false)}><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="label-field">Booking *</label>
                <select required className="input-field" value={form.booking_id} onChange={(e) => setForm({ ...form, booking_id: e.target.value })}>
                  <option value="">Select booking...</option>
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.booking_code} — {b.client_name} (Due: {formatINR(b.remaining_amount)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-field">Amount (INR) *</label>
                  <input type="number" min="1" step="0.01" required className="input-field" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                </div>
                <div>
                  <label className="label-field">Payment Date *</label>
                  <input type="date" required className="input-field" value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} />
                </div>
                <div>
                  <label className="label-field">Payment Type</label>
                  <select className="input-field" value={form.payment_type} onChange={(e) => setForm({ ...form, payment_type: e.target.value })}>
                    <option value="advance">Advance</option>
                    <option value="partial">Partial</option>
                    <option value="final">Final</option>
                    <option value="refund">Refund</option>
                  </select>
                </div>
                <div>
                  <label className="label-field">Payment Method</label>
                  <select className="input-field" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label-field">Transaction Reference</label>
                <input className="input-field" placeholder="UPI Ref / UTR / Receipt #" value={form.transaction_reference} onChange={(e) => setForm({ ...form, transaction_reference: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Notes</label>
                <textarea rows={2} className="input-field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
