import { useEffect, useState } from 'react';
import { Plus, Trash2, X, Users, ShieldCheck, KeyRound } from 'lucide-react';
import { apiRequest } from '../services/api';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { StatusBadge } from '../components/StatusBadge';

export function AdminTeam() {
  const [tab, setTab] = useState<'staff' | 'admins'>('staff');
  const [members, setMembers] = useState<any[]>([]);
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [resetTarget, setResetTarget] = useState<any>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    role: 'Photographer',
    phone: '',
    email: '',
    specialization: '',
  });

  const [adminForm, setAdminForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [staffRes, adminRes] = await Promise.all([
        apiRequest<any[]>('/admin/team'),
        apiRequest<any[]>('/admin/admins'),
      ]);
      setMembers(staffRes);
      setAdmins(adminRes);
    } catch (err: any) {
      setError(err.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/admin/team', { method: 'POST', body: JSON.stringify(form) });
      setShowModal(false);
      setForm({ full_name: '', role: 'Photographer', phone: '', email: '', specialization: '' });
      flash('Team member added.');
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Remove this team member?')) return;
    await apiRequest(`/admin/team/${id}`, { method: 'DELETE' });
    load();
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/admin/admins', { method: 'POST', body: JSON.stringify(adminForm) });
      setShowAdminModal(false);
      setAdminForm({ full_name: '', email: '', phone: '', password: '' });
      flash('New admin account registered successfully.');
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleToggleAdmin = async (a: any) => {
    setError('');
    try {
      await apiRequest(`/admin/admins/${a.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: !a.is_active }),
      });
      flash(`Admin account ${!a.is_active ? 'activated' : 'deactivated'}.`);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleResetAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setError('');
    try {
      const res = await apiRequest<{ message: string }>(`/admin/admins/${resetTarget.id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ new_password: resetPassword }),
      });
      setResetTarget(null);
      setResetPassword('');
      flash(res.message);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-medium text-dark">Team & Admin Accounts</h2>
          <p className="text-sm text-charcoal/65">
            Manage studio staff assignments and register authorized Admin login accounts.
          </p>
        </div>
        {tab === 'staff' ? (
          <button type="button" onClick={() => setShowModal(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Team Member
          </button>
        ) : (
          <button type="button" onClick={() => setShowAdminModal(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Register New Admin
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-beige pb-3">
        <button
          type="button"
          onClick={() => setTab('staff')}
          className={`inline-flex items-center gap-2 rounded-sm border px-4 py-2 text-xs uppercase tracking-[0.14em] transition ${
            tab === 'staff' ? 'border-dark bg-dark text-ivory' : 'border-beige bg-white text-charcoal/75 hover:border-gold'
          }`}
        >
          <Users className="h-3.5 w-3.5" /> Studio Team ({members.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('admins')}
          className={`inline-flex items-center gap-2 rounded-sm border px-4 py-2 text-xs uppercase tracking-[0.14em] transition ${
            tab === 'admins' ? 'border-dark bg-dark text-ivory' : 'border-beige bg-white text-charcoal/75 hover:border-gold'
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" /> Admin Accounts ({admins.length})
        </button>
      </div>

      {error && <div className="rounded-sm border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}
      {notice && <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{notice}</div>}

      {loading ? (
        <LoadingState message="Loading" />
      ) : tab === 'staff' ? (
        members.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No Team Members Added"
            description="Add your staff to assign them to bookings and enable automatic double-booking warnings."
            action={<button type="button" onClick={() => setShowModal(true)} className="btn-primary">Add First Member</button>}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((m) => (
              <div key={m.id} className="card-elegant p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-gold">{m.role}</p>
                    <h3 className="font-serif text-2xl font-medium text-dark">{m.full_name}</h3>
                  </div>
                  <button type="button" onClick={() => handleDelete(m.id)} className="btn-ghost !p-1.5 text-rose-700">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 space-y-1 text-xs text-charcoal/70">
                  {m.phone && <p>Phone: {m.phone}</p>}
                  {m.email && <p>Email: {m.email}</p>}
                  {m.specialization && <p>Focus: {m.specialization}</p>}
                </div>
                <div className="mt-4 border-t border-beige pt-3">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-charcoal/55">
                    Assignments ({m.assignments_count})
                  </p>
                  {m.assignments?.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-charcoal/75">
                      {m.assignments.slice(0, 3).map((a: any) => (
                        <li key={a.id} className="truncate">{a.assigned_date} — {a.event_type} ({a.client_name})</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="card-elegant overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-beige bg-ivory/70 text-[11px] uppercase tracking-[0.12em] text-charcoal/65">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Login</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/70">
              {admins.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-medium text-dark">
                    {a.full_name} {a.is_self && <span className="ml-1 text-[10px] uppercase tracking-wider text-gold">(You)</span>}
                  </td>
                  <td className="px-4 py-3 text-xs">{a.email}</td>
                  <td className="px-4 py-3 text-xs text-charcoal/70">{a.phone || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={a.is_active ? 'active' : 'inactive'} /></td>
                  <td className="px-4 py-3 text-xs text-charcoal/60">
                    {a.last_login_at ? a.last_login_at.slice(0, 16).replace('T', ' ') : 'Never'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => { setResetTarget(a); setResetPassword(''); }}
                        className="btn-ghost !p-2 text-gold-dark"
                        title="Reset password"
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>
                      {!a.is_self && (
                        <button
                          type="button"
                          onClick={() => handleToggleAdmin(a)}
                          className="btn-ghost !px-2.5 !py-1.5 text-xs"
                        >
                          {a.is_active ? 'Deactivate' : 'Activate'}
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

      {/* Add Team Member Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/60 p-4">
          <div className="w-full max-w-md rounded-sm bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-beige pb-3">
              <h3 className="font-serif text-2xl text-dark">Add Team Member</h3>
              <button type="button" onClick={() => setShowModal(false)}><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="label-field">Full Name *</label>
                <input required className="input-field" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Role *</label>
                <select className="input-field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option>Photographer</option>
                  <option>Videographer</option>
                  <option>Drone Operator</option>
                  <option>Editor</option>
                  <option>Live Streaming Technician</option>
                  <option>Supporting Staff</option>
                </select>
              </div>
              <div>
                <label className="label-field">Phone</label>
                <input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Email</label>
                <input type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Specialization</label>
                <input className="input-field" placeholder="e.g. Candid, Drone, Industrial" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Member</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Register New Admin Modal */}
      {showAdminModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/60 p-4">
          <div className="w-full max-w-md rounded-sm bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-beige pb-3">
              <h3 className="font-serif text-2xl text-dark">Register New Admin</h3>
              <button type="button" onClick={() => setShowAdminModal(false)}><X className="h-5 w-5" /></button>
            </div>
            <p className="mb-4 text-xs text-charcoal/65">
              Only authorized administrators can create new admin accounts. The new admin will have full access to the Admin Dashboard.
            </p>
            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <label className="label-field">Full Name *</label>
                <input required className="input-field" value={adminForm.full_name} onChange={(e) => setAdminForm({ ...adminForm, full_name: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Admin Email *</label>
                <input type="email" required className="input-field" value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Phone (optional)</label>
                <input className="input-field" value={adminForm.phone} onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Password (min 8 characters) *</label>
                <input type="password" required minLength={8} className="input-field" value={adminForm.password} onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowAdminModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Register Admin</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Admin Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/60 p-4">
          <div className="w-full max-w-md rounded-sm bg-white p-6 shadow-xl">
            <h3 className="font-serif text-2xl text-dark">Reset Admin Password</h3>
            <p className="mt-1 text-xs text-charcoal/65">{resetTarget.full_name} ({resetTarget.email})</p>
            <form onSubmit={handleResetAdminPassword} className="mt-4 space-y-4">
              <div>
                <label className="label-field">New Password (min 8 characters) *</label>
                <input type="password" required minLength={8} className="input-field" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setResetTarget(null)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Update Password</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
