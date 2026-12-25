import { useEffect, useState } from 'react';
import { Plus, Search, Trash2, Edit2, X, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatINR, OFFICIAL_SERVICES_LIST } from '../services/constants';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';

export function AdminBookings() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [team, setTeam] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState('');

  const emptyForm = {
    client_id: '',
    event_type: 'Wedding Photography',
    event_date: '',
    event_time: '',
    end_date: '',
    event_location: '',
    total_amount: '0',
    advance_amount: '0',
    advance_payment_method: 'upi',
    booking_status: 'pending',
    special_instructions: '',
    selected_services: [] as string[],
    assigned_team_member_ids: [] as number[],
  };
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (dateFrom) params.set('date_from', dateFrom);
      if (dateTo) params.set('date_to', dateTo);
      const [b, c, t] = await Promise.all([
        apiRequest<any[]>(`/admin/bookings?${params.toString()}`),
        apiRequest<any[]>('/admin/clients'),
        apiRequest<any[]>('/admin/team'),
      ]);
      setBookings(b);
      setClients(c);
      setTeam(t);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter, dateFrom, dateTo]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setWarnings([]);
    setShowModal(true);
  };

  const openEdit = (b: any) => {
    setEditingId(b.id);
    setForm({
      client_id: String(b.client_id),
      event_type: b.event_type,
      event_date: b.event_date,
      event_time: b.event_time || '',
      end_date: b.end_date || '',
      event_location: b.event_location,
      total_amount: String(b.total_amount),
      advance_amount: String(b.advance_amount),
      advance_payment_method: 'upi',
      booking_status: b.booking_status,
      special_instructions: b.special_instructions || '',
      selected_services: (b.services || []).map((s: any) => s.service_name),
      assigned_team_member_ids: (b.assignments || []).map((a: any) => a.team_member_id),
    });
    setError('');
    setShowModal(true);
  };

  const toggleService = (name: string) => {
    setForm((prev) => ({
      ...prev,
      selected_services: prev.selected_services.includes(name)
        ? prev.selected_services.filter((s) => s !== name)
        : [...prev.selected_services, name],
    }));
  };

  const toggleTeam = (id: number) => {
    setForm((prev) => ({
      ...prev,
      assigned_team_member_ids: prev.assigned_team_member_ids.includes(id)
        ? prev.assigned_team_member_ids.filter((m) => m !== id)
        : [...prev.assigned_team_member_ids, id],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.client_id) {
      setError('Please select a client (or create one first in Client Management).');
      return;
    }

    const payload: any = {
      client_id: Number(form.client_id),
      event_type: form.event_type,
      event_date: form.event_date,
      event_time: form.event_time || null,
      end_date: form.end_date || null,
      event_location: form.event_location,
      total_amount: Number(form.total_amount || 0),
      advance_amount: Number(form.advance_amount || 0),
      booking_status: form.booking_status,
      special_instructions: form.special_instructions,
      services: form.selected_services.map((name) => ({ service_name: name, quantity: 1, unit_price: 0 })),
    };

    try {
      if (editingId) {
        await apiRequest(`/admin/bookings/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        payload.advance_payment_method = form.advance_payment_method;
        payload.assigned_team_member_ids = form.assigned_team_member_ids;
        const created = await apiRequest('/admin/bookings', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (created.warnings?.length) setWarnings(created.warnings);
      }
      setShowModal(false);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete or cancel this booking?')) return;
    try {
      await apiRequest(`/admin/bookings/${id}`, { method: 'DELETE' });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (id: number, status: string) => {
    await apiRequest(`/admin/bookings/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ booking_status: status }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-medium text-dark">Booking Management</h2>
          <p className="text-sm text-charcoal/65">Create, confirm, filter, and assign team members to client bookings.</p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" /> New Booking
        </button>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-sm border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-medium">Double-Booking Warning</p>
              <ul className="mt-1 list-disc pl-5 text-xs">
                {warnings.map((w, idx) => <li key={idx}>{w}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-sm border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="card-elegant grid gap-3 p-4 md:grid-cols-5">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
          <input
            type="text"
            placeholder="Search booking ID, client, location..."
            className="input-field pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
          />
        </div>
        <select
          className="input-field"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <input type="date" className="input-field" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        <input type="date" className="input-field" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
      </div>

      {loading ? (
        <LoadingState message="Loading bookings" />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No Bookings Found"
          description="Click 'New Booking' to record a client event booking."
          action={<button type="button" onClick={openCreate} className="btn-primary">Create First Booking</button>}
        />
      ) : (
        <div className="card-elegant overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-beige bg-ivory/70 text-[11px] uppercase tracking-[0.12em] text-charcoal/65">
              <tr>
                <th className="px-4 py-3">Booking / Client</th>
                <th className="px-4 py-3">Event & Location</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Financials</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/70">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-ivory/40">
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-medium text-gold-dark">{b.booking_code}</p>
                    <p className="font-medium text-dark">{b.client_name}</p>
                    <p className="text-xs text-charcoal/60">{b.client_phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-dark">{b.event_type}</p>
                    <p className="text-xs text-charcoal/60">{b.event_location}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-charcoal/80">
                    <p>{b.event_date}</p>
                    {b.event_time && <p className="text-charcoal/55">{b.event_time}</p>}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p>Total: <span className="font-medium">{formatINR(b.total_amount)}</span></p>
                    <p className="text-emerald-700">Paid: {formatINR(b.paid_amount)}</p>
                    <p className="text-rose-700">Due: {formatINR(b.remaining_amount)}</p>
                    <div className="mt-1"><StatusBadge status={b.payment_status} /></div>
                  </td>
                  <td className="px-4 py-3 text-xs text-charcoal/75">
                    {b.assignments?.length
                      ? b.assignments.map((a: any) => a.team_member_name).join(', ')
                      : <span className="text-charcoal/40">Unassigned</span>}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={b.booking_status}
                      onChange={(e) => handleStatusChange(b.id, e.target.value)}
                      className="rounded-sm border border-beige bg-white px-2 py-1 text-xs capitalize"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => openEdit(b)} className="btn-ghost !p-2" title="Edit">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => handleDelete(b.id)} className="btn-ghost !p-2 text-rose-700" title="Delete/Cancel">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/60 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-sm bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between border-b border-beige pb-3">
              <h3 className="font-serif text-2xl font-medium text-dark">
                {editingId ? 'Edit Booking' : 'Create New Booking'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="h-5 w-5 text-charcoal/60" />
              </button>
            </div>
            <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">Client *</label>
                <select
                  required
                  className="input-field"
                  value={form.client_id}
                  onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                >
                  <option value="">Select client...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.full_name} ({c.phone})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-field">Event Type *</label>
                <select
                  className="input-field"
                  value={form.event_type}
                  onChange={(e) => setForm({ ...form, event_type: e.target.value })}
                >
                  {OFFICIAL_SERVICES_LIST.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label-field">Event Date *</label>
                <input type="date" required className="input-field" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Event Time</label>
                <input type="text" className="input-field" placeholder="e.g. 10:00 AM" value={form.event_time} onChange={(e) => setForm({ ...form, event_time: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="label-field">Event Location *</label>
                <input type="text" required className="input-field" placeholder="Venue, City, Country" value={form.event_location} onChange={(e) => setForm({ ...form, event_location: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Total Amount (INR)</label>
                <input type="number" min="0" step="0.01" className="input-field" value={form.total_amount} onChange={(e) => setForm({ ...form, total_amount: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Advance Amount (INR)</label>
                <input type="number" min="0" step="0.01" className="input-field" value={form.advance_amount} onChange={(e) => setForm({ ...form, advance_amount: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Booking Status</label>
                <select className="input-field" value={form.booking_status} onChange={(e) => setForm({ ...form, booking_status: e.target.value })}>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              {!editingId && (
                <div>
                  <label className="label-field">Advance Payment Method</label>
                  <select className="input-field" value={form.advance_payment_method} onChange={(e) => setForm({ ...form, advance_payment_method: e.target.value })}>
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="label-field">Selected Services</label>
                <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto rounded-sm border border-beige p-3">
                  {OFFICIAL_SERVICES_LIST.map((svc) => (
                    <button
                      key={svc}
                      type="button"
                      onClick={() => toggleService(svc)}
                      className={`rounded-sm border px-2.5 py-1 text-xs transition ${
                        form.selected_services.includes(svc)
                          ? 'border-dark bg-dark text-ivory'
                          : 'border-beige bg-ivory text-charcoal/80'
                      }`}
                    >
                      {svc}
                    </button>
                  ))}
                </div>
              </div>

              {!editingId && team.length > 0 && (
                <div className="sm:col-span-2">
                  <label className="label-field">Assign Team Members</label>
                  <div className="flex flex-wrap gap-2 rounded-sm border border-beige p-3">
                    {team.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleTeam(m.id)}
                        className={`rounded-sm border px-2.5 py-1 text-xs transition ${
                          form.assigned_team_member_ids.includes(m.id)
                            ? 'border-gold bg-gold text-white'
                            : 'border-beige bg-ivory text-charcoal/80'
                        }`}
                      >
                        {m.full_name} ({m.role})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="label-field">Special Instructions</label>
                <textarea rows={3} className="input-field" value={form.special_instructions} onChange={(e) => setForm({ ...form, special_instructions: e.target.value })} />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">{editingId ? 'Save Changes' : 'Create Booking'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
