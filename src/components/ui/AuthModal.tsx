'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } from '@/lib/auth';

type Tab = 'signin' | 'signup' | 'reset';

const TITLES: Record<Tab, string> = { signin: 'Welcome back', signup: 'Create account', reset: 'Reset your password' };
const SUBMIT: Record<Tab, string> = { signin: 'Sign in', signup: 'Create account', reset: 'Email me a link' };

function friendlyError(message: string): string {
  if (message.includes('email-already-in-use')) return 'An account with this email already exists.';
  if (message.includes('invalid-email')) return 'Invalid email address.';
  if (message.includes('wrong-password') || message.includes('invalid-credential')) return 'Incorrect email or password.';
  if (message.includes('weak-password')) return 'Password must be at least 6 characters.';
  if (message.includes('user-not-found')) return 'No account found with this email.';
  if (message.includes('too-many-requests')) return 'Too many tries. Wait a few minutes and try again.';
  if (message.includes('popup-closed-by-user') || message.includes('cancelled-popup-request')) return '';
  return 'Something went wrong. Please try again.';
}

export default function AuthModal({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [loading, setLoading] = useState(false);

  const switchTab = (t: Tab) => {
    setTab(t);
    setError('');
    setSentTo('');
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (e: unknown) {
      const msg = friendlyError((e as Error).message ?? '');
      if (msg) setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (tab === 'reset') {
        await resetPassword(email.trim());
        setSentTo(email.trim());
        return;
      }
      if (tab === 'signup') {
        await signUpWithEmail(email, password, name.trim() || email.split('@')[0]);
      } else {
        await signInWithEmail(email, password);
      }
      onClose();
    } catch (e: unknown) {
      setError(friendlyError((e as Error).message ?? ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 text-ink flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-sm rounded-2xl border border-line bg-paper p-6 shadow-2xl">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 text-muted hover:text-ink transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-lg font-bold mb-5">
          {TITLES[tab]}
        </h2>

        {tab !== 'reset' && (
          <>
            {/* Tabs */}
            <div className="flex gap-1 mb-5 p-1 bg-soft rounded-xl">
              {(['signin', 'signup'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => switchTab(t)}
                  className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    tab === t ? 'bg-paper text-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  {t === 'signin' ? 'Sign in' : 'Sign up'}
                </button>
              ))}
            </div>

            {/* Google */}
            <button
              onClick={handleGoogle}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 py-2.5 rounded-xl border border-line bg-paper hover:bg-soft transition-colors font-medium text-sm disabled:opacity-50"
            >
              <GoogleIcon />
              Continue with Google
            </button>

            <div className="flex items-center gap-3 my-4">
              <div className="h-px flex-1 bg-line" />
              <span className="text-xs text-muted">or</span>
              <div className="h-px flex-1 bg-line" />
            </div>
          </>
        )}

        {/* Email/password form */}
        {sentTo ? (
          <p role="status" className="text-muted">
            If <strong className="break-words text-ink">{sentTo}</strong> has a Quizio password, a reset link is on its way.
            Check your spam folder too. If you joined with Google, go back and choose Continue with Google.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            {tab === 'reset' && (
              <p className="text-sm text-muted">Enter the email you signed up with, and we’ll send you a link to set a new one.</p>
            )}
            {tab === 'signup' && (
              <input
                type="text"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl px-4 py-2.5 bg-soft border border-line outline-none focus:border-ink placeholder:text-muted text-sm transition-colors"
              />
            )}
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl px-4 py-2.5 bg-soft border border-line outline-none focus:border-ink placeholder:text-muted text-sm transition-colors"
            />
            {tab !== 'reset' && (
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full rounded-xl px-4 py-2.5 bg-soft border border-line outline-none focus:border-ink placeholder:text-muted text-sm transition-colors"
              />
            )}
            {error && <p className="text-sm text-bad">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-ink text-paper font-medium text-sm hover:opacity-85 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Please wait…' : SUBMIT[tab]}
            </button>
          </form>
        )}
        {tab !== 'signup' && (
          <button
            type="button"
            onClick={() => switchTab(tab === 'reset' ? 'signin' : 'reset')}
            className="mt-4 min-h-11 w-full text-sm font-bold underline underline-offset-4"
          >
            {tab === 'reset' ? 'Back to sign in' : 'Forgot your password?'}
          </button>
        )}
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}
