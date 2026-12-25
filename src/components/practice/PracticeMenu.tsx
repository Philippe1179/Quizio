'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { categories, gameModes } from '@/lib/categories';
import { getUserBests } from '@/lib/db';

const LEVELS = [
  { id: '', label: 'Any level' },
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];

const SETS = [
  { href: '/finale', title: 'Rarest answer', description: 'Warm up for the daily finale', bestKey: 'finale' },
  { href: '/map/states', title: 'US states', description: 'All 50 on a blank map', bestKey: 'usa-map' },
  { href: '/map/world', title: 'World map', description: 'Countries, one region at a time', bestKey: 'world-map' },
  { href: '/flags', title: 'Flags', description: 'Name the country from its flag', bestKey: 'flags' },
  { href: '/periodic', title: 'Periodic table', description: 'All 118 elements', bestKey: 'periodic' },
  { href: '/presidents', title: 'US presidents', description: 'From portraits or from memory', bestKey: 'presidents' },
];

function Choices<T extends { id: string; label: string }>({
  title, options, value, onChange,
}: {
  title: string;
  options: T[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2.5 text-xl font-extrabold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className={`min-h-[46px] rounded-full border-[2.5px] border-ink px-4 text-[17px] font-bold ${
              value === id ? 'bg-ink text-paper' : 'hover:bg-soft'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function PracticeMenu({ initialTopic }: { initialTopic: string }) {
  const { user } = useAuth();
  const [topic, setTopic] = useState(initialTopic);
  const [mode, setMode] = useState(gameModes[0].id);
  const [level, setLevel] = useState('');
  const [bests, setBests] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    setBests({});
    if (user) getUserBests(user.uid).then((b) => { if (!cancelled) setBests(b); }).catch(() => {});
    return () => { cancelled = true; };
  }, [user]);

  const chosenMode = gameModes.find((m) => m.id === mode) ?? gameModes[0];
  const chosenTopic = categories.find((c) => c.id === topic) ?? categories[0];
  const href = `${chosenMode.path}/${topic}${mode === 'quiz' && level ? `?difficulty=${level}` : ''}`;

  return (
    <>
      <h1 className="text-4xl font-black leading-none tracking-tight sm:text-5xl">Practice</h1>
      <p className="mt-2 text-lg text-muted">Play as much as you like. Only the daily quiz counts for your streak.</p>

      <div className="mt-6 grid gap-x-14 gap-y-9 sm:mt-8 lg:grid-cols-2">
        <section className="flex flex-col gap-6">
          <Choices title="Pick a topic" options={categories} value={topic} onChange={setTopic} />
          <div>
            <Choices title="Pick how to play" options={gameModes} value={mode} onChange={setMode} />
            <p className="mt-2.5 text-muted">{chosenMode.description}</p>
          </div>
          {mode === 'quiz' && <Choices title="Pick a level" options={LEVELS} value={level} onChange={setLevel} />}
          <div>
            <Link
              href={href}
              className="flex min-h-[60px] items-center justify-center rounded-[20px] bg-day px-6 text-xl font-extrabold text-on-day"
            >
              Start {chosenTopic.label.toLowerCase()}
            </Link>
            {bests[topic] !== undefined && (
              <p className="mt-2.5 text-center text-muted">Your best in {chosenTopic.label.toLowerCase()} is {bests[topic]}%.</p>
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-1 text-xl font-extrabold">More games</h2>
          <ul>
            {SETS.map(({ href: setHref, title, description, bestKey }) => (
              <li key={setHref} className="border-b-[1.5px] border-line">
                <Link href={setHref} className="group flex min-h-[72px] items-center gap-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-bold group-hover:underline">{title}</span>
                    <span className="block text-muted">{description}</span>
                  </span>
                  {bests[bestKey] !== undefined && <span className="text-xl font-black tabular-nums">{bests[bestKey]}%</span>}
                  <ChevronRight className="h-5 w-5 shrink-0" strokeWidth={2.75} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
