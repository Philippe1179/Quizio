'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Ring from '@/components/ui/Ring';
import SignInButton from '@/components/ui/SignInButton';
import { useAuth } from '@/context/AuthContext';
import { getFriendDailyScores, getFriends, type FriendEntry } from '@/lib/db';

type Row = { uid: string; name: string; pct: number | null; timeTaken: number | null; finale?: string | null };

/** Who has played today. Scores stay hidden until the player has their own. */
export default function FriendsToday({
  dateStr,
  title,
  mine,
}: {
  dateStr: string;
  title: string;
  /** The player's own result, or null if they haven't played yet. */
  mine: { pct: number; timeTaken: number | null; finale?: string | null } | null;
}) {
  const { user, loading, username } = useAuth();
  const [data, setData] = useState<{ uid: string; friends: FriendEntry[]; rows: Row[] } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    getFriends(user.uid)
      .then(async (friends) => {
        const scores = await getFriendDailyScores(dateStr, friends.map((f) => f.uid));
        if (cancelled) return;
        const byUid = new Map(scores.map((s) => [s.userId, s]));
        setFailed(false);
        setData({
          uid: user.uid,
          friends,
          rows: friends.map((f) => ({
            uid: f.uid,
            name: f.username ?? 'Unknown',
            pct: byUid.get(f.uid)?.pct ?? null,
            timeTaken: byUid.get(f.uid)?.timeTaken ?? null,
            finale: byUid.get(f.uid)?.finale,
          })),
        });
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [user, dateStr]);

  if (loading) return null;

  if (!user) {
    return (
      <section>
        <h2 className="text-2xl font-extrabold">Better with friends</h2>
        <p className="mb-4 mt-1 text-muted">Sign in to keep your streak and see how your friends did each day.</p>
        <SignInButton />
      </section>
    );
  }

  const current = data?.uid === user.uid ? data : null;
  const rows: Row[] = current ? [...current.rows] : [];
  if (mine) rows.push({ uid: user.uid, name: username ?? 'You', ...mine });
  rows.sort((a, b) => {
    if ((a.pct === null) !== (b.pct === null)) return a.pct === null ? 1 : -1;
    if (!mine) return a.name.localeCompare(b.name);
    return (b.pct ?? 0) - (a.pct ?? 0) || (a.timeTaken ?? Infinity) - (b.timeTaken ?? Infinity);
  });

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-2xl font-extrabold">{title}</h2>
        {!mine && !!current?.friends.length && <p className="text-muted">Scores show once you play</p>}
      </div>

      {failed ? (
        <p className="mt-3 text-muted">Your friends couldn’t be loaded. Refresh to try again.</p>
      ) : !current ? (
        <div className="mt-3 h-32 animate-pulse rounded-2xl bg-soft" />
      ) : current.friends.length === 0 ? (
        <>
          <p className="mb-4 mt-1 text-muted">Add a friend and you’ll see each other’s scores here every day.</p>
          <Link href="/friends" className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-bold text-paper">
            Add a friend
          </Link>
        </>
      ) : (
        <ul className="mt-2">
          {rows.map((row) => (
            <li key={row.uid} className="flex min-h-16 items-center gap-3 border-b-[1.5px] border-line">
              <Ring
                className="w-11 shrink-0"
                slices={[{ weight: 1, won: mine && row.pct !== null ? row.pct / 100 : null }]}
              >
                <span className="text-base font-extrabold">{row.name.charAt(0).toUpperCase()}</span>
              </Ring>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-lg font-bold leading-snug">
                  {row.name}{row.uid === user.uid && <span className="font-medium text-muted"> (you)</span>}
                </span>
                {mine && row.finale && <span className="block truncate text-muted">Said {row.finale}</span>}
              </span>
              {row.pct === null ? (
                <span className="text-muted">Not yet</span>
              ) : mine ? (
                <span className="text-2xl font-black tabular-nums">{row.pct}</span>
              ) : (
                <span className="font-bold">Played</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
