'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import type { Question } from '@/lib/questions';
import { shuffleArray } from '@/lib/questions';
import { useAuth } from '@/context/AuthContext';
import { saveScore } from '@/lib/db';
import { categories } from '@/lib/categories';

type ProgressState = {
  deck: Question[];
  index: number;
  known: string[];
  unknown: string[];
};

function loadProgress(category: string, questions: Question[]): ProgressState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`quizio-flashcard-${category}`);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { deckIds: string[]; index: number; known: string[]; unknown: string[] };
    const deck = saved.deckIds
      .map((id) => questions.find((q) => q.id === id))
      .filter(Boolean) as Question[];
    if (deck.length !== saved.deckIds.length || saved.index >= deck.length) return null;
    return { deck, index: saved.index, known: saved.known, unknown: saved.unknown };
  } catch {
    return null;
  }
}

function saveProgress(category: string, state: ProgressState) {
  try {
    localStorage.setItem(
      `quizio-flashcard-${category}`,
      JSON.stringify({
        deckIds: state.deck.map((q) => q.id),
        index: state.index,
        known: state.known,
        unknown: state.unknown,
      })
    );
  } catch {}
}

function clearProgress(category: string) {
  try {
    localStorage.removeItem(`quizio-flashcard-${category}`);
  } catch {}
}

export default function FlashcardGame({
  questions,
  category,
}: {
  questions: Question[];
  category: string;
}) {
  const [progress, setProgress] = useState<ProgressState>(() => {
    const saved = loadProgress(category, questions);
    return saved ?? { deck: shuffleArray(questions), index: 0, known: [], unknown: [] };
  });
  const { user, username } = useAuth();
  const scoreSaved = useRef(false);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);

  const { deck, index, known, unknown } = progress;
  const current = deck[index];
  const resumed = known.length + unknown.length > 0;

  useEffect(() => {
    if (!done || !user || scoreSaved.current) return;
    scoreSaved.current = true;
    const categoryLabel = categories.find((c) => c.id === category)?.label ?? category;
    saveScore(user.uid, {
      game: 'flashcard',
      category,
      label: `${categoryLabel} — Flashcard`,
      score: known.length,
      total: deck.length,
      pct: Math.round((known.length / deck.length) * 100),
    }, username).catch(() => {});
  }, [done, user, known.length, deck.length, category]);

  useEffect(() => {
    if (!done) saveProgress(category, progress);
  }, [progress, done, category]);

  const advance = useCallback(
    (wasKnown: boolean) => {
      const newKnown = wasKnown ? [...known, current.id] : known;
      const newUnknown = wasKnown ? unknown : [...unknown, current.id];

      if (index + 1 >= deck.length) {
        clearProgress(category);
        setProgress((p) => ({ ...p, known: newKnown, unknown: newUnknown }));
        setDone(true);
      } else {
        setProgress((p) => ({ ...p, index: p.index + 1, known: newKnown, unknown: newUnknown }));
        setFlipped(false);
      }
    },
    [known, unknown, current, index, deck.length, category]
  );

  const restart = useCallback(
    (reviewOnly: boolean) => {
      scoreSaved.current = false;
      const pool = reviewOnly ? questions.filter((q) => unknown.includes(q.id)) : questions;
      clearProgress(category);
      setProgress({ deck: shuffleArray(pool), index: 0, known: [], unknown: [] });
      setFlipped(false);
      setDone(false);
    },
    [questions, unknown, category]
  );

  if (done) {
    return (
      <div className="flex flex-col items-center text-center gap-4 py-8">
        <div className="text-7xl font-black tracking-tight">{known.length}/{deck.length}</div>
        <p className="text-xl font-semibold">cards known</p>
        <div className="flex gap-6 text-sm mt-1">
          <span className="text-good">{known.length} got it</span>
          <span className="text-bad">{unknown.length} still learning</span>
        </div>
        <div className="flex gap-3 mt-6 flex-wrap justify-center">
          {unknown.length > 0 && (
            <button
              onClick={() => restart(true)}
              className="px-5 py-2.5 rounded-xl bg-ink text-paper font-medium hover:opacity-85 transition-colors"
            >
              Review Missed ({unknown.length})
            </button>
          )}
          <button
            onClick={() => restart(false)}
            className="px-5 py-2.5 rounded-xl border border-line-strong font-medium hover:border-ink transition-colors"
          >
            Start Over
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
    <div className="flex flex-col items-center gap-6">
      <div className="w-full flex items-center justify-between text-sm text-muted">
        <div className="flex items-center gap-2">
          <span>{index + 1} / {deck.length}</span>
          {resumed && (
            <span className="text-xs text-ink border border-ink rounded px-1.5 py-0.5">
              resumed
            </span>
          )}
        </div>
        <div className="flex gap-4">
          <span className="text-good">{known.length} got it</span>
          <span className="text-bad">{unknown.length} learning</span>
        </div>
      </div>
      <div className="w-full h-1.5 rounded-full bg-soft overflow-hidden">
        <div
          className="h-full bg-ink rounded-full transition-all duration-500"
          style={{ width: `${(index / deck.length) * 100}%` }}
        />
      </div>

      <div
        className="card-container w-full cursor-pointer select-none"
        onClick={() => setFlipped((f) => !f)}
      >
        <div
          className="card-inner w-full"
          style={{ transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
        >
          <div className="card-face flex flex-col items-center justify-center text-center p-8 rounded-2xl border border-line bg-soft">
            <p className="text-xs text-muted mb-6">Question</p>
            <p className="text-xl font-semibold leading-snug">{current.question}</p>
            <p className="text-sm text-muted mt-8">Tap to reveal answer</p>
          </div>
          <div className="card-face card-back-face flex flex-col items-center justify-center text-center p-8 rounded-2xl border border-ink bg-day/25">
            <p className="text-xs text-ink mb-6">Answer</p>
            <p className="text-2xl font-bold">{current.answer}</p>
            <p className="text-sm text-muted mt-8">Tap to flip back</p>
          </div>
        </div>
      </div>

      <div
        className={`flex gap-4 w-full transition-opacity duration-300 ${
          flipped ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          onClick={() => advance(false)}
          className="flex-1 py-3 rounded-xl border-2 border-bad/40 text-bad font-medium hover:bg-bad/10 transition-colors"
        >
          Still learning
        </button>
        <button
          onClick={() => advance(true)}
          className="flex-1 py-3 rounded-xl border-2 border-good/40 text-good font-medium hover:bg-good/10 transition-colors"
        >
          Got it
        </button>
      </div>

      <p className="text-xs text-muted">
        {flipped ? 'How did you do?' : 'Click the card to flip it'}
      </p>
    </div>
  );
}
