'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import type { Question } from '@/lib/questions';
import CountryMap from '@/components/map/CountryMap';
import PlayerActionSheet from '@/components/ui/PlayerActionSheet';
import { shuffleArray } from '@/lib/questions';
import { loadOrStartDailyProgress, saveDailyProgress, type DailyProgress } from '@/lib/dailyProgress';
import { useAuth } from '@/context/AuthContext';
import {
  getDailyScore,
  saveDailyScore,
  updateStreak,
  getDailyLeaderboard,
  type DailyLeaderboardEntry,
  type StreakInfo,
} from '@/lib/db';

type GameQuestion = Question & { shuffledOptions: string[] };
type Phase = 'checking' | 'playing' | 'done' | 'already-played';

function medal(rank: number) {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return `${rank}.`;
}

function formatTime(seconds: number | null) {
  if (seconds === null) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function pctColor(pct: number) {
  if (pct >= 80) return 'text-green-700 dark:text-green-400';
  if (pct >= 50) return 'text-amber-700 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
}

function ResultsView({
  score,
  total,
  pct,
  streakInfo,
  leaderboard,
  boardLoading,
  dateStr,
  currentUserId,
  isArchive,
  isGuest,
  alreadyPlayed,
  saveError,
  wrongAnswers = [],
}: {
  score: number;
  total: number;
  pct: number;
  streakInfo: StreakInfo | null;
  leaderboard: DailyLeaderboardEntry[];
  boardLoading: boolean;
  dateStr: string;
  currentUserId: string | undefined;
  isArchive: boolean;
  isGuest: boolean;
  alreadyPlayed: boolean;
  saveError: string | null;
  wrongAnswers?: { q: Question; selected: string }[];
}) {
  const message = pct >= 80 ? 'Great job!' : pct >= 50 ? 'Good effort!' : 'Keep practicing!';
  const [selectedPlayer, setSelectedPlayer] = useState<import('@/components/ui/PlayerActionSheet').PlayerTarget | null>(null);

  return (
    <div className="flex flex-col gap-8">
      <PlayerActionSheet player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />
      <div className="flex flex-col items-center text-center gap-3 py-6">
        <div className={`text-7xl font-bold tracking-tight ${pctColor(pct)}`}>{pct}%</div>
        <p className="text-xl font-semibold">{score} / {total} correct</p>
        <p className="text-zinc-600 dark:text-zinc-400">{message}</p>

        {alreadyPlayed && (
          <div className="flex flex-col items-center gap-1 mt-1">
            <p className="text-sm text-indigo-600 dark:text-indigo-400">You already completed this challenge</p>
            <p className="text-xs text-zinc-500">Next challenge at {(() => {
              const now = new Date();
              const midnight = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
              return midnight.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
            })()}</p>
          </div>
        )}
        {isArchive && (
          <p className="text-sm text-zinc-500 mt-1">Archive play — score not submitted to leaderboard</p>
        )}
        {isGuest && !isArchive && (
          <p className="text-sm text-zinc-500 mt-1">
            <Link href="/" className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors">Sign in</Link>
            {' '}to submit scores and track your streak
          </p>
        )}
        {saveError && (
          <p className="text-sm text-red-600 dark:text-red-400 mt-1">Failed to save: {saveError}</p>
        )}

        {streakInfo && streakInfo.currentStreak > 0 && (
          <div className="mt-2 px-5 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center gap-3">
            <span className="text-2xl font-bold">{streakInfo.currentStreak}</span>
            <div className="text-left">
              <p className="font-semibold leading-tight">
                {streakInfo.currentStreak === 1 ? 'day streak' : 'day streak'}
              </p>
              {streakInfo.currentStreak === streakInfo.longestStreak && streakInfo.currentStreak > 1 && (
                <p className="text-xs text-amber-700 dark:text-amber-300">Personal best!</p>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-3 mt-2 flex-wrap justify-center">
          {!isArchive && (
            <Link
              href="/leaderboard"
              className="px-5 py-2.5 rounded-lg bg-black/10 dark:bg-white/10 font-medium hover:bg-black/15 dark:hover:bg-white/15 transition-colors text-sm"
            >
              Full Leaderboard
            </Link>
          )}
          <Link
            href="/"
            className="px-5 py-2.5 rounded-lg border border-black/20 dark:border-white/20 font-medium hover:border-black/40 dark:hover:border-white/40 transition-colors text-sm"
          >
            Home
          </Link>
        </div>
      </div>

      {wrongAnswers.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">
            Missed — {wrongAnswers.length} {wrongAnswers.length === 1 ? 'question' : 'questions'}
          </h2>
          <div className="flex flex-col gap-3">
            {wrongAnswers.map(({ q, selected: wrong }, i) => (
              <div key={i} className="rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 px-4 py-4 flex flex-col gap-2.5">
                <p className="text-sm font-medium leading-snug">{q.question}</p>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-red-600 dark:text-red-400 font-medium">✗</span>
                    <span className="text-sm text-red-600 dark:text-red-400 line-through">{wrong}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-green-700 dark:text-green-400 font-medium">✓</span>
                    <span className="text-sm text-green-700 dark:text-green-400 font-medium">{q.answer}</span>
                  </div>
                </div>
                {q.explanation && (
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed border-t border-black/5 dark:border-white/5 pt-2.5">
                    {q.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {!isArchive && (
        <div className="flex flex-col gap-4">
          <h3 className="text-sm font-semibold text-zinc-500 uppercase tracking-widest">
            {dateStr === new Date().toISOString().slice(0, 10) ? "Today's leaderboard" : `${dateStr} leaderboard`}
          </h3>
          {boardLoading ? (
            <div className="flex flex-col gap-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-14 rounded-xl border border-black/10 dark:border-white/10 animate-pulse bg-black/5 dark:bg-white/5" />
              ))}
            </div>
          ) : leaderboard.length === 0 ? (
            <p className="text-sm text-zinc-600 italic">No scores yet</p>
          ) : (
            <div className="flex flex-col gap-2">
              {leaderboard.slice(0, 10).map((entry, i) => {
                const isYou = currentUserId === entry.userId;
                const clickable = !!entry.username;
                const baseCls = `flex items-center gap-4 rounded-xl border px-5 py-3 transition-colors ${
                  isYou ? 'border-indigo-500/40 bg-indigo-500/10 dark:bg-indigo-950/20' : 'border-black/10 dark:border-white/10'
                }`;
                const inner = (
                  <>
                    <span className="w-6 text-sm font-bold text-zinc-600 dark:text-zinc-400 flex-shrink-0">{medal(i + 1)}</span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm truncate ${isYou ? 'text-indigo-600 dark:text-indigo-400 font-medium' : 'text-zinc-700 dark:text-zinc-300'}`}>
                        {entry.username ?? 'Anonymous'}
                        {isYou && <span className="ml-2 text-xs text-indigo-600 dark:text-indigo-400">you</span>}
                      </p>
                      {formatTime(entry.timeTaken) && (
                        <p className="text-xs text-zinc-500 mt-0.5">{formatTime(entry.timeTaken)}</p>
                      )}
                    </div>
                    <span className={`text-lg font-bold tabular-nums flex-shrink-0 ${pctColor(entry.pct)}`}>
                      {entry.pct}%
                    </span>
                  </>
                );
                if (clickable) {
                  return (
                    <button key={entry.userId} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setSelectedPlayer({ username: entry.username!, userId: entry.userId, x: r.left, y: r.bottom }); }} className={`${baseCls} hover:border-black/30 dark:hover:border-white/30 w-full text-left`}>
                      {inner}
                    </button>
                  );
                }
                return <div key={entry.userId} className={baseCls}>{inner}</div>;
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function DailyGame({
  questions,
  dateStr,
  isArchive = false,
  onComplete,
}: {
  questions: Question[];
  dateStr: string;
  isArchive?: boolean;
  onComplete?: () => void;
}) {
  const { user, username, usernameLoading, loading: authLoading } = useAuth();
  const scoreSaved = useRef(false);
  const startTime = useRef<number | null>(null);
  const progress = useRef<DailyProgress | null>(null);
  const checkedFor = useRef<string | null>(null); // uid whose existing score has been looked up
  const feedbackRef = useRef<HTMLDivElement>(null);
  const [elapsed, setElapsed] = useState(0);

  const [round] = useState<GameQuestion[]>(() =>
    questions.map((q) => ({ ...q, shuffledOptions: shuffleArray(q.options) }))
  );
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [showPlus, setShowPlus] = useState(false);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [wrongAnswers, setWrongAnswers] = useState<{ q: Question; selected: string }[]>([]);
  const [fading, setFading] = useState(false);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<Phase>('checking');

  const [existingScore, setExistingScore] = useState<{ score: number; total: number; pct: number } | null>(null);
  const [streakInfo, setStreakInfo] = useState<StreakInfo | null>(null);
  const [leaderboard, setLeaderboard] = useState<DailyLeaderboardEntry[]>([]);
  const [boardLoading, setBoardLoading] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (isArchive) { setPhase('playing'); return; }

    let cancelled = false;

    function resume() {
      const saved = loadOrStartDailyProgress(dateStr, user?.uid, questions);
      const results = saved.selections.map((s, i) => s === questions[i].answer);
      progress.current = saved;
      startTime.current = saved.startedAt;
      setElapsed(Math.floor((Date.now() - saved.startedAt) / 1000));
      setAnswers(results);
      setScore(results.filter(Boolean).length);
      setWrongAnswers(
        saved.selections
          .map((s, i) => ({ q: questions[i], selected: s }))
          .filter((_, i) => !results[i]),
      );
      setIndex(Math.min(saved.selections.length, questions.length - 1));
      setSelected(null);
      setFading(false);
      setPhase(saved.selections.length >= questions.length ? 'done' : 'playing');
    }

    if (!user) { resume(); return; }

    setPhase('checking');
    getDailyScore(user.uid, dateStr)
      .then((existing) => {
        if (cancelled) return;
        checkedFor.current = user.uid;
        if (existing) {
          setExistingScore({ score: existing.score, total: existing.total, pct: existing.pct });
          setBoardLoading(true);
          getDailyLeaderboard(dateStr).then(setLeaderboard).finally(() => setBoardLoading(false));
          setPhase('already-played');
        } else {
          resume();
        }
      })
      .catch(() => {
        if (cancelled) return;
        checkedFor.current = user.uid;
        resume();
      });
    return () => { cancelled = true; };
  }, [authLoading, user, dateStr, isArchive, questions]);

  useEffect(() => {
    if (phase === 'playing' && startTime.current === null) {
      startTime.current = Date.now();
    }
    if ((phase === 'done' || phase === 'already-played') && !isArchive) {
      onComplete?.();
    }
  }, [phase]);

  useEffect(() => {
    if (selected !== null && feedbackRef.current) {
      const rect = feedbackRef.current.getBoundingClientRect();
      const clearance = window.innerHeight - 88; // 88px = sticky bar + padding
      if (rect.bottom > clearance) {
        window.scrollBy({ top: rect.bottom - clearance, behavior: 'smooth' });
      }
    }
  }, [selected]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - (startTime.current ?? Date.now())) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'done' || scoreSaved.current || isArchive) return;
    // Wait for the existing-score check, so signing in never overwrites a saved score,
    // and for the username, so new players don't show up as Anonymous.
    if (!user || usernameLoading || !username || checkedFor.current !== user.uid) return;
    scoreSaved.current = true;

    const pct = Math.round((score / round.length) * 100);
    const finishedAt = progress.current?.finishedAt ?? Date.now();
    const timeTaken = startTime.current ? Math.round((finishedAt - startTime.current) / 1000) : 0;
    setBoardLoading(true);
    Promise.all([
      saveDailyScore(user.uid, dateStr, { score, total: round.length, pct, timeTaken }, username),
      updateStreak(user.uid, dateStr),
    ])
      .then(([, streak]) => {
        setStreakInfo(streak);
        return getDailyLeaderboard(dateStr);
      })
      .then(setLeaderboard)
      .catch((err) => setSaveError(err?.message ?? 'Failed to save'))
      .finally(() => setBoardLoading(false));
  }, [phase, user, username, usernameLoading, score, round.length, dateStr, isArchive]);

  const advance = useCallback(() => {
    if (fading) return;
    setFading(true);
    setTimeout(() => {
      const correct = selected === round[index].answer;
      setAnswers((prev) => [...prev, correct]);
      if (!correct && selected) setWrongAnswers((prev) => [...prev, { q: round[index], selected }]);
      if (index + 1 >= round.length) {
        setPhase('done');
      } else {
        setIndex((i) => i + 1);
        setSelected(null);
        setFading(false);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }, 150);
  }, [fading, index, round.length, selected, round]);

  const handleSelect = useCallback(
    (option: string) => {
      if (selected !== null) return;
      const correct = option === round[index].answer;
      if (correct) {
        setScore((s) => s + 1);
        setShowPlus(true);
        setTimeout(() => setShowPlus(false), 750);
      }
      setSelected(option);
      if (progress.current) {
        const selections = [...progress.current.selections, option];
        progress.current = {
          ...progress.current,
          selections,
          finishedAt: selections.length >= round.length ? Date.now() : null,
        };
        saveDailyProgress(dateStr, user?.uid, progress.current);
      }
    },
    [selected, round, index, dateStr, user],
  );

  if (phase === 'checking') {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (phase === 'done' || phase === 'already-played') {
    const display =
      phase === 'already-played' && existingScore
        ? existingScore
        : { score, total: round.length, pct: Math.round((score / round.length) * 100) };

    return (
      <ResultsView
        {...display}
        streakInfo={streakInfo}
        leaderboard={leaderboard}
        boardLoading={boardLoading}
        dateStr={dateStr}
        currentUserId={user?.uid}
        isArchive={isArchive}
        isGuest={!user}
        alreadyPlayed={phase === 'already-played'}
        saveError={saveError}
        wrongAnswers={phase === 'done' ? wrongAnswers : []}
      />
    );
  }

  const current = round[index];
  const answered = selected !== null;
  const isCorrect = selected === current.answer;
  const isLast = index + 1 >= round.length;

  return (
    <>
      <div className={`flex flex-col gap-6 ${answered ? 'pb-28' : 'pb-4'}`}>
        <div className="flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400">
          <span>Question {index + 1} of {round.length}</span>
          <div className="flex items-center gap-3">
            <span className="tabular-nums">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</span>
            <div className="relative">
              <span>{score} correct</span>
              {showPlus && (
                <span className="absolute inset-x-0 -top-5 text-center text-green-700 dark:text-green-400 font-bold pointer-events-none animate-float-up">
                  +1
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-1.5 py-0.5">
          {round.map((_, i) => {
            const result = answers[i];
            return (
              <div
                key={i}
                className={`rounded-full transition-all duration-300 ${
                  i < index
                    ? result === true
                      ? 'w-2.5 h-2.5 bg-green-500'
                      : 'w-2.5 h-2.5 bg-red-500'
                    : i === index
                    ? 'w-3 h-3 bg-black/50 dark:bg-white/50'
                    : 'w-2 h-2 bg-black/10 dark:bg-white/10'
                }`}
              />
            );
          })}
        </div>

        <div className={`flex flex-col gap-6 transition-opacity duration-150 ${fading ? 'opacity-0' : 'opacity-100'}`}>
          <p className="text-xl font-semibold leading-snug">{current.question}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {current.shuffledOptions.map((option) => {
              let style = 'border border-black/10 dark:border-white/10 hover:border-black/30 dark:hover:border-white/30 cursor-pointer';
              if (answered) {
                if (option === current.answer) style = 'border-2 border-green-500 bg-green-500/10 dark:bg-green-950/40 text-green-700 dark:text-green-400';
                else if (option === selected) style = 'border-2 border-red-500 bg-red-500/10 dark:bg-red-950/40 text-red-600 dark:text-red-400';
                else style = 'border border-black/5 dark:border-white/5 opacity-40';
              }
              return (
                <button
                  key={option}
                  onClick={() => handleSelect(option)}
                  disabled={answered}
                  className={`rounded-xl p-5 text-left font-medium transition-all duration-300 ${style}`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {answered && (
            <div ref={feedbackRef} className="flex flex-col gap-3">
              {current.explanation && (
                <div className="rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {current.explanation}
                </div>
              )}
              {current.geoName && <CountryMap geoName={current.geoName} />}
            </div>
          )}
        </div>
      </div>

      {answered && (
        <div
          className={`fixed bottom-0 left-0 right-0 z-50 border-t px-4 py-3 flex items-center justify-between gap-4 transition-all duration-300 animate-fade-in ${
            isCorrect
              ? 'border-green-500/30 bg-green-100/95 dark:bg-green-950/90'
              : 'border-red-500/30 bg-red-100/95 dark:bg-red-950/90'
          }`}
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <p className={`font-semibold text-sm ${isCorrect ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            {isCorrect ? 'Correct!' : `Answer: ${current.answer}`}
          </p>
          <button
            onClick={advance}
            className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 active:bg-indigo-700 font-medium transition-colors text-sm shrink-0"
          >
            {isLast ? 'See Results' : 'Next Question'}
          </button>
        </div>
      )}
    </>
  );
}
