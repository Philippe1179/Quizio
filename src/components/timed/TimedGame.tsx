'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import type { Question } from '@/lib/questions';
import { shuffleArray } from '@/lib/questions';
import { useAuth } from '@/context/AuthContext';
import { saveScore } from '@/lib/db';
import { categories } from '@/lib/categories';

type GameQuestion = Question & { shuffledOptions: string[] };

const QUESTIONS_PER_ROUND = 10;
const SECONDS_PER_QUESTION = 10;

function prepareRound(questions: Question[]): GameQuestion[] {
  return shuffleArray(questions)
    .slice(0, QUESTIONS_PER_ROUND)
    .map((q) => ({ ...q, shuffledOptions: shuffleArray(q.options) }));
}

export default function TimedGame({
  questions,
  category,
}: {
  questions: Question[];
  category: string;
}) {
  const { user, username } = useAuth();
  const scoreSaved = useRef(false);
  const [round, setRound] = useState<GameQuestion[]>(() => prepareRound(questions));
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeft, setTimeLeft] = useState(SECONDS_PER_QUESTION);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const current = round[index];
  const answered = selected !== null || timedOut;

  const advance = useCallback(() => {
    if (index + 1 >= round.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
      setTimedOut(false);
      setTimeLeft(SECONDS_PER_QUESTION);
    }
  }, [index, round.length]);

  useEffect(() => {
    if (answered || done) return;
    if (timeLeft <= 0) {
      setTimedOut(true);
      setTimeout(advance, 1500);
      return;
    }
    const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [timeLeft, answered, done, advance]);

  const handleSelect = useCallback(
    (option: string) => {
      if (answered) return;
      const correct = option === current.answer;
      setSelected(option);
      if (correct) setScore((s) => s + 1);
      setTimeout(advance, 1200);
    },
    [answered, current, advance],
  );

  useEffect(() => {
    if (!done || !user || scoreSaved.current) return;
    scoreSaved.current = true;
    const categoryLabel = categories.find((c) => c.id === category)?.label ?? category;
    saveScore(user.uid, {
      game: 'timed',
      category,
      label: `${categoryLabel} — Blitz`,
      score,
      total: round.length,
      pct: Math.round((score / round.length) * 100),
    }, username).catch(() => {});
  }, [done, user, score, round.length, category, username]);

  const restart = useCallback(() => {
    scoreSaved.current = false;
    setRound(prepareRound(questions));
    setIndex(0);
    setSelected(null);
    setTimedOut(false);
    setTimeLeft(SECONDS_PER_QUESTION);
    setScore(0);
    setDone(false);
  }, [questions]);

  const timerPct = (timeLeft / SECONDS_PER_QUESTION) * 100;
  const timerColor =
    timeLeft > 5 ? 'bg-ink' : timeLeft > 2 ? 'bg-warn' : 'bg-bad';
  const timerTextColor =
    timeLeft > 5 ? 'text-muted' : timeLeft > 2 ? 'text-warn' : 'text-bad font-bold';

  if (done) {
    const pct = Math.round((score / round.length) * 100);
    const message = pct >= 80 ? 'Great job!' : pct >= 50 ? 'Good effort!' : 'Keep practicing!';
    return (
      <div className="flex flex-col items-center text-center gap-4 py-8">
        <div className="text-7xl font-black tracking-tight">{pct}%</div>
        <p className="text-xl font-semibold">{score} / {round.length} correct</p>
        <p className="text-muted">{message}</p>
        <div className="flex gap-3 mt-6">
          <button
            onClick={restart}
            className="px-5 py-2.5 rounded-xl border border-line-strong font-medium hover:border-ink transition-colors"
          >
            Play Again
          </button>
          <Link
            href={`/practice?topic=${category}`}
            className="px-5 py-2.5 rounded-xl bg-soft font-medium hover:bg-line transition-colors"
          >
            Choose Mode
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>Question {index + 1} of {round.length}</span>
        <div className="flex items-center gap-3">
          <span>{score} correct</span>
          <span className={`tabular-nums transition-colors ${timerTextColor}`}>
            {timeLeft}s
          </span>
        </div>
      </div>

      <div className="h-1.5 rounded-full bg-soft overflow-hidden">
        <div
          className="h-full bg-ink rounded-full transition-all duration-500"
          style={{ width: `${(index / round.length) * 100}%` }}
        />
      </div>

      <div className="h-2 rounded-full bg-soft overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-linear ${timerColor}`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      <p className="h-5 text-center text-sm font-medium">
        {timedOut && <span className="text-warn">⏱ Time&apos;s up!</span>}
      </p>

      <p className="text-xl font-semibold leading-snug">{current.question}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {current.shuffledOptions.map((option) => {
          let style = 'border border-line hover:border-ink cursor-pointer';
          if (answered) {
            if (option === current.answer) {
              style = 'border-2 border-good bg-good/10 text-good';
            } else if (option === selected) {
              style = 'border-2 border-bad bg-bad/10 text-bad';
            } else {
              style = 'border border-line opacity-40';
            }
          }
          return (
            <button
              key={option}
              onClick={() => handleSelect(option)}
              disabled={answered}
              className={`rounded-xl p-4 text-left font-medium transition-all ${style}`}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
