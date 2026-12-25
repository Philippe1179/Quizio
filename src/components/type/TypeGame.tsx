'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import Link from 'next/link';
import type { Question } from '@/lib/questions';
import { shuffleArray, isCorrectAnswer } from '@/lib/questions';
import { useAuth } from '@/context/AuthContext';
import { saveScore } from '@/lib/db';
import { categories } from '@/lib/categories';

const QUESTIONS_PER_ROUND = 10;
const STORAGE_KEY = (category: string) => `quizio-type-${category}`;

type Result = {
  question: string;
  userAnswer: string;
  correctAnswer: string;
  correct: boolean;
};

type SavedProgress = {
  deckIds: string[];
  index: number;
  score: number;
  results: Result[];
};

function loadProgress(category: string, questions: Question[]): { deck: Question[]; index: number; score: number; results: Result[] } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY(category));
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedProgress;
    const deck = saved.deckIds
      .map((id) => questions.find((q) => q.id === id))
      .filter(Boolean) as Question[];
    if (deck.length !== saved.deckIds.length || saved.index >= deck.length) return null;
    return { deck, index: saved.index, score: saved.score, results: saved.results };
  } catch {
    return null;
  }
}

export default function TypeGame({
  questions,
  category,
}: {
  questions: Question[];
  category: string;
}) {
  const [deck, setDeck] = useState<Question[]>(() => {
    const saved = loadProgress(category, questions);
    return saved?.deck ?? shuffleArray(questions).slice(0, QUESTIONS_PER_ROUND);
  });
  const [index, setIndex] = useState(() => loadProgress(category, questions)?.index ?? 0);
  const [score, setScore] = useState(() => loadProgress(category, questions)?.score ?? 0);
  const [results, setResults] = useState<Result[]>(() => loadProgress(category, questions)?.results ?? []);
  const [input, setInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [done, setDone] = useState(false);
  const [resumed] = useState(() => (loadProgress(category, questions)?.index ?? 0) > 0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { user, username } = useAuth();
  const scoreSaved = useRef(false);

  const current = deck[index];

  useEffect(() => {
    if (!submitted) inputRef.current?.focus();
  }, [index, submitted]);

  useEffect(() => {
    if (!done || !user || scoreSaved.current) return;
    scoreSaved.current = true;
    const categoryLabel = categories.find((c) => c.id === category)?.label ?? category;
    saveScore(user.uid, {
      game: 'type',
      category,
      label: `${categoryLabel} — Type the Answer`,
      score,
      total: deck.length,
      pct: Math.round((score / deck.length) * 100),
    }, username).catch(() => {});
  }, [done, user, score, deck.length, category]);

  useEffect(() => {
    if (done) {
      localStorage.removeItem(STORAGE_KEY(category));
      return;
    }
    try {
      localStorage.setItem(
        STORAGE_KEY(category),
        JSON.stringify({ deckIds: deck.map((q) => q.id), index, score, results })
      );
    } catch {}
  }, [index, score, results, done, deck, category]);

  const submit = useCallback(() => {
    if (!input.trim() || submitted) return;
    const isCorrect = isCorrectAnswer(input, current);
    setCorrect(isCorrect);
    if (isCorrect) setScore((s) => s + 1);
    setResults((r) => [
      ...r,
      { question: current.question, userAnswer: input.trim(), correctAnswer: current.answer, correct: isCorrect },
    ]);
    setSubmitted(true);
  }, [input, submitted, current]);

  const next = useCallback(() => {
    if (index + 1 >= deck.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setInput('');
      setSubmitted(false);
      setCorrect(false);
    }
  }, [index, deck.length]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (submitted) next();
        else submit();
      }
    },
    [submitted, next, submit]
  );

  const restart = useCallback(() => {
    scoreSaved.current = false;
    localStorage.removeItem(STORAGE_KEY(category));
    setDeck(shuffleArray(questions).slice(0, QUESTIONS_PER_ROUND));
    setIndex(0);
    setInput('');
    setSubmitted(false);
    setCorrect(false);
    setScore(0);
    setResults([]);
    setDone(false);
  }, [questions, category]);

  if (done) {
    const pct = Math.round((score / deck.length) * 100);
    const message = pct >= 80 ? 'Excellent!' : pct >= 50 ? 'Good effort!' : 'Keep practicing!';
    return (
      <div className="flex flex-col gap-8">
        <div className="flex flex-col items-center text-center gap-3 py-4">
          <div className="text-7xl font-black tracking-tight">{pct}%</div>
          <p className="text-xl font-semibold">{score} / {deck.length} correct</p>
          <p className="text-muted">{message}</p>
          <div className="flex gap-3 mt-4">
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

        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted font-medium mb-1">Review</p>
          {results.map((r, i) => (
            <div
              key={i}
              className={`rounded-xl p-4 border text-sm ${
                r.correct ? 'border-good/40 bg-good/10' : 'border-bad/40 bg-bad/10'
              }`}
            >
              <p className="text-ink mb-1">{r.question}</p>
              {r.correct ? (
                <p className="text-good font-medium">✓ {r.userAnswer}</p>
              ) : (
                <div className="flex flex-col gap-0.5">
                  <p className="text-bad">✗ You wrote: {r.userAnswer}</p>
                  <p className="text-muted">Answer: {r.correctAnswer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between text-sm text-muted">
        <div className="flex items-center gap-2">
          <span>Question {index + 1} of {deck.length}</span>
          {resumed && (
            <span className="text-xs text-ink border border-ink rounded px-1.5 py-0.5">
              resumed
            </span>
          )}
        </div>
        <span>{score} correct</span>
      </div>
      <div className="h-1.5 rounded-full bg-soft overflow-hidden">
        <div
          className="h-full bg-ink rounded-full transition-all duration-500"
          style={{ width: `${(index / deck.length) * 100}%` }}
        />
      </div>

      <div className="rounded-2xl border border-line bg-soft p-8 text-center">
        <p className="text-xl font-semibold leading-snug">{current.question}</p>
      </div>

      <div className="flex flex-col gap-3">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => !submitted && setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          readOnly={submitted}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Type your answer..."
          className={`w-full rounded-xl px-5 py-4 text-lg font-medium bg-soft border outline-none transition-all ${
            !submitted
              ? 'border-line focus:border-ink placeholder:text-muted'
              : correct
              ? 'border-good bg-good/10 text-good'
              : 'border-bad bg-bad/10 text-bad'
          }`}
        />

        {!submitted ? (
          <button
            onClick={submit}
            disabled={!input.trim()}
            className="w-full py-3 rounded-xl bg-ink text-paper font-medium hover:opacity-85 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Submit
          </button>
        ) : (
          <div className="flex flex-col gap-3">
            {correct ? (
              <p className="text-center text-good font-medium">✓ Correct!</p>
            ) : (
              <p className="text-center text-bad">
                ✗ The answer was:{' '}
                <span className="font-semibold text-ink">{current.answer}</span>
              </p>
            )}
            <button
              onClick={next}
              className="w-full py-3 rounded-xl border border-line-strong font-medium hover:border-ink transition-colors"
            >
              {index + 1 >= deck.length ? 'See Results' : 'Next →'}
            </button>
            <p className="text-xs text-center text-muted">or press Enter</p>
          </div>
        )}
      </div>
    </div>
  );
}
