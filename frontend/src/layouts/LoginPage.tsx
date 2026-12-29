import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api, getApiErrorMessage } from '../services/api';
import { OFFICIAL_BUSINESS } from '../config/business';

export function LoginPage({ portal }: { portal: 'admin' | 'client' }) {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);

  const isAdmin = portal === 'admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password, portal);
      navigate(isAdmin ? '/admin' : '/client', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotMsg(null);
    try {
      const res = await api.post<{ message: string }>('/auth/forgot-password', {
        email: forgotEmail.trim(),
      });
      setForgotMsg(res.data.message);
    } catch (err) {
      setForgotMsg(getApiErrorMessage(err));
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 py-12">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-charcoal/60 transition-colors hover:text-gold"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Website
        </Link>

        <div className="card-surface p-8 sm:p-10">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-sm bg-dark-charcoal text-gold">
              <Lock className="h-5 w-5" />
            </div>
            <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-gold">
              {OFFICIAL_BUSINESS.name}
            </p>
            <h1 className="mt-2 font-serif text-3xl text-charcoal">
              {isAdmin ? 'Admin Sign In' : 'Client Portal'}
            </h1>
            <p className="mt-2 text-sm text-charcoal/60">
              {isAdmin
                ? 'Authorized studio management access only.'
                : 'Sign in with the credentials provided by the studio to view your private albums, bookings, and payments.'}
            </p>
          </div>

          {!forgotOpen ? (
            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              {error && (
                <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="label-field">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  placeholder={isAdmin ? 'admin@example.com' : 'your@email.com'}
                />
              </div>

              <div>
                <label className="label-field">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field pr-10"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal/45 hover:text-charcoal"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-xs font-medium text-gold hover:text-gold-dark"
                >
                  Forgot password?
                </button>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgot} className="mt-8 space-y-5">
              <p className="text-xs leading-relaxed text-charcoal/70">
                Enter your registered email address to request a password reset.
              </p>
              {forgotMsg && (
                <div className="rounded-sm border border-gold/30 bg-beige/60 px-4 py-3 text-xs text-charcoal">
                  {forgotMsg}
                </div>
              )}
              <div>
                <label className="label-field">Email Address</label>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="input-field"
                />
              </div>
              <button type="submit" className="btn-primary w-full">
                Submit Reset Request
              </button>
              <button
                type="button"
                onClick={() => {
                  setForgotOpen(false);
                  setForgotMsg(null);
                }}
                className="w-full text-center text-xs font-medium text-charcoal/60 hover:text-charcoal"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-charcoal/50">
          {isAdmin ? (
            <>
              Are you a client?{' '}
              <Link to="/client/login" className="text-gold hover:underline">
                Go to Client Portal
              </Link>
            </>
          ) : (
            <>
              No self-registration is enabled. Contact the studio at{' '}
              <a href={`tel:${OFFICIAL_BUSINESS.phone}`} className="text-gold hover:underline">
                {OFFICIAL_BUSINESS.phone}
              </a>{' '}
              for portal access.
            </>
          )}
        </p>
      </div>
    </div>
  );
}
