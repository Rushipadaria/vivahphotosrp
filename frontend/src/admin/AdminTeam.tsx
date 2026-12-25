import { useEffect, useState } from 'react';
import { Plus, Trash2, X, Users } from 'lucide-react';
import { apiRequest } from '../services/api';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';

export function AdminTeam() {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    role: 'Photographer',
    phone: '',
    email: '',
    specialization: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      setMembers(await apiRequest<any[]>('/admin/team'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/admin/team', { method: 'POST', body: JSON.stringify(form) });
    setShowModal(false);
    setForm({ full_name: '', role: 'Photographer', phone: '', email: '', specialization: '' });
    load();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Remove this team member?')) return;
    await apiRequest(`/admin/team/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-medium text-dark">Team & Staff Management</h2>
          <p className="text-sm text-charcoal/65">Manage photographers, videographers, drone operators, editors, and supporting crew.</p>
        </div>
        <button type="button" onClick={() => setShowModal(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Team Member
        </button>
      </div>

      {loading ? (
        <LoadingState message="Loading team" />
      ) : members.length === 0 ? (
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
      )}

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
    </div>
  );
}
