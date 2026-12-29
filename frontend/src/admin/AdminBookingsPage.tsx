import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Pencil, Ban } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { SERVICE_NAMES } from '../config/business';
import { LoadingState, Modal, StatusBadge, EmptyState } from '../components/ui/Common';

interface BookingRow {
  id: string;
  bookingCode: string;
  clientId: string;
  clientName: string;
  contactNumber: string;
  email: string;
  eventType: string;
  eventDate: string;
  eventTime?: string | null;
  eventLocation: string;
  totalAmount: number;
  advanceAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: string;
  bookingStatus: string;
  specialInstructions?: string | null;
}

export function AdminBookingsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BookingRow | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    clientId: '',
    eventType: 'Wedding Photography',
    eventDate: '',
    eventTime: '',
    eventLocation: '',
    totalAmount: '',
    advanceAmount: '0',
    paymentMethod: 'cash',
    bookingStatus: 'confirmed',
    specialInstructions: '',
  });

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['admin-bookings', search, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const res = await api.get<{ success: boolean; data: BookingRow[] }>(
        `/bookings?${params.toString()}`
      );
      return res.data.data;
    },
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['admin-clients-options'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: Array<{ id: string; fullName: string; phone: string }>;
      }>('/clients');
      return res.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        return api.patch(`/bookings/${editing.id}`, {
          eventType: form.eventType,
          eventDate: form.eventDate,
          eventTime: form.eventTime || null,
          eventLocation: form.eventLocation,
          totalAmount: Number(form.totalAmount),
          advanceAmount: Number(form.advanceAmount),
          bookingStatus: form.bookingStatus,
          specialInstructions: form.specialInstructions || null,
        });
      }
      return api.post('/bookings', {
        ...form,
        totalAmount: Number(form.totalAmount),
        advanceAmount: Number(form.advanceAmount),
        eventTime: form.eventTime || null,
        specialInstructions: form.specialInstructions || null,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-bookings'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setModalOpen(false);
      setEditing(null);
      setFormError(null);
    },
    onError: (err) => setFormError(getApiErrorMessage(err)),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/bookings/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-bookings'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setForm({
      clientId: clients[0]?.id || '',
      eventType: 'Wedding Photography',
      eventDate: new Date().toISOString().slice(0, 10),
      eventTime: '',
      eventLocation: '',
      totalAmount: '',
      advanceAmount: '0',
      paymentMethod: 'cash',
      bookingStatus: 'confirmed',
      specialInstructions: '',
    });
    setModalOpen(true);
  };

  const openEdit = (b: BookingRow) => {
    setEditing(b);
    setFormError(null);
    setForm({
      clientId: b.clientId,
      eventType: b.eventType,
      eventDate: String(b.eventDate).slice(0, 10),
      eventTime: b.eventTime || '',
      eventLocation: b.eventLocation,
      totalAmount: String(b.totalAmount),
      advanceAmount: String(b.advanceAmount),
      paymentMethod: 'cash',
      bookingStatus: b.bookingStatus,
      specialInstructions: b.specialInstructions || '',
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl text-charcoal">Booking Management</h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Create, track, confirm, and manage client bookings with automatic balance calculation.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary text-xs uppercase tracking-wider">
          <Plus className="h-4 w-4" />
          New Booking
        </button>
      </div>

      <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by booking ID, client, event, or location..."
            className="input-field pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field sm:w-48"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {isLoading ? (
        <LoadingState label="Loading bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings found"
          description="Create a client first if needed, then click New Booking to record your first event."
        />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 bg-beige/40 text-[11px] uppercase tracking-wider text-charcoal/60">
              <tr>
                <th className="px-4 py-3.5">ID</th>
                <th className="px-4 py-3.5">Client</th>
                <th className="px-4 py-3.5">Event</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Paid</th>
                <th className="px-4 py-3.5">Remaining</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/10">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-ivory/60">
                  <td className="px-4 py-3.5 font-medium text-charcoal">{b.bookingCode}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-charcoal">{b.clientName}</p>
                    <p className="text-xs text-charcoal/55">{b.contactNumber}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-charcoal">{b.eventType}</p>
                    <p className="max-w-[200px] truncate text-xs text-charcoal/55">
                      {b.eventLocation}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-charcoal/80">
                    {String(b.eventDate).slice(0, 10)}
                  </td>
                  <td className="px-4 py-3.5">₹{b.totalAmount.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3.5 text-emerald-700">
                    ₹{b.paidAmount.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-charcoal">
                    ₹{b.remainingAmount.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-col items-start gap-1">
                      <StatusBadge status={b.bookingStatus} />
                      <StatusBadge status={b.paymentStatus} />
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(b)}
                        className="rounded-sm border border-charcoal/15 p-1.5 text-charcoal/70 hover:border-gold hover:text-gold"
                        title="Edit booking"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {b.bookingStatus !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Cancel booking ${b.bookingCode}?`)) {
                              cancelMutation.mutate(b.id);
                            }
                          }}
                          className="rounded-sm border border-charcoal/15 p-1.5 text-charcoal/70 hover:border-red-400 hover:text-red-600"
                          title="Cancel booking"
                        >
                          <Ban className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Booking ${editing.bookingCode}` : 'Create New Booking'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          {formError && (
            <div className="rounded-sm border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {formError}
            </div>
          )}

          {!editing && (
            <div>
              <label className="label-field">Client *</label>
              <select
                required
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                className="input-field"
              >
                <option value="">Select a client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.phone})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Event Type *</label>
              <select
                value={form.eventType}
                onChange={(e) => setForm({ ...form, eventType: e.target.value })}
                className="input-field"
              >
                {SERVICE_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-field">Booking Status</label>
              <select
                value={form.bookingStatus}
                onChange={(e) => setForm({ ...form, bookingStatus: e.target.value })}
                className="input-field"
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Event Date *</label>
              <input
                type="date"
                required
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Event Time</label>
              <input
                type="text"
                value={form.eventTime}
                onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
                placeholder="e.g. 09:00 AM"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-field">Event Location *</label>
            <input
              type="text"
              required
              value={form.eventLocation}
              onChange={(e) => setForm({ ...form, eventLocation: e.target.value })}
              placeholder="Venue / City / Country"
              className="input-field"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-field">Total Amount (₹) *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={form.totalAmount}
                onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Advance Amount (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.advanceAmount}
                onChange={(e) => setForm({ ...form, advanceAmount: e.target.value })}
                className="input-field"
              />
            </div>
            {!editing && (
              <div>
                <label className="label-field">Payment Method</label>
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
            )}
          </div>

          <div>
            <label className="label-field">Special Instructions</label>
            <textarea
              rows={3}
              value={form.specialInstructions}
              onChange={(e) => setForm({ ...form, specialInstructions: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-outline py-2">
              Cancel
            </button>
            <button type="submit" disabled={saveMutation.isPending} className="btn-primary py-2">
              {saveMutation.isPending ? 'Saving...' : 'Save Booking'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
