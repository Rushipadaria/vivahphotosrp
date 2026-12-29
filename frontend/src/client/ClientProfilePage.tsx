import React, { useState } from 'react';
import { api, getApiErrorMessage } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export function ClientProfilePage() {
  const { user } = useAuth();
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    try {
      await api.patch('/clients/me/profile', {
        phone: phone || undefined,
        city: city || undefined,
        address: address || undefined,
      });
      setProfileMsg('Profile details updated.');
    } catch (err) {
      setProfileMsg(getApiErrorMessage(err));
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setPwMsg('Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwMsg(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl text-charcoal">My Profile</h1>
        <p className="mt-1 text-sm text-charcoal/60">
          Update your contact information or change your portal password.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleUpdateProfile} className="card-surface space-y-4 p-6">
          <h2 className="font-serif text-xl text-charcoal">Contact Information</h2>
          <p className="text-xs text-charcoal/60">
            Account: <strong>{user?.fullName}</strong> ({user?.email})
          </p>
          {profileMsg && (
            <div className="rounded-sm border border-gold/30 bg-beige/60 p-3 text-xs text-charcoal">
              {profileMsg}
            </div>
          )}
          <div>
            <label className="label-field">Phone Number</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="label-field">City</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="label-field">Address</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-primary text-xs">
            Save Profile
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="card-surface space-y-4 p-6">
          <h2 className="font-serif text-xl text-charcoal">Change Password</h2>
          {pwMsg && (
            <div className="rounded-sm border border-gold/30 bg-beige/60 p-3 text-xs text-charcoal">
              {pwMsg}
            </div>
          )}
          <div>
            <label className="label-field">Current Password *</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-field">New Password (min 8 chars) *</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-primary text-xs">
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
