'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Flame } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { shuffleArray, type Question } from '@/lib/questions';
import CountryMap from '@/components/map/CountryMap';
import { saveSurvivalScore, getSurvivalLeaderboard, type SurvivalEntry } from '@/lib/db';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

type Phase = 'playing' | 'answered' | 'done' | 'survived';

export default function SurvivalGame({
  questions,
  category,
  categoryLabel,
  onReset,
}: {
  questions: Question[];
  category: string;
  categoryLabel: string;
  onReset: () => void;
}) {
  const { user, username } = useAuth();

  const [shuffled] = useState<Question[]>(() =>
    shuffleArray(questions).map((q) => ({ ...q, options: shuffleArray(q.options) }))
  );
  const [index, setIndex] = useState(0);
  const [streak, setStreak] = useState(0);
  const [phase, setPhase] = useState<Phase>('playing');
  const [selected, setSelected] = useState<string | null>(null);
  const [showPlus, setShowPlus] = useState(false);
  const [fading, setFading] = useState(false);
  const [leaderboard, setLeaderboard] = useState<SurvivalEntry[]>([]);
  const [personalBest, setPersonalBest] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const savedRef = useRef(false);
  const feedbackRef = useRef<HTMLDivElement>(null);

  const current = shuffled[index];

  // Load personal best on mount
  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, 'survivalScores', category, 'entries', user.uid))
      .then((snap) => {
        if (snap.exists()) setPersonalBest((snap.data().score as number) || 0);
      })
      .catch(() => {});
  }, [user, category]);

  function handleAnswer(option: string) {
    if (phase !== 'playing') return;
    const correct = option === current.answer;
    setSelected(option);
    if (correct) {
      setStreak((s) => s + 1);
      setShowPlus(true);
      setTimeout(() => setShowPlus(false), 750);
    }
    setPhase('answered');
  }

  function handleNext() {
    if (!selected || fading) return;
    setFading(true);
    setTimeout(() => {
      if (selected === current.answer) {
        if (index + 1 >= shuffled.length) {
          setPhase('survived');
        } else {
          setIndex(index + 1);
          setSelected(null);
          setPhase('playing');
          setFading(false);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
      } else {
        setPhase('done');
      }
    }, 150);
  }

  const finalizeGame = useCallback((finalStreak: number) => {
    getSurvivalLeaderboard(category).then(setLeaderboard).catch(() => {});
    if (user && finalStreak > 0) {
      if (finalStreak > personalBest) setNewBest(true);
      saveSurvivalScore(user.uid, category, finalStreak, username ?? null).catch(() => {});
    }
  }, [category, user, username, personalBest]);

  useEffect(() => {
    if (phase === 'answered' && feedbackRef.current) {
      const rect = feedbackRef.current.getBoundingClientRect();
      const clearance = window.innerHeight - 88;
      if (rect.bottom > clearance) {
        window.scrollBy({ top: rect.bottom - clearance, behavior: 'smooth' });
      }
    }
  }, [phase]);

  // Save score + load leaderboard when game ends
  useEffect(() => {
    if ((phase !== 'done' && phase !== 'survived') || savedRef.current) return;
    savedRef.current = true;
    finalizeGame(streak);
  }, [phase, streak, finalizeGame]);

  // ── Playing ──
  if (phase === 'playing' || phase === 'answered') {
    return (
    <>
      <div className={`flex flex-col gap-6 ${phase === 'answered' ? 'pb-28' : 'pb-4'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Flame className="h-8 w-8" aria-hidden />
            <div className="relative">
              <span className="text-4xl font-bold tabular-nums">{streak}</span>
              {showPlus && (
                <span className="absolute inset-x-0 -top-5 text-center text-good font-bold pointer-events-none animate-float-up">
                  +1
                </span>
              )}
            </div>
            <span className="text-sm text-muted">correct</span>
          </div>
          <span className="text-xs text-muted tabular-nums">Q{index + 1}</span>
        </div>

        <div className={`flex flex-col gap-6 transition-opacity duration-150 ${fading ? 'opacity-0' : 'opacity-100'}`}>
          <div className="rounded-2xl border border-line bg-soft px-6 py-8">
            <p className="text-lg font-semibold leading-snug">{current.question}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {current.options.map((option) => {
              let cls = 'border-line hover:border-ink';
              if (phase === 'answered') {
                if (option === current.answer) {
                  cls = 'border-good bg-good/10 text-good';
                } else if (option === selected) {
                  cls = 'border-bad bg-bad/10 text-bad';
                } else {
                  cls = 'border-line text-muted';
                }
              }
              return (
                <button
                  key={option}
                  onClick={() => handleAnswer(option)}
                  disabled={phase === 'answered'}
                  className={`w-full text-left px-5 py-5 rounded-xl border text-sm font-medium transition-all duration-300 ${cls}`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {phase === 'answered' && (
            <div ref={feedbackRef} className="flex flex-col gap-3">
              {current.explanation && (
                <div className="rounded-xl border border-line bg-soft px-4 py-3 text-sm text-ink leading-relaxed">
                  {current.explanation}
                </div>
              )}
              {current.geoName && <CountryMap geoName={current.geoName} />}
            </div>
          )}
        </div>
      </div>

      {phase === 'answered' && (
        <div
          className={`fixed bottom-0 left-0 right-0 z-50 border-t px-4 py-3 flex items-center justify-between gap-4 animate-fade-in ${
            selected === current.answer
              ? 'border-good/40 bg-good-soft'
              : 'border-bad/40 bg-bad-soft'
          }`}
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <p className={`font-semibold text-sm ${selected === current.answer ? 'text-good' : 'text-bad'}`}>
            {selected === current.answer ? 'Correct!' : `Answer: ${current.answer}`}
          </p>
          <button
            onClick={handleNext}
            className="px-5 py-2.5 rounded-xl bg-ink text-paper hover:opacity-85  font-medium transition-colors text-sm shrink-0"
          >
            {selected === current.answer ? 'Next Question' : 'See Results'}
          </button>
        </div>
      )}
    </>
    );
  }

  // ── Game over / survived ──
  const survived = phase === 'survived';

  return (
    <div className="flex flex-col gap-8">
      <div className="text-center flex flex-col items-center gap-3">
        <h2 className="text-3xl font-black tracking-tight">
          {survived ? 'You Survived!' : 'Game Over'}
        </h2>
        {newBest && (
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-warn/10 text-warn border border-warn/40">
            New personal best!
          </span>
        )}
        <div className="mt-1">
          <p className="text-6xl font-bold tabular-nums text-ink">{streak}</p>
          <p className="text-sm text-muted mt-1">
            {survived
              ? `Perfect — all ${streak} questions answered correctly`
              : `${streak === 1 ? '1 question' : `${streak} questions`} correct`}
          </p>
        </div>
        {personalBest > 0 && !newBest && (
          <p className="text-xs text-muted">Personal best: {personalBest}</p>
        )}
      </div>

      {/* Correct answer reveal */}
      {!survived && (
        <div className="rounded-xl border border-bad/40 bg-bad/10 px-5 py-4 flex flex-col gap-1">
          <p className="text-xs text-muted">Correct answer</p>
          <p className="text-sm font-semibold text-good">{current.answer}</p>
          <p className="text-xs text-muted mt-0.5 leading-relaxed">{current.question}</p>
          {current.explanation && (
            <p className="text-xs text-muted mt-2 leading-relaxed border-t border-line pt-2">{current.explanation}</p>
          )}
          {current.geoName && <CountryMap geoName={current.geoName} />}
        </div>
      )}

      {/* Leaderboard */}
      {leaderboard.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-lg font-extrabold">
            Top Scores — {categoryLabel}
          </h3>
          <div className="flex flex-col gap-2">
            {leaderboard.slice(0, 5).map((entry, i) => {
              const isYou = user?.uid === entry.userId;
              return (
                <div
                  key={entry.userId}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${
                    isYou ? 'border-ink bg-day/25' : 'border-line'
                  }`}
                >
                  <span className="w-6 text-center text-sm font-bold text-muted flex-shrink-0">
                    {i + 1}
                  </span>
                  <span className={`flex-1 text-sm font-medium truncate ${isYou ? 'text-ink' : ''}`}>
                    {entry.username ?? 'Anonymous'}
                    {isYou && <span className="ml-2 text-xs text-ink">you</span>}
                  </span>
                  <span className="text-xl font-bold tabular-nums text-ink flex-shrink-0">
                    {entry.score}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="flex gap-3">
        <Link
          href="/practice"
          className="flex-1 px-4 py-3 rounded-xl border border-line text-sm font-medium text-muted hover:border-ink hover:text-ink transition-colors text-center"
        >
          Change Category
        </Link>
        <button
          onClick={onReset}
          className="flex-1 px-4 py-3 rounded-xl bg-ink text-paper text-sm font-bold hover:opacity-85 transition-colors"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
