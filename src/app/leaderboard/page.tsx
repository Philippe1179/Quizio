'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import Nav from '@/components/ui/Nav';
import PlayerActionSheet from '@/components/ui/PlayerActionSheet';
import { useAuth } from '@/context/AuthContext';
import {
  getDailyLeaderboard, getStreak, getHallOfFame,
  getFriends, getAllSurvivalLeaderboards,
  getUserDailyScoresWithRank,
  type DailyLeaderboardEntry, type StreakInfo, type HallOfFameEntry,
  type FriendEntry, type SurvivalEntry,
} from '@/lib/db';
import { categories } from '@/lib/categories';
import { monthDay } from '@/lib/days';

type Tab = 'today' | 'all-time' | 'survival';

function formatTime(seconds: number | null) {
  if (seconds === null) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function pctColor(pct: number) {
  if (pct >= 80) return 'text-good';
  if (pct >= 50) return 'text-warn';
  return 'text-bad';
}

function getPastDays(todayUTC: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(todayUTC + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() - (i + 1));
    return d.toISOString().slice(0, 10);
  });
}

function DailyEntryRow({
  entry, rank, selfUid, onPlayerClick,
}: {
  entry: DailyLeaderboardEntry;
  rank: number;
  selfUid?: string;
  onPlayerClick?: (p: import('@/components/ui/PlayerActionSheet').PlayerTarget) => void;
}) {
  const isYou = selfUid === entry.userId;
  const clickable = !!entry.username && !!onPlayerClick;

  const baseCls = `flex items-center gap-4 rounded-xl border px-5 py-4 transition-colors ${
    isYou ? 'border-ink bg-day/25' : 'border-line'
  }`;

  const inner = (
    <>
      <span className="w-8 text-center text-sm font-bold text-muted flex-shrink-0">{rank}</span>
      <div className="flex-1 min-w-0">
        <p className={`font-medium text-sm truncate ${isYou ? 'text-ink' : ''}`}>
          {entry.username ?? 'Anonymous'}
          {isYou && <span className="ml-2 text-xs text-ink">you</span>}
        </p>
        <p className="text-xs text-muted mt-0.5">
          {entry.score} / {entry.total} correct{formatTime(entry.timeTaken) ? ` · ${formatTime(entry.timeTaken)}` : ''}
        </p>
      </div>
      <span className={`text-2xl font-bold tabular-nums flex-shrink-0 ${pctColor(entry.pct)}`}>{entry.pct}</span>
    </>
  );

  if (clickable) {
    return (
      <button
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          onPlayerClick({ username: entry.username!, userId: entry.userId, x: r.left, y: r.bottom });
        }}
        className={`${baseCls} hover:border-ink w-full text-left`}
      >
        {inner}
      </button>
    );
  }
  return <div className={baseCls}>{inner}</div>;
}

