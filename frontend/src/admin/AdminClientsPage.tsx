import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, KeyRound, Pencil, Trash2, Search } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { LoadingState, Modal, EmptyState, StatusBadge } from '../components/ui/Common';

interface ClientRow {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  alternatePhone?: string | null;
  city?: string | null;
  country?: string | null;
  address?: string | null;
  notes?: string | null;
  isActive: boolean;
  hasLogin: boolean;
  bookingCount: number;
  albumCount: number;
  pendingBalance: number;
}

export function AdminClientsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClientRow | null>(null);
  const [credClient, setCredClient] = useState<ClientRow | null>(null);
  const [credPassword, setCredPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    city: '',
    country: 'India',
    address: '',
    notes: '',
    password: '',
  });

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ['admin-clients', search],
    queryFn: async () => {
      const qs = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await api.get<{ success: boolean; data: ClientRow[] }>(`/clients${qs}`);
      return res.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        return api.patch(`/clients/${editing.id}`, {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          city: form.city || null,
          country: form.country || 'India',
          address: form.address || null,
          notes: form.notes || null,
        });
      }
      return api.post('/clients', {
        ...form,
        password: form.password ? form.password : undefined,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-clients'] });
      qc.invalidateQueries({ queryKey: ['admin-clients-options'] });
      setModalOpen(false);
      setEditing(null);
      setError(null);
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  const credMutation = useMutation({
    mutationFn: () =>
      api.post(`/clients/${credClient!.id}/credentials`, {
        email: credClient!.email,
        password: credPassword,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-clients'] });
      setCredClient(null);
      setCredPassword('');
      setError(null);
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/clients/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-clients'] }),
    onError: (err) => alert(getApiErrorMessage(err)),
  });

  const openCreate = () => {
    setEditing(null);
    setError(null);
    setForm({
      fullName: '',
      email: '',
      phone: '',
      city: '',
      country: 'India',
      address: '',
      notes: '',
      password: '',
    });
    setModalOpen(true);
  };

  const openEdit = (c: ClientRow) => {
    setEditing(c);
    setError(null);
    setForm({
      fullName: c.fullName,
      email: c.email,
      phone: c.phone,
      city: c.city || '',
      country: c.country || 'India',
      address: c.address || '',
      notes: c.notes || '',
      password: '',
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl text-charcoal">Client Management</h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Manage client profiles and provision private portal login credentials.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary text-xs uppercase tracking-wider">
          <Plus className="h-4 w-4" />
          Add Client
        </button>
      </div>

      <div className="card-surface p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clients by name, email, phone, or city..."
            className="input-field pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <LoadingState label="Loading clients..." />
      ) : clients.length === 0 ? (
        <EmptyState
          title="No clients yet"
          description="Add your first client to start managing bookings, albums, and payments."
        />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 bg-beige/40 text-[11px] uppercase tracking-wider text-charcoal/60">
              <tr>
                <th className="px-4 py-3.5">Client</th>
                <th className="px-4 py-3.5">Contact</th>
                <th className="px-4 py-3.5">Location</th>
                <th className="px-4 py-3.5">Portal</th>
                <th className="px-4 py-3.5">Bookings</th>
                <th className="px-4 py-3.5">Balance</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/10">
              {clients.map((c) => (
                <tr key={c.id} className="hover:bg-ivory/60">
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-charcoal">{c.fullName}</p>
                    <p className="text-xs text-charcoal/55">{c.albumCount} albums</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-charcoal">{c.phone}</p>
                    <p className="text-xs text-charcoal/55">{c.email}</p>
                  </td>
                  <td className="px-4 py-3.5 text-charcoal/75">
                    {[c.city, c.country].filter(Boolean).join(', ') || '—'}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={c.hasLogin ? (c.isActive ? 'confirmed' : 'archived') : 'pending'} />
                  </td>
                  <td className="px-4 py-3.5">{c.bookingCount}</td>
                  <td className="px-4 py-3.5 font-medium">
                    ₹{c.pendingBalance.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setCredClient(c);
                          setCredPassword('');
                        }}
                        className="rounded-sm border border-charcoal/15 p-1.5 text-charcoal/70 hover:border-gold hover:text-gold"
                        title="Set / reset portal password"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="rounded-sm border border-charcoal/15 p-1.5 text-charcoal/70 hover:border-gold hover:text-gold"
                        title="Edit client"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Delete client "${c.fullName}"?`)) {
                            deleteMutation.mutate(c.id);
                          }
                        }}
                        className="rounded-sm border border-charcoal/15 p-1.5 text-charcoal/70 hover:border-red-400 hover:text-red-600"
                        title="Delete client"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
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
        title={editing ? 'Edit Client' : 'Add New Client'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          {error && (
            <div className="rounded-sm border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Full Name *</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Phone *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field"
              />
            </div>
            {!editing && (
              <div>
                <label className="label-field">Portal Password (Optional, min 8 chars)</label>
                <input
                  type="password"
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Leave blank to set later"
                  className="input-field"
                />
              </div>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">City</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Country</label>
              <select
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="input-field"
              >
                <option value="India">India</option>
                <option value="Canada">Canada</option>
                <option value="United Kingdom">United Kingdom</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label-field">Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-field">Internal Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-outline py-2">
              Cancel
            </button>
            <button type="submit" disabled={saveMutation.isPending} className="btn-primary py-2">
              {saveMutation.isPending ? 'Saving...' : 'Save Client'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(credClient)}
        onClose={() => setCredClient(null)}
        title={`Portal Login — ${credClient?.fullName || ''}`}
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            credMutation.mutate();
          }}
          className="space-y-4"
        >
          {error && (
            <div className="rounded-sm border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}
          <p className="text-xs text-charcoal/70">
            Login email: <strong>{credClient?.email}</strong>. Setting a new password activates
            their client portal access immediately.
          </p>
          <div>
            <label className="label-field">New Password (min 8 chars) *</label>
            <input
              type="password"
              required
              minLength={8}
              value={credPassword}
              onChange={(e) => setCredPassword(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setCredClient(null)} className="btn-outline py-2">
              Cancel
            </button>
            <button type="submit" disabled={credMutation.isPending} className="btn-primary py-2">
              Save Password
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
