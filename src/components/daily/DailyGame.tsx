'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import type { Question } from '@/lib/questions';
import { Check, X } from 'lucide-react';
import CountryMap from '@/components/map/CountryMap';
import FriendsToday from '@/components/daily/FriendsToday';
import PlayerActionSheet, { type PlayerTarget } from '@/components/ui/PlayerActionSheet';
import Ring, { marksToSlices } from '@/components/ui/Ring';
import SignInButton from '@/components/ui/SignInButton';
import { shuffleArray } from '@/lib/questions';
import { monthDay, nextQuizTime } from '@/lib/days';
import { loadOrStartDailyProgress, peekDailyProgress, saveDailyProgress, type DailyProgress } from '@/lib/dailyProgress';
import { useAuth } from '@/context/AuthContext';
import {
  getDailyScore,
  saveDailyResult,
  getDailyLeaderboard,
  getStreak,
  type DailyLeaderboardEntry,
  type StreakInfo,
} from '@/lib/db';

type GameQuestion = Question & { shuffledOptions: string[] };
type Phase = 'checking' | 'playing' | 'done' | 'already-played';

function formatTime(seconds: number | null) {
  if (seconds === null) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

type Marks = (boolean | undefined)[];

function headline(pct: number) {
  if (pct === 100) return 'Perfect score!';
  if (pct >= 80) return 'That’s a strong one';
  if (pct >= 50) return 'Solid effort';
  return 'Tough one today';
}

const solidButton = 'inline-flex min-h-14 items-center justify-center rounded-[18px] bg-on-day px-5 text-lg font-extrabold text-white';
const outlineButton = 'inline-flex min-h-14 items-center justify-center rounded-[18px] border-[2.5px] border-on-day px-5 text-lg font-extrabold';

function ShareButton({ dateStr, pct, marks, streak }: { dateStr: string; pct: number; marks: Marks; streak: number }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const text = [
      `Quizio, ${monthDay(dateStr)}`,
      `${pct}/100${marks.length ? `  ${marks.map((m) => (m ? '●' : '○')).join('')}` : ''}`,
      ...(streak > 1 ? [`${streak} days in a row`] : []),
      window.location.origin,
    ].join('\n');
    // Phones get their share sheet. Elsewhere, copying is quicker.
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ text }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  }

  return (
    <button type="button" onClick={share} className={solidButton}>
      <span aria-live="polite">{copied ? 'Copied' : 'Share result'}</span>
    </button>
  );
}

