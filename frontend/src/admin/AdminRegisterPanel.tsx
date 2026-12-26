import { useEffect, useState } from 'react';
import { UserPlus, ShieldCheck, Users } from 'lucide-react';
import { apiRequest } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';

export function AdminRegisterPanel() {
  const [mode, setMode] = useState<'admin' | 'client'>('admin');
  const [admins, setAdmins] = useState<any[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [adminForm, setAdminForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  });

  const [clientForm, setClientForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    city: '',
    country: 'India',
    password: '',
    confirm_password: '',
  });

  const loadAdmins = () => {
    apiRequest<any[]>('/admin/admins').then(setAdmins).catch(() => {});
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  const handleRegisterAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (adminForm.password !== adminForm.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/admin/admins', {
        method: 'POST',
        body: JSON.stringify({
          full_name: adminForm.full_name,
          email: adminForm.email,
          phone: adminForm.phone,
          password: adminForm.password,
        }),
      });
      setNotice(`Admin account registered successfully for ${adminForm.email}.`);
      setAdminForm({ full_name: '', email: '', phone: '', password: '', confirm_password: '' });
      loadAdmins();
    } catch (err: any) {
      setError(err.message || 'Failed to register admin account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (clientForm.password !== clientForm.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/admin/clients', {
        method: 'POST',
        body: JSON.stringify({
          full_name: clientForm.full_name,
          email: clientForm.email,
          phone: clientForm.phone,
          city: clientForm.city,
          country: clientForm.country,
          create_login: true,
          password: clientForm.password,
        }),
      });
      setNotice(`Client account & portal login created for ${clientForm.email}.`);
      setClientForm({
        full_name: '',
        email: '',
        phone: '',
        city: '',
        country: 'India',
        password: '',
        confirm_password: '',
      });
    } catch (err: any) {
      setError(err.message || 'Failed to register client account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-medium text-dark">Register Panel</h2>
        <p className="text-sm text-charcoal/65">
          Create new authorized Admin accounts or Client Portal login accounts directly from the Admin Dashboard.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => { setMode('admin'); setError(''); setNotice(''); }}
          className={`inline-flex items-center gap-2 rounded-sm border px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] transition ${
            mode === 'admin'
              ? 'border-dark bg-dark text-ivory'
              : 'border-beige bg-white text-charcoal/80 hover:border-gold'
          }`}
        >
          <ShieldCheck className="h-4 w-4" /> Register Admin Account
        </button>
        <button
          type="button"
          onClick={() => { setMode('client'); setError(''); setNotice(''); }}
          className={`inline-flex items-center gap-2 rounded-sm border px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] transition ${
            mode === 'client'
              ? 'border-dark bg-dark text-ivory'
              : 'border-beige bg-white text-charcoal/80 hover:border-gold'
          }`}
        >
          <Users className="h-4 w-4" /> Register Client Account
        </button>
      </div>

      {error && (
        <div className="rounded-sm border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Card */}
        <div className="card-elegant p-6 sm:p-8 lg:col-span-7">
          <div className="mb-5 flex items-center gap-2.5 border-b border-beige pb-3">
            <UserPlus className="h-5 w-5 text-gold" />
            <h3 className="font-serif text-2xl font-medium text-dark">
              {mode === 'admin' ? 'New Admin Registration' : 'New Client Registration'}
            </h3>
          </div>

          {mode === 'admin' ? (
            <form onSubmit={handleRegisterAdmin} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label-field">Full Name *</label>
                <input
                  required
                  className="input-field"
                  value={adminForm.full_name}
                  onChange={(e) => setAdminForm({ ...adminForm, full_name: e.target.value })}
                  placeholder="Enter full name"
                />
              </div>
              <div>
                <label className="label-field">Email Address *</label>
                <input
                  type="email"
                  required
                  className="input-field"
                  value={adminForm.email}
                  onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                  placeholder="admin@example.com"
                />
              </div>
              <div>
                <label className="label-field">Phone (optional)</label>
                <input
                  type="tel"
                  className="input-field"
                  value={adminForm.phone}
                  onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                  placeholder="Contact number"
                />
              </div>
              <div>
                <label className="label-field">Password (min 8 chars) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  className="input-field"
                  value={adminForm.password}
                  onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                />
              </div>
              <div>
                <label className="label-field">Confirm Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  className="input-field"
                  value={adminForm.confirm_password}
                  onChange={(e) => setAdminForm({ ...adminForm, confirm_password: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2 pt-2">
                <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
                  <UserPlus className="h-4 w-4" />
                  {submitting ? 'Registering...' : 'Register Admin'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterClient} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label-field">Client Full Name *</label>
                <input
                  required
                  className="input-field"
                  value={clientForm.full_name}
                  onChange={(e) => setClientForm({ ...clientForm, full_name: e.target.value })}
                  placeholder="Enter client name"
                />
              </div>
              <div>
                <label className="label-field">Email Address *</label>
                <input
                  type="email"
                  required
                  className="input-field"
                  value={clientForm.email}
                  onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                  placeholder="client@example.com"
                />
              </div>
              <div>
                <label className="label-field">Phone Number *</label>
                <input
                  type="tel"
                  required
                  className="input-field"
                  value={clientForm.phone}
                  onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                  placeholder="Phone number"
                />
              </div>
              <div>
                <label className="label-field">City</label>
                <input
                  className="input-field"
                  value={clientForm.city}
                  onChange={(e) => setClientForm({ ...clientForm, city: e.target.value })}
                  placeholder="City"
                />
              </div>
              <div>
                <label className="label-field">Country</label>
                <select
                  className="input-field"
                  value={clientForm.country}
                  onChange={(e) => setClientForm({ ...clientForm, country: e.target.value })}
                >
                  <option>India</option>
                  <option>Canada</option>
                  <option>United Kingdom</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="label-field">Portal Password (min 8 chars) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  className="input-field"
                  value={clientForm.password}
                  onChange={(e) => setClientForm({ ...clientForm, password: e.target.value })}
                />
              </div>
              <div>
                <label className="label-field">Confirm Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  className="input-field"
                  value={clientForm.confirm_password}
                  onChange={(e) => setClientForm({ ...clientForm, confirm_password: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2 pt-2">
                <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
                  <UserPlus className="h-4 w-4" />
                  {submitting ? 'Registering...' : 'Register Client'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Registered Admins List */}
        <div className="card-elegant p-6 lg:col-span-5">
          <h3 className="font-serif text-2xl font-medium text-dark border-b border-beige pb-3">
            Registered Admins ({admins.length})
          </h3>
          <div className="mt-4 space-y-3">
            {admins.map((a) => (
              <div key={a.id} className="flex items-start justify-between rounded-sm border border-beige bg-ivory/60 p-3">
                <div className="min-w-0">
                  <p className="font-medium text-sm text-dark truncate">
                    {a.full_name} {a.is_self && <span className="text-[10px] uppercase text-gold">(You)</span>}
                  </p>
                  <p className="text-xs text-charcoal/65 truncate">{a.email}</p>
                </div>
                <StatusBadge status={a.is_active ? 'active' : 'inactive'} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
