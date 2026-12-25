import { useEffect, useState } from 'react';
import { Plus, Search, KeyRound, Eye, Trash2, X } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatINR } from '../services/constants';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';

export function AdminClients() {
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [credModal, setCredModal] = useState<any>(null);
  const [detailModal, setDetailModal] = useState<any>(null);
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    alternate_phone: '',
    address: '',
    city: '',
    country: 'India',
    notes: '',
    create_login: true,
    password: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const q = search ? `?search=${encodeURIComponent(search)}` : '';
      const data = await apiRequest<any[]>(`/admin/clients${q}`);
      setClients(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/admin/clients', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          password: form.create_login ? form.password : null,
        }),
      });
      setShowCreate(false);
      setForm({ full_name: '', email: '', phone: '', alternate_phone: '', address: '', city: '', country: 'India', notes: '', create_login: true, password: '' });
      setNotice('Client account created successfully.');
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!credModal) return;
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ message: string }>(`/admin/clients/${credModal.id}/credentials`, {
        method: 'POST',
        body: JSON.stringify({ new_password: newPassword }),
      });
      setNotice(res.message);
      setCredModal(null);
      setNewPassword('');
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const viewDetail = async (id: number) => {
    const d = await apiRequest(`/admin/clients/${id}`);
    setDetailModal(d);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete or deactivate this client?')) return;
    try {
      const res = await apiRequest<{ message: string }>(`/admin/clients/${id}`, { method: 'DELETE' });
      setNotice(res.message);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-medium text-dark">Client Management</h2>
          <p className="text-sm text-charcoal/65">Add clients, issue portal credentials, reset passwords, and inspect histories.</p>
        </div>
        <button type="button" onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Client
        </button>
      </div>

      {error && <div className="rounded-sm border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}
      {notice && <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{notice}</div>}

      <div className="card-elegant flex gap-3 p-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
          <input
            type="text"
            placeholder="Search by name, email, phone, or city..."
            className="input-field pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
          />
        </div>
        <button type="button" onClick={load} className="btn-secondary">Search</button>
      </div>

      {loading ? (
        <LoadingState message="Loading clients" />
      ) : clients.length === 0 ? (
        <EmptyState
          title="No Clients Yet"
          description="Add your first client to manage their bookings, private albums, and payments."
          action={<button type="button" onClick={() => setShowCreate(true)} className="btn-primary">Add First Client</button>}
        />
      ) : (
        <div className="card-elegant overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-beige bg-ivory/70 text-[11px] uppercase tracking-[0.12em] text-charcoal/65">
              <tr>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Portal Login</th>
                <th className="px-4 py-3">Bookings / Albums</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/70">
              {clients.map((c) => (
                <tr key={c.id} className="hover:bg-ivory/40">
                  <td className="px-4 py-3">
                    <p className="font-medium text-dark">{c.full_name}</p>
                    <p className="font-mono text-[11px] text-gold-dark">{c.client_code}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p>{c.phone}</p>
                    <p className="text-charcoal/60">{c.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-charcoal/75">
                    {[c.city, c.country].filter(Boolean).join(', ') || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.has_login && c.is_active ? 'active' : 'inactive'} label={c.has_login ? 'Enabled' : 'No Login'} />
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {c.bookings_count} booking(s) • {c.albums_count} album(s)
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => viewDetail(c.id)} className="btn-ghost !p-2" title="View History">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => { setCredModal(c); setNewPassword(''); }} className="btn-ghost !p-2 text-gold-dark" title="Set / Reset Login Password">
                        <KeyRound className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => handleDelete(c.id)} className="btn-ghost !p-2 text-rose-700" title="Delete / Deactivate">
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

      {/* Create Client Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/60 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-sm bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-beige pb-3">
              <h3 className="font-serif text-2xl text-dark">Add New Client</h3>
              <button type="button" onClick={() => setShowCreate(false)}><X className="h-5 w-5 text-charcoal/60" /></button>
            </div>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label-field">Full Name *</label>
                <input required className="input-field" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Email *</label>
                <input type="email" required className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Phone *</label>
                <input required className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label className="label-field">City</label>
                <input className="input-field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Country</label>
                <select className="input-field" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}>
                  <option>India</option>
                  <option>Canada</option>
                  <option>United Kingdom</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label-field">Address</label>
                <input className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="sm:col-span-2 rounded-sm border border-beige bg-ivory/60 p-3">
                <label className="flex items-center gap-2 text-xs font-medium text-dark">
                  <input type="checkbox" checked={form.create_login} onChange={(e) => setForm({ ...form, create_login: e.target.checked })} />
                  Create Client Portal Login Credentials Now
                </label>
                {form.create_login && (
                  <div className="mt-3">
                    <label className="label-field">Initial Password (min 8 chars) *</label>
                    <input type="password" required minLength={8} className="input-field" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                  </div>
                )}
              </div>
              <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Create Client</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Set/Reset Credentials Modal */}
      {credModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/60 p-4">
          <div className="w-full max-w-md rounded-sm bg-white p-6 shadow-xl">
            <h3 className="font-serif text-2xl text-dark">Client Login Credentials</h3>
            <p className="mt-1 text-xs text-charcoal/65">{credModal.full_name} ({credModal.email})</p>
            <form onSubmit={handleSetPassword} className="mt-4 space-y-4">
              <div>
                <label className="label-field">New Password (min 8 chars)</label>
                <input type="password" required minLength={8} className="input-field" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setCredModal(null)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Password</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Client History Detail Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/60 p-4">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-sm bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-beige pb-3">
              <div>
                <h3 className="font-serif text-2xl text-dark">{detailModal.full_name}</h3>
                <p className="text-xs text-charcoal/60">{detailModal.email} • {detailModal.phone}</p>
              </div>
              <button type="button" onClick={() => setDetailModal(null)}><X className="h-5 w-5" /></button>
            </div>
            <div className="mt-5 space-y-5 text-sm">
              <div>
                <h4 className="font-serif text-lg font-medium text-dark">Bookings ({detailModal.bookings.length})</h4>
                {detailModal.bookings.length === 0 ? <p className="text-xs text-charcoal/50">No bookings recorded.</p> : (
                  <ul className="mt-2 space-y-2">
                    {detailModal.bookings.map((b: any) => (
                      <li key={b.id} className="flex justify-between rounded-sm border border-beige p-2.5 text-xs">
                        <span><strong>{b.event_type}</strong> • {b.event_date}</span>
                        <span>{formatINR(b.paid_amount)} / {formatINR(b.total_amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h4 className="font-serif text-lg font-medium text-dark">Albums ({detailModal.albums.length})</h4>
                {detailModal.albums.length === 0 ? <p className="text-xs text-charcoal/50">No albums created.</p> : (
                  <ul className="mt-2 space-y-2">
                    {detailModal.albums.map((a: any) => (
                      <li key={a.id} className="flex justify-between rounded-sm border border-beige p-2.5 text-xs">
                        <span>{a.title} ({a.media_count} files)</span>
                        <StatusBadge status={a.is_published ? 'published' : 'draft'} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