function ResultsView({
  score,
  total,
  pct,
  timeTaken,
  marks,
  streakInfo,
  leaderboard,
  boardLoading,
  dateStr,
  currentUserId,
  isArchive,
  isGuest,
  saveError,
  wrongAnswers,
}: {
  score: number;
  total: number;
  pct: number;
  timeTaken: number | null;
  marks: Marks;
  streakInfo: StreakInfo | null;
  leaderboard: DailyLeaderboardEntry[];
  boardLoading: boolean;
  dateStr: string;
  currentUserId: string | undefined;
  isArchive: boolean;
  isGuest: boolean;
  saveError: string | null;
  wrongAnswers: { q: Question; selected: string }[];
}) {
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerTarget | null>(null);
  const streak = streakInfo?.currentStreak ?? 0;

  return (
    <>
      <PlayerActionSheet player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />
      <div className="rounded-b-[36px] bg-day text-on-day">
        <div className="mx-auto flex max-w-2xl flex-col items-center px-5 pb-8 pt-3 text-center">
          <h1 className="text-4xl font-black leading-none tracking-tight">{headline(pct)}</h1>
          <p className="mt-2 text-lg font-medium">
            {score} of {total} right{timeTaken !== null && ` in ${formatTime(timeTaken)}`}
          </p>
          <Ring
            tail
            slices={marks.length ? marksToSlices(marks, total) : [{ weight: 1, won: pct / 100 }]}
            label={`You scored ${pct} out of 100`}
            className="my-5 w-56"
          >
            <span className="text-7xl font-black leading-none tracking-tighter">{pct}</span>
          </Ring>
          {isArchive ? (
            <p className="mb-4 font-medium">This was a past quiz, so it doesn’t count for your streak.</p>
          ) : isGuest ? (
            <p className="mb-4 font-medium">Sign in to save this score and start a streak.</p>
          ) : streak > 0 ? (
            <p className="mb-4 font-medium">
              {streak === 1 ? 'Day one of a new streak' : `${streak} days in a row`}
              {streak > 1 && streak === streakInfo?.longestStreak ? ', your best yet' : ''}. Next quiz at {nextQuizTime()}.
            </p>
          ) : null}
          {saveError && <p role="alert" className="mb-4 font-bold">Your score didn’t save: {saveError}</p>}
          <div className="flex w-full max-w-md flex-wrap justify-center gap-2.5 *:flex-1 *:whitespace-nowrap">
            {isArchive ? (
              <Link href="/daily" className={solidButton}>Back to today</Link>
            ) : (
              <>
                <ShareButton dateStr={dateStr} pct={pct} marks={marks} streak={streak} />
                {isGuest
                  ? <SignInButton className={outlineButton} />
                  : <Link href="/friends" className={outlineButton}>See the week</Link>}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-2xl flex-col gap-10 px-5 py-8">
        {!isArchive && !isGuest && (
          <FriendsToday dateStr={dateStr} title="How your friends did" mine={{ pct, timeTaken }} />
        )}

        {wrongAnswers.length > 0 && (
          <section>
            <h2 className="text-2xl font-extrabold">
              {wrongAnswers.length === 1 ? 'The one you missed' : `The ${wrongAnswers.length} you missed`}
            </h2>
            <ul>
              {wrongAnswers.map(({ q, selected: wrong }) => (
                <li key={q.id} className="border-b-[1.5px] border-line py-4">
                  <p className="text-lg font-bold leading-snug">{q.question}</p>
                  <p className="mt-1"><strong>{q.answer}</strong>, not {wrong}.</p>
                  {q.explanation && <p className="mt-1 text-muted">{q.explanation}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {!isArchive && (
          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-2xl font-extrabold">Everyone today</h2>
              <Link href="/leaderboard" className="font-bold underline underline-offset-4">All rankings</Link>
            </div>
            {boardLoading ? (
              <div className="mt-3 h-40 animate-pulse rounded-2xl bg-soft" />
            ) : leaderboard.length === 0 ? (
              <p className="mt-2 text-muted">No scores yet.</p>
            ) : (
              <ol className="mt-1">
                {leaderboard.slice(0, 10).map((entry, i) => {
                  const isYou = currentUserId === entry.userId;
                  const row = (
                    <>
                      <span className="w-6 font-bold tabular-nums text-muted">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-lg font-bold">
                        {entry.username ?? 'Anonymous'}{isYou && <span className="font-medium text-muted"> (you)</span>}
                      </span>
                      <span className="tabular-nums text-muted">{formatTime(entry.timeTaken)}</span>
                      <span className="w-12 text-right text-2xl font-black tabular-nums">{entry.pct}</span>
                    </>
                  );
                  const rowClass = 'flex min-h-14 w-full items-center gap-3 border-b-[1.5px] border-line text-left';
                  return (
                    <li key={entry.userId}>
                      {entry.username ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            const r = e.currentTarget.getBoundingClientRect();
                            setSelectedPlayer({ username: entry.username!, userId: entry.userId, x: r.left, y: r.bottom });
                          }}
                          className={rowClass}
                        >
                          {row}
                        </button>
                      ) : (
                        <div className={rowClass}>{row}</div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        )}
      </div>
    </>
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
  const nextRef = useRef<HTMLButtonElement>(null);
  const [elapsed, setElapsed] = useState(0);

  const [round] = useState<GameQuestion[]>(() =>
    questions.map((q) => ({ ...q, shuffledOptions: shuffleArray(q.options) }))
  );
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [wrongAnswers, setWrongAnswers] = useState<{ q: Question; selected: string }[]>([]);
  const [fading, setFading] = useState(false);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<Phase>('checking');

  const [existingScore, setExistingScore] = useState<DailyLeaderboardEntry | null>(null);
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
      setElapsed(Math.round(((saved.finishedAt ?? Date.now()) - saved.startedAt) / 1000));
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
          setExistingScore(existing);
          // This browser may still have the answers, for the ring and the review.
          const saved = peekDailyProgress(dateStr, user.uid, questions);
          if (saved?.selections.length === questions.length) {
            const results = saved.selections.map((s, i) => s === questions[i].answer);
            if (results.filter(Boolean).length === existing.score) {
              setAnswers(results);
              setWrongAnswers(saved.selections
                .map((s, i) => ({ q: questions[i], selected: s }))
                .filter((_, i) => !results[i]));
            }
          }
          getStreak(user.uid).then(setStreakInfo).catch(() => {});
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

  // Bring the explanation and the next button into view, ready for Enter.
  useEffect(() => {
    if (selected === null) return;
    nextRef.current?.focus({ preventScroll: true });
    nextRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selected]);

  useEffect(() => {
    // The clock stops with the last answer.
    if (phase !== 'playing' || (selected !== null && index + 1 >= round.length)) return;
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - (startTime.current ?? Date.now())) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, selected, index, round.length]);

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
    saveDailyResult(user.uid, dateStr, { score, total: round.length, pct, timeTaken }, username)
      .then((streak) => {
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
        window.scrollTo({ top: 0, behavior: 'instant' });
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
      if (correct) setScore((s) => s + 1);
      setSelected(option);
      if (progress.current) {
        const selections = [...progress.current.selections, option];
        progress.current = {
          ...progress.current,
          selections,
          finishedAt: selections.length >= round.length ? Date.now() : null,
        };
        saveDailyProgress(dateStr, user?.uid, progress.current);
        if (progress.current.finishedAt) {
          setElapsed(Math.round((progress.current.finishedAt - progress.current.startedAt) / 1000));
        }
      }
    },
    [selected, round, index, dateStr, user],
  );

  if (phase === 'checking') {
    return <div className="h-80 rounded-b-[36px] bg-day" aria-busy="true" />;
  }

  if (phase === 'done' || phase === 'already-played') {
    const display =
      phase === 'already-played' && existingScore
        ? existingScore
        : {
            score,
            total: round.length,
            pct: Math.round((score / round.length) * 100),
            timeTaken: isArchive ? null : elapsed,
          };

    return (
      <ResultsView
        score={display.score}
        total={display.total}
        pct={display.pct}
        timeTaken={display.timeTaken}
        marks={answers}
        streakInfo={streakInfo}
        leaderboard={leaderboard}
        boardLoading={boardLoading}
        dateStr={dateStr}
        currentUserId={user?.uid}
        isArchive={isArchive}
        isGuest={!user}
        saveError={saveError}
        wrongAnswers={wrongAnswers}
      />
    );
  }

  const current = round[index];
  const answered = selected !== null;
  const isCorrect = selected === current.answer;
  const marks: Marks = answered ? [...answers.slice(0, index), isCorrect] : answers.slice(0, index);

  return (
    <div className={`transition-opacity duration-150 ${fading ? 'opacity-0' : 'opacity-100'}`}>
      <div className="rounded-b-[36px] bg-day text-on-day">
        <div className="mx-auto flex min-h-56 max-w-2xl flex-col px-5 pb-7">
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold tabular-nums" aria-label="Time so far">
              {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
            </span>
            <Ring
              slices={marksToSlices(marks, round.length)}
              label={`Question ${index + 1} of ${round.length}`}
              className="w-16"
            >
              <span className="text-xl font-black">{index + 1}</span>
            </Ring>
          </div>
          <h1 className="my-auto pt-3 text-[1.9rem] font-extrabold leading-[1.1] tracking-tight text-balance sm:text-4xl">
            {current.question}
          </h1>
        </div>
      </div>

      <div className="mx-auto flex max-w-2xl flex-col gap-2.5 px-5 py-5">
        {current.shuffledOptions.map((option) => {
          const right = answered && option === current.answer;
          const wrong = answered && option === selected && !right;
          return (
            <button
              key={option}
              type="button"
              onClick={() => handleSelect(option)}
              disabled={answered}
              className={`flex min-h-[60px] items-center justify-between gap-3 rounded-[18px] border-[2.5px] px-[18px] py-2 text-left text-[19px] font-bold leading-tight ${
                right ? 'border-ink bg-ink text-paper'
                  : wrong ? 'border-ink bg-soft'
                  : answered ? 'border-line text-muted'
                  : 'border-line-strong hover:border-ink'
              }`}
            >
              {option}
              {right && <Check className="h-6 w-6 shrink-0" strokeWidth={4} aria-label="Right answer" />}
              {wrong && <X className="h-6 w-6 shrink-0" strokeWidth={4} aria-label="Your answer, wrong" />}
            </button>
          );
        })}

        {answered && (
          <div className="mt-2 flex flex-col gap-4">
            <p aria-live="polite" className="text-lg leading-snug">
              <strong className="font-extrabold">{isCorrect ? 'Correct.' : 'Not this time.'}</strong>{' '}
              {current.explanation ?? (isCorrect ? '' : `It’s ${current.answer}.`)}
            </p>
            {current.geoName && <CountryMap geoName={current.geoName} />}
            <button
              ref={nextRef}
              type="button"
              onClick={advance}
              className="min-h-[60px] scroll-mb-5 rounded-[20px] bg-ink text-xl font-extrabold text-paper"
            >
              {index + 1 >= round.length ? 'See your result' : 'Next question'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
