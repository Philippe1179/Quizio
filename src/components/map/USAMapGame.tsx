'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { ComposableMap, Geographies, Geography } from 'react-simple-maps';
import Link from 'next/link';
import { shuffleArray } from '@/lib/questions';
import { useAuth } from '@/context/AuthContext';
import { saveScore } from '@/lib/db';

const GEO_URL = 'https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json';

const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California',
  'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia',
  'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
  'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland',
  'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri',
  'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey',
  'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
  'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina',
  'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont',
  'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming',
];

type Mode = 'click' | 'name';

function normalize(s: string) {
  return s.trim().toLowerCase();
}

export default function USAMapGame() {
  const [phase, setPhase] = useState<'select' | 'game' | 'done'>('select');
  const [mode, setMode] = useState<Mode>('click');
  const [queue, setQueue] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);

  // click mode
  const [clickedState, setClickedState] = useState<string | null>(null);
  const [clickResult, setClickResult] = useState<'correct' | 'wrong' | null>(null);

  // name mode
  const [input, setInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [nameResult, setNameResult] = useState<'correct' | 'wrong' | null>(null);

  const [answered, setAnswered] = useState<Set<string>>(new Set());
  const [missed, setMissed] = useState<Set<string>>(new Set());

  const inputRef = useRef<HTMLInputElement>(null);
  const { user, username } = useAuth();
  const scoreSaved = useRef(false);
  const target = queue[index] ?? '';

  useEffect(() => {
    if (phase === 'game' && mode === 'name' && !submitted) {
      inputRef.current?.focus();
    }
  }, [phase, mode, submitted, index]);


  useEffect(() => {
    if (phase !== 'done' || !user || scoreSaved.current) return;
    scoreSaved.current = true;
    saveScore(user.uid, {
      game: 'usa-map',
      category: null,
      label: mode === 'click' ? 'USA Map — Find the State' : 'USA Map — Name the State',
      score,
      total: queue.length,
      pct: Math.round((score / queue.length) * 100),
    }, username).catch(() => {});
  }, [phase, user, mode, score, queue.length]);

  const startGame = (selectedMode: Mode) => {
    scoreSaved.current = false;
    setMode(selectedMode);
    setQueue(shuffleArray(US_STATES));
    setIndex(0);
    setScore(0);
    setClickedState(null);
    setClickResult(null);
    setInput('');
    setSubmitted(false);
    setNameResult(null);
    setAnswered(new Set());
    setMissed(new Set());
    setPhase('game');
  };

  const advance = useCallback(() => {
    if (index + 1 >= queue.length) {
      setPhase('done');
    } else {
      setIndex((i) => i + 1);
      setClickedState(null);
      setClickResult(null);
      setInput('');
      setSubmitted(false);
      setNameResult(null);
    }
  }, [index, queue.length]);

  const handleClickState = useCallback(
    (stateName: string) => {
      if (clickResult !== null || answered.has(stateName) || missed.has(stateName)) return;
      const isCorrect = stateName === target;
      setClickedState(stateName);
      setClickResult(isCorrect ? 'correct' : 'wrong');
      if (isCorrect) {
        setScore((s) => s + 1);
        setAnswered((prev) => new Set([...prev, stateName]));
      } else {
        setMissed((prev) => new Set([...prev, target]));
      }
      setTimeout(advance, 1500);
    },
    [clickResult, answered, missed, target, advance]
  );

  useEffect(() => {
    if (!submitted || mode !== 'name') return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Enter') advance();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [submitted, mode, advance]);

  const handleSubmit = useCallback(() => {
    if (submitted || !input.trim()) return;
    const isCorrect = normalize(input) === normalize(target);
    setNameResult(isCorrect ? 'correct' : 'wrong');
    setSubmitted(true);
    if (isCorrect) {
      setScore((s) => s + 1);
      setAnswered((prev) => new Set([...prev, target]));
    } else {
      setMissed((prev) => new Set([...prev, target]));
    }
  }, [submitted, input, target]);

  const getStateFill = useCallback(
    (stateName: string): string => {
      if (answered.has(stateName)) return 'var(--good)';
      if (missed.has(stateName)) return 'var(--map-missed)';
      if (mode === 'click') {
        if (clickResult !== null) {
          if (stateName === target) return clickResult === 'correct' ? 'var(--good)' : 'var(--bad)';
        }
        return 'var(--map-land)';
      } else {
        if (stateName !== target) return 'var(--map-land)';
        if (!submitted) return 'var(--day)';
        return nameResult === 'correct' ? 'var(--good)' : 'var(--bad)';
      }
    },
    [answered, missed, mode, clickResult, target, submitted, nameResult]
  );

  // ── Mode select ──
  if (phase === 'select') {
    return (
      <div className="flex flex-col gap-6">
        <p className="text-muted">Choose how you want to play:</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => startGame('click')}
            className="group rounded-xl border border-line bg-soft p-6 text-left hover:border-ink hover:bg-soft transition-all"
          >
            <p className="text-lg font-bold mb-2">Find the State</p>
            <p className="text-sm text-muted">
              A state name is shown — click the correct state on the map.
            </p>
          </button>
          <button
            onClick={() => startGame('name')}
            className="group rounded-xl border border-line bg-soft p-6 text-left hover:border-ink hover:bg-soft transition-all"
          >
            <p className="text-lg font-bold mb-2">Name the State</p>
            <p className="text-sm text-muted">
              A state is highlighted on the map — type its name.
            </p>
          </button>
        </div>
        <Link href="/practice" className="text-sm text-muted hover:text-ink transition-colors">
          ← Back to practice
        </Link>
      </div>
    );
  }

  // ── Results ──
  if (phase === 'done') {
    const pct = Math.round((score / queue.length) * 100);
    const message = pct >= 80 ? 'Great work!' : pct >= 50 ? 'Good effort!' : 'Keep practicing!';
    return (
      <div className="flex flex-col items-center text-center gap-4 py-8">
        <div className="text-7xl font-black tracking-tight">{pct}%</div>
        <p className="text-xl font-semibold">{score} / {queue.length} correct</p>
        <p className="text-muted">{message}</p>
        <div className="flex gap-3 mt-6 flex-wrap justify-center">
          <button
            onClick={() => startGame(mode)}
            className="px-5 py-2.5 rounded-xl border border-line-strong font-medium hover:border-ink transition-colors"
          >
            Play Again
          </button>
          <button
            onClick={() => setPhase('select')}
            className="px-5 py-2.5 rounded-xl bg-soft font-medium hover:bg-line transition-colors"
          >
            Change Mode
          </button>
          <Link href="/practice" className="px-5 py-2.5 rounded-xl bg-ink text-paper font-medium hover:opacity-85 transition-colors">
            More games
          </Link>
        </div>
      </div>
    );
  }

  // ── Game ──
  const progress = (index / queue.length) * 100;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between text-sm text-muted">
        <span>{index + 1} / {queue.length}</span>
        <span>{score} correct</span>
      </div>
      <div className="h-1.5 rounded-full bg-soft overflow-hidden">
        <div
          className="h-full bg-ink rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Prompt */}
      {mode === 'click' ? (
        <div className="rounded-xl border border-line bg-soft px-6 py-4 text-center">
          <p className="text-xs text-muted mb-1">Find the state</p>
          <p className="text-2xl font-bold">{target}</p>
          <p className="text-sm mt-2 h-5">
            {clickResult === 'correct' && <span className="text-good">✓ Correct!</span>}
            {clickResult === 'wrong' && <span className="text-bad">✗ Wrong — state highlighted in red</span>}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-ink bg-day/25 px-6 py-4 text-center">
          <p className="text-xs text-ink mb-1">Name the highlighted state</p>
          <p className="text-sm text-muted">What is the highlighted state called?</p>
        </div>
      )}

      {/* Map */}
      <div className="rounded-xl overflow-hidden border border-line bg-map-off">
        <ComposableMap
          projection="geoAlbersUsa"
          style={{ width: '100%', height: 'auto' }}
        >
          <Geographies geography={GEO_URL}>
            {({ geographies }) =>
              geographies.map((geo) => {
                const name: string = geo.properties.name;
                const fill = getStateFill(name);
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    onClick={() => mode === 'click' && handleClickState(name)}
                    fill={fill}
                    stroke="var(--paper)"
                    strokeWidth={0.5}
                    style={{
                      default: { outline: 'none' },
                      hover: {
                        outline: 'none',
                        fill: mode === 'click' && clickResult === null && !answered.has(name) && !missed.has(name) ? 'var(--day)' : fill,
                        cursor: mode === 'click' && !answered.has(name) && !missed.has(name) ? 'pointer' : 'default',
                      },
                      pressed: { outline: 'none' },
                    }}
                  />
                );
              })
            }
          </Geographies>
        </ComposableMap>
      </div>

      {/* Name mode input */}
      {mode === 'name' && (
        <div className="flex flex-col gap-3">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => !submitted && setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitted ? advance() : handleSubmit();
            }}
            disabled={submitted}
            placeholder="Type the state name..."
            className={`w-full rounded-xl px-5 py-4 text-lg font-medium bg-soft border outline-none transition-all ${
              !submitted
                ? 'border-line focus:border-ink placeholder:text-muted'
                : nameResult === 'correct'
                ? 'border-good bg-good/10 text-good'
                : 'border-bad bg-bad/10 text-bad'
            }`}
          />
          {!submitted ? (
            <button
              onClick={handleSubmit}
              disabled={!input.trim()}
              className="w-full py-3 rounded-xl bg-ink text-paper font-medium hover:opacity-85 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              Submit
            </button>
          ) : (
            <div className="flex flex-col gap-3">
              {nameResult === 'correct' ? (
                <p className="text-center text-good font-medium">✓ Correct!</p>
              ) : (
                <p className="text-center text-bad">
                  ✗ The answer was <span className="font-semibold text-ink">{target}</span>
                </p>
              )}
              <button
                onClick={advance}
                className="w-full py-3 rounded-xl border border-line-strong font-medium hover:border-ink transition-colors"
              >
                {index + 1 >= queue.length ? 'See Results' : 'Next →'}
              </button>
              <p className="text-xs text-center text-muted">or press Enter</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