function LeaderboardPageInner() {
  const { user, loading: authLoading } = useAuth();
  const today = new Date().toISOString().slice(0, 10);
  const searchParams = useSearchParams();

  const [tab, setTab] = useState<Tab>(() => {
    const t = searchParams.get('tab');
    return (t === 'today' || t === 'all-time' || t === 'survival') ? t : 'today';
  });
  const [friendsOnly, setFriendsOnly] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<import('@/components/ui/PlayerActionSheet').PlayerTarget | null>(null);

  // Today
  const [entries, setEntries] = useState<DailyLeaderboardEntry[]>([]);
  const [todayLoading, setTodayLoading] = useState(true);
  const [streak, setStreak] = useState<StreakInfo | null>(null);

  // All-time
  const [hallOfFame, setHallOfFame] = useState<HallOfFameEntry[]>([]);
  const [allTimeLoading, setAllTimeLoading] = useState(true);

  // Survival
  const [survivalBoards, setSurvivalBoards] = useState<Record<string, SurvivalEntry[]>>({});
  const [survivalLoading, setSurvivalLoading] = useState(true);

  // Past daily challenges
  const pastDates30 = getPastDays(today, 30);
  const [userPastScores, setUserPastScores] = useState<Record<string, { entry: DailyLeaderboardEntry; rank: number }>>({});
  const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set());
  const [expandedEntriesMap, setExpandedEntriesMap] = useState<Record<string, DailyLeaderboardEntry[]>>({});
  const [expandedLoadingSet, setExpandedLoadingSet] = useState<Set<string>>(new Set());

  // Friends
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(true);

  const friendUidSet = new Set([
    ...(user ? [user.uid] : []),
    ...friends.map((f) => f.uid),
  ]);

  useEffect(() => {
    if (authLoading) return;

    getDailyLeaderboard(today)
      .then(setEntries)
      .catch((err) => console.error('Failed to load leaderboard:', err))
      .finally(() => setTodayLoading(false));

    if (user) {
      getStreak(user.uid).then(setStreak).catch(() => {});
    }

    getHallOfFame()
      .then(setHallOfFame)
      .catch(() => {})
      .finally(() => setAllTimeLoading(false));

    getAllSurvivalLeaderboards(categories.map((c) => c.id))
      .then(setSurvivalBoards)
      .catch(() => {})
      .finally(() => setSurvivalLoading(false));

    if (user) {
      getUserDailyScoresWithRank(user.uid, getPastDays(today, 30))
        .then(setUserPastScores)
        .catch(() => {});

      getFriends(user.uid)
        .then(setFriends)
        .catch(() => {})
        .finally(() => setFriendsLoading(false));
    } else {
      setFriendsLoading(false);
    }
  }, [authLoading, user, today]);

  function fetchDateEntries(date: string) {
    if (expandedEntriesMap[date] !== undefined) return;
    setExpandedLoadingSet((prev) => new Set([...prev, date]));
    getDailyLeaderboard(date)
      .then((entries) => setExpandedEntriesMap((prev) => ({ ...prev, [date]: entries })))
      .catch(() => setExpandedEntriesMap((prev) => ({ ...prev, [date]: [] })))
      .finally(() => setExpandedLoadingSet((prev) => { const n = new Set(prev); n.delete(date); return n; }));
  }

  function handleDateClick(date: string) {
    if (expandedDates.has(date)) {
      setExpandedDates((prev) => { const n = new Set(prev); n.delete(date); return n; });
      return;
    }
    setExpandedDates((prev) => new Set([...prev, date]));
    fetchDateEntries(date);
  }

  function handleToggleAll() {
    const allExpanded = pastDates30.every((d) => expandedDates.has(d));
    if (allExpanded) {
      setExpandedDates(new Set());
    } else {
      setExpandedDates(new Set(pastDates30));
      pastDates30.forEach(fetchDateEntries);
    }
  }

  function filterByFriends<T extends { userId: string }>(list: T[]): T[] {
    if (!friendsOnly || !user) return list;
    return list.filter((e) => friendUidSet.has(e.userId));
  }

  function FriendsEmptyState() {
    if (friendsLoading) return (
      <div className="flex flex-col gap-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-16 rounded-xl border border-line animate-pulse bg-soft" />
        ))}
      </div>
    );
    return (
      <div className="rounded-xl border border-line p-10 text-center flex flex-col gap-2">
        <p className="text-muted text-sm">None of your friends have scores here yet.</p>
        <Link href="/friends" className="text-sm text-ink hover:text-ink transition-colors">
          Manage friends &rarr;
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <PlayerActionSheet player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />
      <Nav backHref="/friends" />
      <main className="max-w-2xl mx-auto px-6 py-12 flex flex-col gap-8">

        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-3xl font-black tracking-tight">Everyone</h1>
            <p className="mt-1 text-muted">{monthDay(today)}</p>
          </div>
          <Link
            href="/daily"
            className="text-sm font-medium px-4 py-2 rounded-xl bg-ink text-paper hover:opacity-85 transition-colors"
          >
            Play today
          </Link>
        </div>

        {/* Tab bar */}
        <div className="flex border-b border-line">
          {(['today', 'all-time', 'survival'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
                tab === t
                  ? 'border-ink text-ink'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {t === 'all-time' ? 'All-time' : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* Friends filter */}
        {user && (
          <div className="flex items-center justify-between -mt-4">
            <div className="flex items-center gap-1 bg-soft rounded-full p-1">
              <button
                onClick={() => setFriendsOnly(false)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  !friendsOnly ? 'bg-line text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                Everyone
              </button>
              <button
                onClick={() => setFriendsOnly(true)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  friendsOnly ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
                }`}
              >
                Friends
              </button>
            </div>
            <Link href="/friends" className="text-xs text-muted hover:text-ink transition-colors">
              Manage friends &rarr;
            </Link>
          </div>
        )}

        {/* ── Today ── */}
        {tab === 'today' && (
          <>
            {streak && (streak.currentStreak > 0 || streak.longestStreak > 0) && (
              <div className="rounded-xl border border-warn/40 bg-warn/10 px-5 py-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted mb-1">Current streak</p>
                  <p className="text-2xl font-bold text-warn">
                    {streak.currentStreak} {streak.currentStreak === 1 ? 'day' : 'days'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted mb-1">Longest</p>
                  <p className="text-2xl font-bold text-ink">{streak.longestStreak} {streak.longestStreak === 1 ? 'day' : 'days'}</p>
                </div>
              </div>
            )}

            <section className="flex flex-col gap-4">
              <h2 className="text-lg font-extrabold">Today’s rankings</h2>

              {todayLoading ? (
                <div className="flex flex-col gap-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-16 rounded-xl border border-line animate-pulse bg-soft" />
                  ))}
                </div>
              ) : (() => {
                const filtered = filterByFriends(entries);
                if (filtered.length === 0) {
                  return friendsOnly ? <FriendsEmptyState /> : (
                    <div className="rounded-xl border border-line p-12 text-center flex flex-col gap-3">
                      <p className="text-muted">No scores yet for today</p>
                      <Link href="/daily" className="text-sm text-ink hover:text-ink transition-colors">
                        Be the first to play &rarr;
                      </Link>
                    </div>
                  );
                }
                return (
                  <div className="flex flex-col gap-2">
                    {filtered.slice(0, 10).map((entry, i) => (
                      <DailyEntryRow key={entry.userId} entry={entry} rank={i + 1} selfUid={user?.uid} onPlayerClick={setSelectedPlayer} />
                    ))}
                  </div>
                );
              })()}
            </section>
          </>
        )}

        {/* ── All-time ── */}
        {tab === 'all-time' && (
          <>
            {allTimeLoading ? (
              <div className="flex flex-col gap-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 rounded-xl border border-line animate-pulse bg-soft" />
                ))}
              </div>
            ) : (() => {
              const filtered = filterByFriends(hallOfFame);
              return filtered.length > 0 ? (
                <section className="flex flex-col gap-4">
                  <h2 className="text-lg font-extrabold">Longest streaks</h2>
                  <div className="flex flex-col gap-2">
                    {filtered.map((entry, i) => {
                      const isYou = user?.uid === entry.userId;
                      const baseCls = `flex items-center gap-4 rounded-xl border px-5 py-4 transition-colors ${
                        isYou ? 'border-ink bg-day/25' : 'border-line'
                      }`;
                      const inner = (
                        <>
                          <span className="w-8 text-center text-sm font-bold text-muted flex-shrink-0">{i + 1}</span>
                          <div className="flex-1 min-w-0">
                            <p className={`font-medium text-sm truncate ${isYou ? 'text-ink' : ''}`}>
                              {entry.username ?? 'Anonymous'}
                              {isYou && <span className="ml-2 text-xs text-ink">you</span>}
                            </p>
                            {entry.currentStreak > 0 && (
                              <p className="text-xs text-warn mt-0.5">{entry.currentStreak} {entry.currentStreak === 1 ? 'day' : 'days'} and counting</p>
                            )}
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-2xl font-bold text-warn tabular-nums">{entry.longestStreak}</p>
                            <p className="text-xs text-muted">best streak</p>
                          </div>
                        </>
                      );
                      if (entry.username) {
                        return (
                          <button key={entry.userId} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setSelectedPlayer({ username: entry.username!, userId: entry.userId, x: r.left, y: r.bottom }); }} className={`${baseCls} hover:border-ink w-full text-left`}>
                            {inner}
                          </button>
                        );
                      }
                      return <div key={entry.userId} className={baseCls}>{inner}</div>;
                    })}
                  </div>
                </section>
              ) : friendsOnly ? <FriendsEmptyState /> : null;
            })()}

            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold">Past quizzes</h2>
                <button
                  onClick={handleToggleAll}
                  className="text-xs text-muted hover:text-ink transition-colors"
                >
                  {pastDates30.every((d) => expandedDates.has(d)) ? 'Hide all' : 'Show all'}
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {pastDates30.map((date) => {
                  const userScore = userPastScores[date];
                  const isExpanded = expandedDates.has(date);
                  const isLoading = expandedLoadingSet.has(date);
                  const dateEntries = expandedEntriesMap[date] ?? [];
                  return (
                    <div key={date} className="rounded-xl border border-line overflow-hidden">
                      <button
                        onClick={() => handleDateClick(date)}
                        className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-soft transition-colors text-left"
                      >
                        <span className="flex-1 font-bold">{monthDay(date)}</span>
                        {userScore !== undefined && (
                          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full bg-soft border border-line ${pctColor(userScore.entry.pct)}`}>
                            #{userScore.rank} · {userScore.entry.pct} points
                          </span>
                        )}
                        <ChevronDown className={`w-4 h-4 text-muted flex-shrink-0 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                      </button>

                      {isExpanded && (
                        <div className="border-t border-line px-5 py-4 flex flex-col gap-3">
                          <Link
                            href={`/daily/${date}`}
                            className="self-start text-xs font-medium text-ink hover:text-ink transition-colors"
                          >
                            Play this quiz &rarr;
                          </Link>
                          <div className="flex flex-col gap-2">
                            {isLoading ? (
                              [...Array(3)].map((_, i) => (
                                <div key={i} className="h-12 rounded-xl bg-soft animate-pulse" />
                              ))
                            ) : (() => {
                              const filtered = filterByFriends(dateEntries);
                              if (filtered.length === 0) return <p className="text-sm text-muted py-2">No scores for this day.</p>;
                              return filtered.slice(0, 10).map((entry, i) => {
                                const isYou = user?.uid === entry.userId;
                                const baseCls = `flex items-center gap-3 rounded-xl px-4 py-2.5 w-full text-left transition-colors ${isYou ? 'bg-day/25 border border-ink' : 'bg-soft hover:bg-line'}`;
                                const inner = (
                                  <>
                                    <span className="w-6 text-center text-xs font-bold text-muted flex-shrink-0">{i + 1}</span>
                                    <p className={`flex-1 text-sm truncate ${isYou ? 'text-ink font-medium' : ''}`}>
                                      {entry.username ?? 'Anonymous'}
                                      {isYou && <span className="ml-2 text-xs">you</span>}
                                    </p>
                                    <span className={`text-sm font-bold tabular-nums flex-shrink-0 ${pctColor(entry.pct)}`}>{entry.pct}</span>
                                  </>
                                );
                                if (entry.username) {
                                  return (
                                    <button key={entry.userId} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setSelectedPlayer({ username: entry.username!, userId: entry.userId, x: r.left, y: r.bottom }); }} className={baseCls}>
                                      {inner}
                                    </button>
                                  );
                                }
                                return <div key={entry.userId} className={baseCls}>{inner}</div>;
                              });
                            })()}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* ── Survival ── */}
        {tab === 'survival' && (
          survivalLoading ? (
            <div className="flex flex-col gap-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 rounded-xl border border-line animate-pulse bg-soft" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-8">
              {categories.map(({ id, label }) => {
                const filtered = filterByFriends(survivalBoards[id] ?? []);
                return (
                  <section key={id} className="flex flex-col gap-3">
                    <h2 className="text-lg font-extrabold">
                      {label}
                    </h2>
                    {filtered.length === 0 ? (
                      friendsOnly
                        ? <p className="text-sm text-muted px-1">None of your friends have scores here yet.</p>
                        : <p className="text-sm text-muted px-1">No scores yet</p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {filtered.map((entry, i) => {
                          const isYou = user?.uid === entry.userId;
                          const baseCls = `flex items-center gap-4 rounded-xl border px-5 py-4 transition-colors ${
                            isYou ? 'border-ink bg-day/25' : 'border-line'
                          }`;
                          const inner = (
                            <>
                              <span className="w-8 text-center text-sm font-bold text-muted flex-shrink-0">{i + 1}</span>
                              <div className="flex-1 min-w-0">
                                <p className={`font-medium text-sm truncate ${isYou ? 'text-ink' : ''}`}>
                                  {entry.username ?? 'Anonymous'}
                                  {isYou && <span className="ml-2 text-xs text-ink">you</span>}
                                </p>
                              </div>
                              <div className="text-right flex-shrink-0">
                                <p className="text-2xl font-bold tabular-nums text-bad">{entry.score}</p>
                                <p className="text-xs text-muted">streak</p>
                              </div>
                            </>
                          );
                          if (entry.username) {
                            return (
                              <button key={entry.userId} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setSelectedPlayer({ username: entry.username!, userId: entry.userId, x: r.left, y: r.bottom }); }} className={`${baseCls} hover:border-ink w-full text-left`}>
                                {inner}
                              </button>
                            );
                          }
                          return <div key={entry.userId} className={baseCls}>{inner}</div>;
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )
        )}

      </main>
    </div>
  );
}

export default function LeaderboardPage() {
  return (
    <Suspense>
      <LeaderboardPageInner />
    </Suspense>
  );
}
