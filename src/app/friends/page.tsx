'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Nav from '@/components/ui/Nav';
import SignInButton from '@/components/ui/SignInButton';
import WeekTable from '@/components/friends/WeekTable';
import { useAuth } from '@/context/AuthContext';
import {
  getFriends, getIncomingRequests, getOutgoingRequests,
  sendFriendRequest, acceptFriendRequest, declineFriendRequest,
  cancelFriendRequest, removeFriend,
  type FriendEntry, type IncomingRequest, type OutgoingRequest,
} from '@/lib/db';

type SendStatus = 'idle' | 'loading' | 'success' | 'not_found' | 'self' | 'already_friends' | 'already_requested' | 'error';

const sendStatusMsg: Record<Exclude<SendStatus, 'idle' | 'loading'>, string> = {
  success: 'Friend request sent!',
  not_found: 'No user found with that username.',
  self: "That's you!",
  already_friends: 'You are already friends.',
  already_requested: 'Request already sent.',
  error: 'Something went wrong. Try again.',
};

function InviteButton({ username }: { username: string }) {
  const [copied, setCopied] = useState(false);

  async function invite() {
    const url = `${window.location.origin}/friends?add=${encodeURIComponent(username)}`;
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ text: `Play Quizio with me. I’m ${username}.`, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  }

  return (
    <button type="button" onClick={invite} className="min-h-12 self-start rounded-2xl border-[2.5px] border-ink px-5 font-bold hover:bg-soft">
      <span aria-live="polite">{copied ? 'Link copied' : 'Invite with a link'}</span>
    </button>
  );
}

function Avatar({ username }: { username: string | null }) {
  return (
    <div className="w-9 h-9 rounded-full bg-day/25 flex items-center justify-center text-sm font-bold text-ink flex-shrink-0">
      {(username ?? '?').charAt(0).toUpperCase()}
    </div>
  );
}

