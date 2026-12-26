'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { User } from 'firebase/auth';
import { deleteAccount, hasPassword } from '@/lib/auth';

function friendlyError(code: string | undefined): string {
  if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') return 'That password isn’t right.';
  if (code === 'auth/too-many-requests') return 'Too many tries. Wait a few minutes and try again.';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return '';
  if (code === 'auth/user-mismatch') return 'That’s a different Google account. Choose the one you use for Quizio.';
  return 'Something went wrong, so your account may not be fully deleted. Please try again.';
}

export default function DeleteAccount({ user }: { user: User }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const needsPassword = hasPassword(user);

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setDeleting(true);
    try {
      await deleteAccount(user, password);
      router.push('/');
    } catch (err) {
      setError(friendlyError((err as { code?: string }).code));
      setDeleting(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-11 font-bold text-bad underline underline-offset-4">
        Delete account
      </button>
    );
  }

  return (
    <form onSubmit={handleDelete} className="mt-2 flex w-full flex-col gap-3 rounded-2xl border-[2.5px] border-bad p-5">
      <h3 className="text-lg font-extrabold">Delete your account?</h3>
      <p className="text-muted">
        This erases your scores, streak, friends and username. It can’t be undone.
        {!needsPassword && ' Google will ask you to sign in first, to make sure it’s you.'}
      </p>
      {needsPassword && (
        <label className="flex flex-col gap-1.5 font-semibold">
          Your password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            className="min-h-12 rounded-xl border border-line bg-soft px-4 font-normal outline-none focus:border-ink"
          />
        </label>
      )}
      {error && <p role="alert" className="font-semibold text-bad">{error}</p>}
      <div className="flex flex-wrap gap-2.5">
        <button type="submit" disabled={deleting} className="min-h-12 rounded-2xl bg-bad px-5 font-bold text-paper disabled:opacity-50">
          {deleting ? 'Deleting…' : 'Delete for good'}
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={() => { setOpen(false); setPassword(''); setError(''); }}
          className="min-h-12 rounded-2xl border-[2.5px] border-ink px-5 font-bold"
        >
          Keep my account
        </button>
      </div>
    </form>
  );
}
