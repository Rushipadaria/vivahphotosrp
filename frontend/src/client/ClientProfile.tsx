import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { apiRequest } from '../services/api';

export function ClientProfile() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState({
    full_name: user?.client?.full_name || user?.full_name || '',
    phone: user?.client?.phone || user?.phone || '',
    alternate_phone: '',
    address: '',
    city: '',
    country: 'India',
  });
  const [pw, setPw] = useState({ current_password: '', new_password: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/client/profile', { method: 'PUT', body: JSON.stringify(profile) });
      await refreshUser();
      setNotice('Profile updated successfully.');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(pw),
      });
      setPw({ current_password: '', new_password: '' });
      setNotice(res.message);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-medium text-dark">My Profile</h2>
        <p className="text-sm text-charcoal/65">Manage your personal contact information and account password.</p>
      </div>

      {error && <div className="rounded-sm border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}
      {notice && <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{notice}</div>}

      <form onSubmit={handleProfileSave} className="card-elegant grid gap-4 p-6 sm:grid-cols-2">
        <div>
          <label className="label-field">Full Name</label>
          <input className="input-field" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
        </div>
        <div>
          <label className="label-field">Phone</label>
          <input className="input-field" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
        </div>
        <div>
          <label className="label-field">City</label>
          <input className="input-field" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} />
        </div>
        <div>
          <label className="label-field">Country</label>
          <input className="input-field" value={profile.country} onChange={(e) => setProfile({ ...profile, country: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className="label-field">Address</label>
          <input className="input-field" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className="btn-primary">Save Profile</button>
        </div>
      </form>

      <form onSubmit={handlePasswordChange} className="card-elegant grid gap-4 p-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h3 className="font-serif text-2xl font-medium text-dark">Change Password</h3>
        </div>
        <div>
          <label className="label-field">Current Password</label>
          <input type="password" required className="input-field" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} />
        </div>
        <div>
          <label className="label-field">New Password (min 8 chars)</label>
          <input type="password" required minLength={8} className="input-field" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className="btn-secondary">Update Password</button>
        </div>
      </form>
    </div>
  );
}
