import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ArrowLeft, KeyRound, UserPlus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { apiRequest, setToken } from '../services/api';
import { OFFICIAL_INFO } from '../services/constants';

export function LoginPage({ mode }: { mode: 'admin' | 'client' }) {
  const isAdmin = mode === 'admin';
  const navigate = useNavigate();
  const { loginAdmin, loginClient, refreshUser } = useAuth();

  const [view, setView] = useState<'login' | 'register' | 'forgot' | 'reset'>('login');
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (isAdmin) {
      apiRequest<{ needs_setup: boolean }>('/auth/admin/setup-status')
        .then((res) => setNeedsSetup(res.needs_setup))
        .catch(() => setNeedsSetup(false));
    }
  }, [isAdmin]);

  const handleRegisterInitial = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest<{ access_token: string }>('/auth/admin/register-initial', {
        method: 'POST',
        body: JSON.stringify({ full_name: fullName, email, phone, password }),
      });
      setToken(data.access_token);
      await refreshUser();
      navigate('/admin', { replace: true });
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (isAdmin) {
        await loginAdmin(email, password);
        navigate('/admin', { replace: true });
      } else {
        await loginClient(email, password);
        navigate('/client', { replace: true });
      }
    } catch (err: any) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; reset?: { reset_token: string } }>(
        '/auth/forgot-password',
        { method: 'POST', body: JSON.stringify({ email }) }
      );
      setNotice(res.message);
      if (res.reset?.reset_token) {
        setResetToken(res.reset.reset_token);
        setView('reset');
      }
    } catch (err: any) {
      setError(err.message || 'Unable to process request.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, new_password: newPassword }),
      });
      setNotice(res.message);
      setView('login');
      setPassword('');
    } catch (err: any) {
      setError(err.message || 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-charcoal/70 hover:text-dark"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Website
        </Link>

        <div className="card-elegant p-8 sm:p-10">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-sm bg-dark text-gold">
              {view === 'login' ? (
                <Lock className="h-5 w-5" />
              ) : view === 'register' ? (
                <UserPlus className="h-5 w-5" />
              ) : (
                <KeyRound className="h-5 w-5" />
              )}
            </div>
            <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.25em] text-gold">
              {OFFICIAL_INFO.businessName}
            </p>
            <h1 className="mt-1 font-serif text-3xl font-medium text-dark">
              {isAdmin ? 'Admin Portal' : 'Client Portal'}
            </h1>
            <p className="mt-1.5 text-xs text-charcoal/65">
              {isAdmin
                ? 'Authorized administrator access only.'
                : 'Access your private albums, photo selection, bookings, and payment history.'}
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-sm border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
              {error}
            </div>
          )}
          {notice && (
            <div className="mt-5 rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
              {notice}
            </div>
          )}

          {view === 'login' && (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="label-field">Email Address</label>
                <input
                  type="email"
                  required
                  className="input-field"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                />
              </div>
              <div>
                <label className="label-field">Password</label>
                <input
                  type="password"
                  required
                  className="input-field"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setNotice('');
                    setView('forgot');
                  }}
                  className="text-gold-dark hover:underline"
                >
                  Forgot password?
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setNotice('');
                      setView('register');
                    }}
                    className="font-medium text-gold-dark hover:underline"
                  >
                    Register Admin
                  </button>
                )}
                <Link
                  to={isAdmin ? '/client/login' : '/admin/login'}
                  className="text-charcoal/60 hover:text-dark"
                >
                  {isAdmin ? 'Client Login →' : 'Admin Login →'}
                </Link>
              </div>
            </form>
          )}

          {view === 'register' && isAdmin && (
            <div className="mt-6 space-y-4">
              {needsSetup === false ? (
                <div className="space-y-4">
                  <div className="rounded-sm border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
                    An administrator account is already registered. For security, new admin accounts can only be created from inside the <strong>Admin Dashboard → Register Panel</strong> after signing in.
                  </div>
                  <button type="button" onClick={() => setView('login')} className="btn-primary w-full">
                    Back to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRegisterInitial} className="space-y-4">
                  <p className="text-xs text-charcoal/65">
                    First-time setup: no active admin account exists yet. Create the primary administrator account below.
                  </p>
                  <div>
                    <label className="label-field">Full Name *</label>
                    <input
                      type="text"
                      required
                      className="input-field"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <label className="label-field">Email Address *</label>
                    <input
                      type="email"
                      required
                      className="input-field"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@example.com"
                    />
                  </div>
                  <div>
                    <label className="label-field">Phone (optional)</label>
                    <input
                      type="tel"
                      className="input-field"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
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
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label-field">Confirm Password *</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      className="input-field"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                  <button type="submit" disabled={loading} className="btn-primary w-full">
                    {loading ? 'Creating Admin...' : 'Create First Admin Account'}
                  </button>
                  <button type="button" onClick={() => setView('login')} className="btn-ghost w-full">
                    Back to Sign In
                  </button>
                </form>
              )}
            </div>
          )}

          {view === 'forgot' && (
            <form onSubmit={handleForgot} className="mt-6 space-y-4">
              <div>
                <label className="label-field">Registered Email</label>
                <input
                  type="email"
                  required
                  className="input-field"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Processing...' : 'Request Password Reset'}
              </button>
              <button
                type="button"
                onClick={() => setView('login')}
                className="btn-ghost w-full"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {view === 'reset' && (
            <form onSubmit={handleReset} className="mt-6 space-y-4">
              <div>
                <label className="label-field">Reset Token</label>
                <input
                  type="text"
                  required
                  className="input-field"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                />
              </div>
              <div>
                <label className="label-field">New Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  className="input-field"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Updating...' : 'Set New Password'}
              </button>
              <button
                type="button"
                onClick={() => setView('login')}
                className="btn-ghost w-full"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {!isAdmin && (
            <p className="mt-6 border-t border-beige pt-4 text-center text-[11px] text-charcoal/55">
              Client accounts are created by Vivah Photos Bharuch. Please contact {OFFICIAL_INFO.phone} if you need login credentials.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
