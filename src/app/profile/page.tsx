'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Nav from '@/components/ui/Nav';
import { useAuth } from '@/context/AuthContext';
import { getUserScores, getStreak, hasPercentScore, type ScoreRecord, type StreakInfo } from '@/lib/db';

function formatDate(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function pctColor(pct: number): string {
  if (pct >= 80) return 'text-green-700 dark:text-green-400';
  if (pct >= 50) return 'text-amber-700 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
}

const RECENT_COUNT = 30;

function scoreDetail(s: ScoreRecord): string {
  if (s.game === 'typing') return 'Typing speed';
  if (s.game === 'survival') return `${s.score} in a row`;
  if (s.game === 'flashcard') return `${s.score} / ${s.total} known`;
  return `${s.score} / ${s.total} correct`;
}

function scoreValue(s: ScoreRecord): string {
  if (s.game === 'typing') return `${s.score} WPM`;
  if (s.game === 'survival') return `${s.score}`;
  return `${s.pct}%`;
}

export default function ProfilePage() {
  const { user, loading, username } = useAuth();
  const router = useRouter();
  const [scores, setScores] = useState<ScoreRecord[]>([]);
  const [fetching, setFetching] = useState(true);
  const [streak, setStreak] = useState<StreakInfo | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace('/'); return; }
    getUserScores(user.uid)
      .then(setScores)
      .finally(() => setFetching(false));
    getStreak(user.uid).then(setStreak).catch(() => {});
  }, [user, loading, router]);

  const initials = (username ?? user?.displayName)?.[0]?.toUpperCase()
    ?? user?.email?.[0]?.toUpperCase()
    ?? '?';

  const quizScores = scores.filter((s) => hasPercentScore(s.game));
  const avgPct = quizScores.length
    ? Math.round(quizScores.reduce((sum, s) => sum + s.pct, 0) / quizScores.length)
    : null;
  const bestPct = quizScores.length ? Math.max(...quizScores.map((s) => s.pct)) : null;

  return (
    <div className="min-h-screen">
      <Nav backHref="/" />
      <main className="max-w-4xl mx-auto px-6 py-12 flex flex-col gap-10">

        {/* User header */}
        <section className="flex items-center gap-5">
          {user?.photoURL ? (
            <Image
              src={user.photoURL}
              alt="avatar"
              width={64}
              height={64}
              className="rounded-full flex-shrink-0"
            />
          ) : (
            <span className="w-16 h-16 rounded-full bg-indigo-600 flex items-center justify-center text-2xl font-bold text-white flex-shrink-0">
              {initials}
            </span>
          )}
          <div>
            {(username ?? user?.displayName) && (
              <h1 className="text-2xl font-bold tracking-tight">{username ?? user?.displayName}</h1>
            )}
            <p className="text-zinc-500 text-sm">{user?.email}</p>
          </div>
        </section>

        {/* Streak */}
        {streak && (streak.currentStreak > 0 || streak.longestStreak > 0) && (
          <section className="flex gap-4">
            <div className="flex-1 rounded-xl border border-amber-500/20 bg-amber-500/5 px-5 py-4">
              <p className="text-xs text-zinc-500 uppercase tracking-widest mb-1">Daily streak</p>
              <p className="text-3xl font-bold text-amber-700 dark:text-amber-400">{streak.currentStreak} <span className="text-lg font-medium">days</span></p>
              <p className="text-xs text-zinc-500 mt-1">Longest: {streak.longestStreak} days</p>
            </div>
            <Link
              href="/daily"
              className="flex-1 rounded-xl border border-black/10 dark:border-white/10 px-5 py-4 hover:border-black/30 dark:hover:border-white/30 transition-colors flex flex-col justify-center"
            >
              <p className="font-semibold text-sm">Today&apos;s Challenge</p>
              <p className="text-xs text-zinc-500 mt-1">Play to keep your streak →</p>
            </Link>
          </section>
        )}

        {/* Stats */}
        {scores.length > 0 && (
          <section className="grid grid-cols-3 gap-4">
            {[
              { label: 'Games played', value: scores.length },
              { label: 'Average score', value: avgPct === null ? '—' : `${avgPct}%` },
              { label: 'Best score', value: bestPct === null ? '—' : `${bestPct}%` },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-xl border border-black/10 dark:border-white/10 p-4">
                <p className="text-2xl font-bold tracking-tight">{value}</p>
                <p className="text-xs text-zinc-500 mt-1">{label}</p>
              </div>
            ))}
          </section>
        )}

        {/* Scores list */}
        <section>
          <h2 className="text-lg font-semibold tracking-tight mb-4">Recent games</h2>

          {fetching ? (
            <div className="flex flex-col gap-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 rounded-xl border border-black/10 dark:border-white/10 animate-pulse bg-black/5 dark:bg-white/5" />
              ))}
            </div>
          ) : scores.length === 0 ? (
            <div className="rounded-xl border border-black/10 dark:border-white/10 p-8 text-center">
              <p className="text-zinc-500">No games played yet — finish a game to see your scores here.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {scores.slice(0, RECENT_COUNT).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-black/10 dark:border-white/10 px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{s.label}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {scoreDetail(s)} · {formatDate(s.createdAt)}
                    </p>
                  </div>
                  <span className={`text-2xl font-bold tabular-nums ml-4 flex-shrink-0 ${hasPercentScore(s.game) ? pctColor(s.pct) : ''}`}>
                    {scoreValue(s)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

      </main>
    </div>
  );
}