export default function FriendsPage() {
  const { user, username, loading: authLoading } = useAuth();

  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incoming, setIncoming] = useState<IncomingRequest[]>([]);
  const [outgoing, setOutgoing] = useState<OutgoingRequest[]>([]);
  const [pageLoading, setPageLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [sendStatus, setSendStatus] = useState<SendStatus>('idle');

  // Per-item loading states
  const [accepting, setAccepting] = useState<Set<string>>(new Set());
  const [declining, setDeclining] = useState<Set<string>>(new Set());
  const [cancelling, setCancelling] = useState<Set<string>>(new Set());
  const [removing, setRemoving] = useState<Set<string>>(new Set());
  const [confirmingRemove, setConfirmingRemove] = useState<string | null>(null);

  async function reload() {
    if (!user) return;
    const [f, inc, out] = await Promise.all([
      getFriends(user.uid),
      getIncomingRequests(user.uid),
      getOutgoingRequests(user.uid),
    ]);
    setFriends(f);
    setIncoming(inc);
    setOutgoing(out);
  }

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setPageLoading(false); return; }
    reload().finally(() => setPageLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  // Invite links look like /friends?add=username.
  useEffect(() => {
    const invited = new URLSearchParams(window.location.search).get('add');
    if (invited) setSearch(invited);
  }, []);

  async function handleSend() {
    if (!user || !search.trim() || sendStatus === 'loading') return;
    setSendStatus('loading');
    try {
      await sendFriendRequest(user.uid, search.trim());
      await reload();
      setSearch('');
      setSendStatus('success');
      setTimeout(() => setSendStatus('idle'), 3000);
    } catch (err) {
      const msg = (err instanceof Error ? err.message : 'error') as SendStatus;
      setSendStatus(msg);
      setTimeout(() => setSendStatus('idle'), 3000);
    }
  }

  async function handleAccept(fromUid: string) {
    if (!user) return;
    setAccepting((s) => new Set(s).add(fromUid));
    try {
      await acceptFriendRequest(user.uid, fromUid);
      await reload();
    } finally {
      setAccepting((s) => { const n = new Set(s); n.delete(fromUid); return n; });
    }
  }

  async function handleDecline(fromUid: string) {
    if (!user) return;
    setDeclining((s) => new Set(s).add(fromUid));
    try {
      await declineFriendRequest(user.uid, fromUid);
      await reload();
    } finally {
      setDeclining((s) => { const n = new Set(s); n.delete(fromUid); return n; });
    }
  }

  async function handleCancel(toUid: string) {
    if (!user) return;
    setCancelling((s) => new Set(s).add(toUid));
    try {
      await cancelFriendRequest(user.uid, toUid);
      await reload();
    } finally {
      setCancelling((s) => { const n = new Set(s); n.delete(toUid); return n; });
    }
  }

  async function handleRemove(friendUid: string) {
    if (!user) return;
    setConfirmingRemove(null);
    setRemoving((s) => new Set(s).add(friendUid));
    try {
      await removeFriend(user.uid, friendUid);
      await reload();
    } finally {
      setRemoving((s) => { const n = new Set(s); n.delete(friendUid); return n; });
    }
  }

  const confirmingFriend = friends.find((f) => f.uid === confirmingRemove) ?? null;

  return (
    <div className="min-h-screen pb-24 sm:pb-0">
      <Nav />

      {/* Remove confirmation modal */}
      {confirmingRemove && confirmingFriend && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setConfirmingRemove(null)} />
          <div className="relative bg-paper border border-line rounded-2xl px-6 py-6 w-full max-w-sm flex flex-col gap-5 shadow-xl">
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-semibold">Remove friend?</h2>
              <p className="text-sm text-muted">
                Remove <span className="text-ink font-medium">@{confirmingFriend.username ?? 'this person'}</span> from your friends list?
              </p>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfirmingRemove(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-muted hover:text-ink border border-line hover:border-ink transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleRemove(confirmingRemove)}
                disabled={removing.has(confirmingRemove)}
                className="px-4 py-2 rounded-xl text-sm font-medium bg-bad text-white hover:bg-bad disabled:opacity-50 transition-colors"
              >
                {removing.has(confirmingRemove) ? '…' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
      <main className="mx-auto flex max-w-2xl flex-col gap-10 px-5 py-6 sm:py-10">

        <div>
          <h1 className="text-4xl font-black leading-none tracking-tight sm:text-5xl">This week</h1>
          <p className="mt-2 text-lg text-muted">Points from each daily quiz, Monday to Sunday.</p>
        </div>

        {!user && !authLoading ? (
          <div className="flex flex-col items-start gap-4">
            <p className="text-lg">Sign in to add friends and see who comes out ahead each week.</p>
            <SignInButton />
          </div>
        ) : pageLoading ? (
          <div className="flex flex-col gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-14 rounded-xl border border-line animate-pulse bg-soft" />
            ))}
          </div>
        ) : (
          <>
            <WeekTable friends={friends} />

            {/* Add friend */}
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-extrabold">Add a friend</h2>
              <div className="flex gap-2">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Enter username…"
                  className="min-w-0 flex-1 bg-soft border border-line rounded-xl px-4 py-2.5 text-sm placeholder:text-muted focus:outline-none focus:border-ink transition-colors"
                />
                <button
                  onClick={handleSend}
                  disabled={sendStatus === 'loading' || !search.trim()}
                  className="px-5 py-2.5 rounded-xl bg-ink text-paper text-sm font-medium hover:opacity-85 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {sendStatus === 'loading' ? 'Sending…' : 'Send request'}
                </button>
              </div>
              {username && <InviteButton username={username} />}
              {sendStatus !== 'idle' && sendStatus !== 'loading' && (
                <p className={`text-sm ${sendStatus === 'success' ? 'text-good' : 'text-bad'}`}>
                  {sendStatusMsg[sendStatus]}
                </p>
              )}
            </section>

            {/* Incoming requests */}
            {incoming.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="text-lg font-extrabold">
                  Friend requests
                  <span className="ml-2 px-1.5 py-0.5 rounded-full bg-day/25 text-ink text-xs">{incoming.length}</span>
                </h2>
                <div className="flex flex-col gap-2">
                  {incoming.map((req) => (
                    <div key={req.fromUid} className="flex items-center gap-3 rounded-xl border border-ink bg-day/25 px-4 py-3">
                      <Avatar username={req.fromUsername} />
                      <span className="flex-1 text-sm font-medium">{req.fromUsername ?? 'Unknown'}</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAccept(req.fromUid)}
                          disabled={accepting.has(req.fromUid)}
                          className="px-3 py-1.5 rounded-xl bg-ink text-paper text-xs font-medium hover:opacity-85 disabled:opacity-50 transition-colors"
                        >
                          {accepting.has(req.fromUid) ? '…' : 'Accept'}
                        </button>
                        <button
                          onClick={() => handleDecline(req.fromUid)}
                          disabled={declining.has(req.fromUid)}
                          className="px-3 py-1.5 rounded-xl border border-line text-muted text-xs font-medium hover:text-ink hover:border-ink disabled:opacity-50 transition-colors"
                        >
                          {declining.has(req.fromUid) ? '…' : 'Decline'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Outgoing requests */}
            {outgoing.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="text-lg font-extrabold">Waiting for an answer</h2>
                <div className="flex flex-col gap-2">
                  {outgoing.map((req) => (
                    <div key={req.toUid} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3">
                      <Avatar username={req.toUsername} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{req.toUsername ?? 'Unknown'}</p>
                        <p className="text-xs text-muted">Pending…</p>
                      </div>
                      <button
                        onClick={() => handleCancel(req.toUid)}
                        disabled={cancelling.has(req.toUid)}
                        className="text-xs text-muted hover:text-bad disabled:opacity-50 transition-colors"
                      >
                        {cancelling.has(req.toUid) ? '…' : 'Cancel'}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Friends list */}
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-extrabold">
                Your friends
              </h2>
              {friends.length === 0 ? (
                <div className="rounded-xl border border-line px-5 py-8 text-center">
                  <p className="text-sm text-muted">No friends yet.</p>
                  <p className="text-xs text-muted mt-1">Add someone by username above, or send them your link.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {friends.map((f) => (
                    <div key={f.uid} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3">
                      <Avatar username={f.username} />
                      <div className="flex-1 min-w-0">
                        {f.username ? (
                          <Link href={`/profile/${encodeURIComponent(f.username)}`} className="text-lg font-bold hover:underline">{f.username}</Link>
                        ) : (
                          <p className="text-lg font-bold">Unknown</p>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setConfirmingRemove(f.uid)}
                          disabled={removing.has(f.uid)}
                          className="text-xs text-muted hover:text-bad disabled:opacity-50 transition-colors"
                        >
                          {removing.has(f.uid) ? '…' : 'Remove'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        <Link href="/leaderboard" className="self-start text-lg font-bold underline underline-offset-4">See how everyone is doing</Link>
      </main>
    </div>
  );
}
