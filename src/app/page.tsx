'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Flame } from 'lucide-react';
import Nav from '@/components/ui/Nav';
import Ring from '@/components/ui/Ring';
import FriendsToday from '@/components/daily/FriendsToday';
import { useAuth } from '@/context/AuthContext';
import { getDailyScore, getStreak, type DailyLeaderboardEntry } from '@/lib/db';
import { getDailyQuiz, getTodayUTC, quizPoints, quizSlices } from '@/lib/daily';
import { peekDailyProgress } from '@/lib/dailyProgress';
import { monthDay, nextQuizTime, useToday, weekdayName } from '@/lib/days';

const NOT_STARTED = { marks: [], finale: null, finished: false };

export default function TodayPage() {
  const { user, loading } = useAuth();
  const today = useToday();
  const [streak, setStreak] = useState(0);
  const [saved, setSaved] = useState<DailyLeaderboardEntry | null>(null);
  const [local, setLocal] = useState<{ marks: boolean[]; finale: number | null; finished: boolean }>(NOT_STARTED);

  useEffect(() => {
    if (!today || loading) return;
    let cancelled = false;
    const { questions } = getDailyQuiz(today);
    const progress = peekDailyProgress(today, user?.uid, questions);
    setLocal(progress ? {
      marks: progress.selections.map((s, i) => s === questions[i].answer),
      finale: progress.finishedAt ? progress.finale?.points ?? 0 : null,
      finished: progress.finishedAt !== null,
    } : NOT_STARTED);
    setSaved(null);
    setStreak(0);
    if (user) {
      getDailyScore(user.uid, today).then((s) => { if (!cancelled) setSaved(s); }).catch(() => {});
      getStreak(user.uid).then((s) => { if (!cancelled) setStreak(s.currentStreak); }).catch(() => {});
    }
    return () => { cancelled = true; };
  }, [today, user, loading]);

  const quiz = getDailyQuiz(today || getTodayUTC());
  const { marks, finale, finished } = local;
  const count = quiz.questions.length;
  const points = Math.round(quizPoints(quiz, marks, finale));
  const pct = saved?.pct ?? (finished ? points : null);
  const done = pct !== null;
  const slices = done && !finished ? [{ weight: 1, won: pct / 100 }] : quizSlices(quiz, marks, finale);
  const [ringNumber, ringLabel] =
    done ? [pct, 'out of 100']
    : quiz.finale ? (marks.length ? [points, 'points so far'] : [100, 'points to win'])
    : [count - marks.length, marks.length ? 'left to go' : 'questions'];

  return (
    <div className="min-h-screen pb-24 sm:pb-0">
      <Nav onDay />
      <main>
        <div className="rounded-b-[36px] bg-day text-on-day">
          <div className="mx-auto grid max-w-5xl items-center gap-x-10 px-5 pb-7 pt-2 sm:min-h-[26rem] sm:grid-cols-2 sm:pb-12">
            <div className="sm:order-1">
              <h1 className="text-4xl font-black leading-none tracking-tight sm:text-6xl">
                {today ? `${weekdayName(today)}’s quiz` : 'Today’s quiz'}
              </h1>
              <p className="mt-2 text-lg font-medium">
                {today ? `${monthDay(today)}. ` : ''}{quiz.finale ? 'Four questions and a finale.' : `${count} questions, one try.`}
              </p>
              {streak > 0 && (
                <p className="mt-3 flex w-fit items-center gap-1.5 rounded-full bg-on-day px-3.5 py-1.5 font-bold text-white">
                  <Flame className="h-4 w-4 fill-day text-day" aria-hidden />
                  {streak} {streak === 1 ? 'day' : 'days'} in a row{done ? '' : '. Play to keep it'}
                </p>
              )}
              <PlayLink className="mt-6 hidden sm:inline-flex sm:px-10" done={done} started={marks.length > 0} />
              <p className="mt-3 hidden font-medium sm:block">{today && `Next quiz at ${nextQuizTime()}.`}</p>
            </div>
            <Ring
              tail
              slices={slices}
              label={done ? `You scored ${pct} out of 100` : `${marks.length} of ${count} questions answered`}
              className="mx-auto my-4 w-64 sm:order-2 sm:w-80"
            >
              <span className="text-7xl font-black leading-none tracking-tighter sm:text-8xl">
                {ringNumber}
              </span>
              <span className="font-semibold">{ringLabel}</span>
            </Ring>
            <PlayLink className="flex sm:hidden" done={done} started={marks.length > 0} />
          </div>
        </div>
        <div className="mx-auto max-w-5xl px-5 py-7">
          {today && (
            <FriendsToday
              dateStr={today}
              title="Friends today"
              mine={done ? { pct, timeTaken: saved?.timeTaken ?? null, finale: saved?.finale } : null}
            />
          )}
        </div>
      </main>
    </div>
  );
}

function PlayLink({ className, done, started }: { className: string; done: boolean; started: boolean }) {
  return (
    <Link
      href="/daily"
      className={`min-h-[60px] items-center justify-center rounded-[20px] bg-on-day text-xl font-extrabold text-white ${className}`}
    >
      {done ? 'See your result' : started ? 'Keep going' : 'Play today’s quiz'}
    </Link>
  );
}
