import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ArrowLeft, KeyRound } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { apiRequest } from '../services/api';
import { OFFICIAL_INFO } from '../services/constants';

export function LoginPage({ mode }: { mode: 'admin' | 'client' }) {
  const isAdmin = mode === 'admin';
  const navigate = useNavigate();
  const { loginAdmin, loginClient } = useAuth();

  const [view, setView] = useState<'login' | 'forgot' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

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
              {view === 'login' ? <Lock className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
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
                <Link
                  to={isAdmin ? '/client/login' : '/admin/login'}
                  className="text-charcoal/60 hover:text-dark"
                >
                  {isAdmin ? 'Client Login →' : 'Admin Login →'}
                </Link>
              </div>
            </form>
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
