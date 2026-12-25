'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Nav from '@/components/ui/Nav';
import SignInButton from '@/components/ui/SignInButton';
import { useAuth } from '@/context/AuthContext';
import { bestsFromScores, getUserScores, getStreak, hasPercentScore, type ScoreRecord, type StreakInfo } from '@/lib/db';
import { categories } from '@/lib/categories';
import { addDays, dayColor, monthDay, useToday, weekOf } from '@/lib/days';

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

const RECENT_COUNT = 10;

function scoreDetail(s: ScoreRecord): string {
  if (s.game === 'typing') return 'Typing speed';
  if (s.game === 'survival') return `${s.score} in a row`;
  if (s.game === 'flashcard') return `${s.score} / ${s.total} known`;
  return `${s.score} of ${s.total} right`;
}

function scoreTitle(s: ScoreRecord): string {
  const date = quizDate(s);
  return date ? `Daily quiz, ${monthDay(date)}` : s.label.replace(' — ', ', ');
}

function scoreValue(s: ScoreRecord): string {
  if (s.game === 'typing') return `${s.score} WPM`;
  if (s.game === 'survival') return `${s.score}`;
  return `${s.pct}%`;
}

/** Saved daily labels end in the quiz date, as in 'Daily Challenge — 2026-12-24'. */
function quizDate(s: ScoreRecord): string | undefined {
  return s.game === 'daily' ? s.label.match(/\d{4}-\d{2}-\d{2}$/)?.[0] : undefined;
}

function dailyByDate(scores: ScoreRecord[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const s of scores) {
    const date = quizDate(s);
    if (date) result[date] = s.pct;
  }
  return result;
}

export default function ProfilePage() {
  const { user, loading, username } = useAuth();
  const today = useToday();
  const [scores, setScores] = useState<ScoreRecord[]>([]);
  const [fetching, setFetching] = useState(true);
  const [streak, setStreak] = useState<StreakInfo | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) return;
    getUserScores(user.uid)
      .then(setScores)
      .finally(() => setFetching(false));
    getStreak(user.uid).then(setStreak).catch(() => {});
  }, [user, loading]);

  if (!loading && !user) {
    return (
      <div className="min-h-screen pb-24 sm:pb-0">
        <Nav />
        <main className="mx-auto flex max-w-2xl flex-col items-start gap-4 px-5 py-6 sm:py-10">
          <h1 className="text-4xl font-black leading-none tracking-tight sm:text-5xl">Keep your streak</h1>
          <p className="text-lg text-muted">Sign in to save your scores, count your days in a row and play with friends.</p>
          <SignInButton />
          <Link href="/settings" className="font-bold underline underline-offset-4">Settings</Link>
        </main>
      </div>
    );
  }

  const days = dailyByDate(scores);
  const played = Object.values(days);
  const average = played.length ? Math.round(played.reduce((sum, pct) => sum + pct, 0) / played.length) : null;
  const bests = bestsFromScores(scores);
  const topicBests = categories.filter(({ id }) => bests[id] !== undefined);
  const monday = today ? weekOf(today)[0] : null;
  const calendar = monday ? Array.from({ length: 28 }, (_, i) => addDays(monday, i - 21)) : [];
  const current = streak?.currentStreak ?? 0;

  return (
    <div className="min-h-screen pb-24 sm:pb-0">
      <Nav onDay />
      <main>
        <div className="rounded-b-[36px] bg-day text-on-day">
          <div className="mx-auto max-w-2xl px-5 pb-8 pt-1">
            <div className="flex items-center justify-between gap-3">
              <h1 className="min-w-0 truncate text-3xl font-black tracking-tight">{username ?? 'You'}</h1>
              <Link href="/settings" className="flex min-h-11 items-center rounded-full border-[2.5px] border-on-day px-4 font-bold">
                Settings
              </Link>
            </div>
            <div className="mt-4 flex items-end gap-3">
              <span className="text-[8rem] font-black leading-[0.78] tracking-tighter tabular-nums">{streak ? current : '–'}</span>
              <p className="text-xl font-bold leading-tight">
                {current === 1 ? 'day' : 'days'} in a row.
                {!!streak?.longestStreak && <><br />Your best is {streak.longestStreak}.</>}
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto flex max-w-2xl flex-col gap-10 px-5 py-8">
          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-2xl font-extrabold">Last four weeks</h2>
              {average !== null && <p className="text-muted">Average {average}</p>}
            </div>
            <div className="mt-3 grid grid-cols-7 gap-1.5">
              {calendar.map((date) => {
                const pct = days[date];
                return (
                  <span
                    key={date}
                    title={date}
                    className={`flex h-11 items-center justify-center rounded-[11px] font-bold tabular-nums ${
                      pct === undefined ? 'bg-soft text-muted' : 'text-on-day'
                    }`}
                    style={pct === undefined ? undefined : { background: dayColor(date) }}
                  >
                    {pct ?? ''}
                  </span>
                );
              })}
            </div>
          </section>

          {topicBests.length > 0 && (
            <section>
              <h2 className="mb-2 text-2xl font-extrabold">Best practice scores</h2>
              {topicBests.map(({ id, label }) => (
                <div key={id} className="grid min-h-11 grid-cols-[7rem_minmax(0,1fr)_3.5rem] items-center gap-3">
                  <span className="font-semibold">{label}</span>
                  <span className="h-4 rounded-full bg-soft">
                    <span className="block h-4 rounded-full bg-ink" style={{ width: `${bests[id]}%` }} />
                  </span>
                  <span className="text-right text-lg font-extrabold tabular-nums">{bests[id]}%</span>
                </div>
              ))}
            </section>
          )}

          <section>
            <h2 className="text-2xl font-extrabold">Recent games</h2>
            {loading || fetching ? (
              <div className="mt-3 h-40 animate-pulse rounded-2xl bg-soft" />
            ) : scores.length === 0 ? (
              <p className="mt-1 text-muted">Finish a game and it shows up here.</p>
            ) : (
              <ul>
                {scores.slice(0, RECENT_COUNT).map((s) => (
                  <li key={s.id} className="flex min-h-16 items-center justify-between gap-4 border-b-[1.5px] border-line">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-bold leading-tight">{scoreTitle(s)}</p>
                      <p className="text-muted">{scoreDetail(s)}, {formatDate(s.createdAt)}</p>
                    </div>
                    <span className="shrink-0 text-2xl font-black tabular-nums">{scoreValue(s)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
