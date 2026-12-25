'use client';

import { useEffect, useState } from 'react';
import { getDailyLeaderboard, type DailyLeaderboardEntry } from '@/lib/db';

export default function ArchiveLeaderboard({ dateStr }: { dateStr: string }) {
  const [entries, setEntries] = useState<DailyLeaderboardEntry[] | null>(null);

  useEffect(() => {
    getDailyLeaderboard(dateStr).then(setEntries).catch(() => setEntries([]));
  }, [dateStr]);

  return (
    <section className="mx-auto max-w-2xl px-5 py-8">
      <h2 className="text-2xl font-extrabold">How everyone did that day</h2>
      {!entries ? (
        <div className="mt-3 h-40 animate-pulse rounded-2xl bg-soft" />
      ) : entries.length === 0 ? (
        <p className="mt-1 text-muted">Nobody played that day.</p>
      ) : (
        <ol className="mt-1">
          {entries.slice(0, 10).map((entry, i) => (
            <li key={entry.userId} className="flex min-h-14 items-center gap-3 border-b-[1.5px] border-line">
              <span className="w-6 font-bold tabular-nums text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-lg font-bold">{entry.username ?? 'Anonymous'}</span>
              <span className="text-2xl font-black tabular-nums">{entry.pct}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
