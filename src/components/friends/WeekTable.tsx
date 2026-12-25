'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getUserDailyScoresForDates, type FriendEntry } from '@/lib/db';
import { dayColor, useToday, weekOf, weekdayName } from '@/lib/days';

type Row = { uid: string; name: string; days: Record<string, number> };

export default function WeekTable({ friends }: { friends: FriendEntry[] }) {
  const { user, username } = useAuth();
  const today = useToday();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!user || !today) return;
    let cancelled = false;
    const dates = weekOf(today).filter((d) => d <= today);
    const players = [{ uid: user.uid, username }, ...friends];
    Promise.all(players.map(async (p) => {
      const scores = await getUserDailyScoresForDates(p.uid, dates);
      return {
        uid: p.uid,
        name: p.username ?? 'Unknown',
        days: Object.fromEntries(Object.entries(scores).map(([date, s]) => [date, s.pct])),
      };
    }))
      .then((r) => { if (!cancelled) { setRows(r); setFailed(false); } })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [user, username, friends, today]);

  if (failed) return <p className="text-muted">This week’s scores couldn’t be loaded. Refresh to try again.</p>;
  if (!user || !today || !rows) return <div className="h-48 animate-pulse rounded-2xl bg-soft" />;

  const playedToday = rows.find((r) => r.uid === user.uid)?.days[today] !== undefined;
  // Friends' scores for today would give away how hard the quiz is.
  const hidden = (row: Row, date: string) => date === today && !playedToday && row.uid !== user.uid;
  const total = (row: Row) =>
    Object.entries(row.days).reduce((sum, [date, pct]) => sum + (hidden(row, date) ? 0 : pct), 0);
  const ranked = [...rows].sort((a, b) => total(b) - total(a));
  const someHidden = rows.some((r) => r.days[today] !== undefined && hidden(r, today));

  return (
    <section aria-label="This week">
      <ol className="flex flex-col gap-4">
        {ranked.map((row) => (
          <li key={row.uid}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-lg font-bold">
                {row.name}{row.uid === user.uid && <span className="font-medium text-muted"> (you)</span>}
              </span>
              <span className="text-2xl font-black tabular-nums">{total(row)}</span>
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {weekOf(today).map((date) => {
                const pct = row.days[date];
                const played = pct !== undefined;
                return (
                  <span
                    key={date}
                    className={`flex h-9 items-center justify-center rounded-[10px] font-bold tabular-nums ${
                      played ? 'text-on-day' : 'bg-soft text-muted'
                    }`}
                    style={played ? { background: dayColor(date) } : undefined}
                  >
                    <span className="sr-only">{weekdayName(date)}: </span>
                    {played ? (hidden(row, date) ? '?' : pct) : date < today ? '–' : ''}
                  </span>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
      {someHidden && <p className="mt-3 text-muted">Today’s scores stay hidden until you play.</p>}
    </section>
  );
}
