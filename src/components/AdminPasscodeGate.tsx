import { useState } from 'react';
import { ArrowLeft, Loader2, Lock } from 'lucide-react';
import {
  createLocalAdmin,
  getSupabaseClient,
  hasLocalAdmin,
  verifyLocalAdmin,
} from '../services/supabase';
import { isValidEmail } from '../utils/security';

interface AdminPasscodeGateProps {
  storeName: string;
  isSupabaseLive: boolean;
  onSuccess: (email: string) => void;
  onBack: () => void;
}

export function AdminPasscodeGate({
  storeName,
  isSupabaseLive,
  onSuccess,
  onBack,
}: AdminPasscodeGateProps) {
  const [mode, setMode] = useState<'login' | 'setup' | 'reset'>(() => {
    if (!isSupabaseLive && !hasLocalAdmin()) {
      return 'setup';
    }
    return 'login';
  });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    const cleanEmail = email.trim();
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'reset') {
      const client = getSupabaseClient();
      if (!client) {
        setError('Password reset by email is available once Supabase is connected.');
        return;
      }
      setSubmitting(true);
      try {
        const redirectTo = `${window.location.origin}/#/admin`;
        const { error: resetError } = await client.auth.resetPasswordForEmail(
          cleanEmail,
          { redirectTo }
        );
        if (resetError) {
          setError(resetError.message);
        } else {
          setMessage('Password reset instructions have been sent to your email.');
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < (mode === 'setup' ? 8 : 1)) {
      setError(
        mode === 'setup'
          ? 'Please choose a password of at least 8 characters.'
          : 'Please enter your password.'
      );
      return;
    }

    if (mode === 'setup') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        const result = await createLocalAdmin(cleanEmail, password);
        if (!result.ok) {
          setError(result.error || 'Could not create admin account.');
          return;
        }
        onSuccess(cleanEmail.toLowerCase());
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Standard Sign-In
    setSubmitting(true);
    try {
      const client = isSupabaseLive ? getSupabaseClient() : null;
      if (client) {
        const { data, error: signInError } = await client.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError || !data.user) {
          setError(signInError?.message || 'Invalid email or password.');
          return;
        }
        onSuccess(data.user.email ?? cleanEmail);
      } else {
        const result = await verifyLocalAdmin(cleanEmail, password);
        if (!result.ok) {
          setError(result.error || 'Invalid email or password.');
          return;
        }
        onSuccess(cleanEmail.toLowerCase());
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ backgroundColor: 'var(--tb-bg)' }}
    >
      <div
        className="w-full max-w-sm rounded-sm border p-8 shadow-sm"
        style={{
          backgroundColor: 'var(--tb-surface)',
          borderColor: 'var(--tb-border)',
        }}
      >
        <div
          className="flex items-center justify-center w-11 h-11 rounded-full mx-auto mb-5"
          style={{
            backgroundColor: 'var(--tb-surface-alt)',
            color: 'var(--tb-primary)',
          }}
        >
          <Lock className="w-5 h-5" strokeWidth={1.75} />
        </div>

        <h1
          className="font-serif-display text-2xl font-medium text-center"
          style={{ color: 'var(--tb-text)' }}
        >
          {storeName} Admin
        </h1>
        <p
          className="mt-1.5 text-xs text-center leading-relaxed"
          style={{ color: 'var(--tb-text-muted)' }}
        >
          {mode === 'setup'
            ? 'Set up your administrator email and password to secure this store console.'
            : mode === 'reset'
            ? 'Enter your administrator email to receive a password reset link.'
            : 'Sign in with your administrator credentials to manage your store.'}
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email-input"
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--tb-text)' }}
            >
              Email Address
            </label>
            <input
              id="admin-email-input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="owner@yourstore.com"
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm rounded-sm border focus:outline-none"
              style={{
                borderColor: 'var(--tb-border)',
                backgroundColor: 'var(--tb-surface)',
                color: 'var(--tb-text)',
              }}
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="admin-password-input"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--tb-text)' }}
                >
                  Password
                </label>
                {mode === 'login' && isSupabaseLive && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError('');
                      setMessage('');
                    }}
                    className="text-[11px] hover:underline cursor-pointer"
                    style={{ color: 'var(--tb-primary)' }}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="admin-password-input"
                type="password"
                autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder={mode === 'setup' ? 'At least 8 characters' : 'Enter password'}
                className="w-full px-3.5 py-2.5 text-sm rounded-sm border focus:outline-none"
                style={{
                  borderColor: 'var(--tb-border)',
                  backgroundColor: 'var(--tb-surface)',
                  color: 'var(--tb-text)',
                }}
              />
            </div>
          )}

          {mode === 'setup' && (
            <div>
              <label
                htmlFor="admin-confirm-password-input"
                className="block text-xs font-medium mb-1.5"
                style={{ color: 'var(--tb-text)' }}
              >
                Confirm Password
              </label>
              <input
                id="admin-confirm-password-input"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 text-sm rounded-sm border focus:outline-none"
                style={{
                  borderColor: 'var(--tb-border)',
                  backgroundColor: 'var(--tb-surface)',
                  color: 'var(--tb-text)',
                }}
              />
            </div>
          )}

          {error && (
            <p className="text-xs leading-snug" style={{ color: '#B53324' }}>
              {error}
            </p>
          )}
          {message && (
            <p className="text-xs leading-snug" style={{ color: '#1E6F43' }}>
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 text-sm font-medium rounded-sm cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60 inline-flex items-center justify-center gap-2"
            style={{
              backgroundColor: 'var(--tb-primary)',
              color: 'var(--tb-primary-contrast)',
            }}
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {mode === 'setup'
                ? 'Create Admin Account'
                : mode === 'reset'
                ? 'Send Reset Link'
                : 'Sign In'}
            </span>
          </button>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setMessage('');
              }}
              className="w-full text-xs text-center hover:underline cursor-pointer"
              style={{ color: 'var(--tb-text-muted)' }}
            >
              Back to Sign In
            </button>
          )}
        </form>

        <div
          className="mt-6 pt-5 border-t flex justify-center"
          style={{ borderColor: 'var(--tb-border)' }}
        >
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline cursor-pointer"
            style={{ color: 'var(--tb-text-muted)' }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </button>
        </div>
      </div>
    </div>
  );
}
