import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { LoadingState, Modal, StatusBadge, EmptyState } from '../components/ui/Common';

export function AdminPaymentsPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    bookingId: '',
    amount: '',
    paymentType: 'partial',
    paymentMethod: 'upi',
    paymentDate: new Date().toISOString().slice(0, 10),
    referenceNumber: '',
    notes: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: {
          summary: { totalBilled: number; totalCollected: number; totalOutstanding: number };
          payments: Array<{
            id: string;
            amount: number;
            paymentType: string;
            paymentMethod: string;
            paymentDate: string;
            referenceNumber?: string | null;
            notes?: string | null;
            bookingCode: string;
            clientName: string;
          }>;
          outstandingBookings: Array<{
            id: string;
            bookingCode: string;
            clientName: string;
            eventType: string;
            remainingAmount: number;
            paymentStatus: string;
          }>;
        };
      }>('/payments');
      return res.data.data;
    },
  });

  const recordMutation = useMutation({
    mutationFn: () =>
      api.post('/payments', {
        ...form,
        amount: Number(form.amount),
        referenceNumber: form.referenceNumber || null,
        notes: form.notes || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-payments'] });
      qc.invalidateQueries({ queryKey: ['admin-bookings'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setModalOpen(false);
      setError(null);
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/payments/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-payments'] });
      qc.invalidateQueries({ queryKey: ['admin-bookings'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
  });

  if (isLoading || !data) return <LoadingState label="Loading payment records..." />;
  const { summary, payments, outstandingBookings } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl text-charcoal">Payment Management</h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Track Cash, UPI, Bank Transfer, and Other payments with real-time balances.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setForm({
              ...form,
              bookingId: outstandingBookings[0]?.id || '',
              amount: '',
            });
            setModalOpen(true);
          }}
          className="btn-primary text-xs uppercase tracking-wider"
        >
          <Plus className="h-4 w-4" />
          Record Payment
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-surface p-6">
          <p className="text-xs uppercase tracking-wider text-charcoal/55">Total Billed</p>
          <p className="mt-2 font-serif text-3xl text-charcoal">
            ₹{summary.totalBilled.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="card-surface p-6">
          <p className="text-xs uppercase tracking-wider text-charcoal/55">Total Collected</p>
          <p className="mt-2 font-serif text-3xl text-emerald-700">
            ₹{summary.totalCollected.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="card-surface p-6">
          <p className="text-xs uppercase tracking-wider text-charcoal/55">Outstanding Balance</p>
          <p className="mt-2 font-serif text-3xl text-gold-dark">
            ₹{summary.totalOutstanding.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {payments.length === 0 ? (
        <EmptyState
          title="No payment transactions yet"
          description="Record advance, partial, or final payments against any booking."
        />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 bg-beige/40 text-[11px] uppercase tracking-wider text-charcoal/60">
              <tr>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Booking</th>
                <th className="px-4 py-3.5">Client</th>
                <th className="px-4 py-3.5">Type</th>
                <th className="px-4 py-3.5">Method</th>
                <th className="px-4 py-3.5">Amount</th>
                <th className="px-4 py-3.5">Reference</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/10">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3.5">{String(p.paymentDate).slice(0, 10)}</td>
                  <td className="px-4 py-3.5 font-medium">{p.bookingCode}</td>
                  <td className="px-4 py-3.5">{p.clientName}</td>
                  <td className="px-4 py-3.5 uppercase text-xs">{p.paymentType}</td>
                  <td className="px-4 py-3.5 uppercase text-xs">{p.paymentMethod.replace('_', ' ')}</td>
                  <td className="px-4 py-3.5 font-medium text-emerald-700">
                    ₹{p.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-charcoal/60">
                    {p.referenceNumber || '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Delete this payment and recalculate balance?')) {
                          deleteMutation.mutate(p.id);
                        }
                      }}
                      className="rounded-sm border border-charcoal/15 p-1.5 text-charcoal/65 hover:border-red-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {outstandingBookings.length > 0 && (
        <div className="card-surface p-6">
          <h2 className="mb-4 font-serif text-xl text-charcoal">Outstanding Balances</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {outstandingBookings.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-sm border border-charcoal/10 bg-ivory/60 p-4"
              >
                <div>
                  <p className="font-medium text-charcoal">{b.clientName}</p>
                  <p className="text-xs text-charcoal/60">
                    {b.bookingCode} · {b.eventType}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-charcoal">
                    ₹{b.remainingAmount.toLocaleString('en-IN')}
                  </p>
                  <StatusBadge status={b.paymentStatus} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Payment">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            recordMutation.mutate();
          }}
          className="space-y-4"
        >
          {error && (
            <div className="rounded-sm border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="label-field">Booking *</label>
            <select
              required
              value={form.bookingId}
              onChange={(e) => setForm({ ...form, bookingId: e.target.value })}
              className="input-field"
            >
              <option value="">Select booking with balance</option>
              {outstandingBookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bookingCode} — {b.clientName} (Due: ₹{b.remainingAmount.toLocaleString('en-IN')})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Amount (₹) *</label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Payment Date</label>
              <input
                type="date"
                value={form.paymentDate}
                onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Type</label>
              <select
                value={form.paymentType}
                onChange={(e) => setForm({ ...form, paymentType: e.target.value })}
                className="input-field"
              >
                <option value="advance">Advance</option>
                <option value="partial">Partial</option>
                <option value="final">Final</option>
              </select>
            </div>
            <div>
              <label className="label-field">Method</label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                className="input-field"
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label-field">Reference / Transaction Note</label>
            <input
              value={form.referenceNumber}
              onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-outline py-2">
              Cancel
            </button>
            <button type="submit" disabled={recordMutation.isPending} className="btn-primary py-2">
              Save Payment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
