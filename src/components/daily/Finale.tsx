'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import Ring, { type RingSlice } from '@/components/ui/Ring';
import {
  FINALE_MAX, FINALE_SECONDS, judge, rarerAnswers, type FinaleAnswer, type FinalePrompt,
} from '@/lib/finale';

const EXAMPLES = [
  { name: 'Apple', points: 10 },
  { name: 'Papaya', points: 32 },
  { name: 'Rambutan', points: 50 },
];

const button = 'min-h-[60px] w-full rounded-[20px] bg-day px-6 text-xl font-extrabold text-on-day';

function Bar({ points, className }: { points: number; className: string }) {
  return (
    <div className={`overflow-hidden rounded-full bg-white/20 ${className}`}>
      <div className="h-full rounded-full bg-day" style={{ width: `${(points / FINALE_MAX) * 100}%` }} />
    </div>
  );
}

function verdict(points: number) {
  if (points === 0) return 'The clock got you this time.';
  if (points >= 40) return 'Very few people would say that.';
  if (points >= 25) return 'A solid pick, off the beaten path.';
  return 'A popular answer. Go rarer next time.';
}

/**
 * One question with many right answers, where the rarest scores the most.
 * Wrong answers can be retried until time runs out. The first right one is final.
 */
export default function Finale({
  prompt,
  startedAt,
  slices,
  onStart,
  onFinish,
  onContinue,
  continueLabel,
}: {
  prompt: FinalePrompt;
  /** When the clock started, or null while the rules are showing. */
  startedAt: number | null;
  slices?: RingSlice[];
  onStart: () => void;
  onFinish: (answer: FinaleAnswer | null) => void;
  onContinue: () => void;
  continueLabel: string;
}) {
  const [typed, setTyped] = useState('');
  const [hint, setHint] = useState('');
  const [left, setLeft] = useState(FINALE_SECONDS);
  const [ended, setEnded] = useState<{ answer: FinaleAnswer | null } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const running = startedAt !== null && !ended;

  function end(answer: FinaleAnswer | null) {
    setEnded({ answer });
    onFinish(answer);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  const tick = useEffectEvent(() => {
    if (startedAt === null) return;
    const remaining = Math.ceil(FINALE_SECONDS - (Date.now() - startedAt) / 1000);
    setLeft(Math.min(FINALE_SECONDS, Math.max(0, remaining)));
    if (remaining > 0) return;
    // A right answer that was typed but not sent still counts.
    const last = judge(prompt, typed);
    end(last.kind === 'right' ? last.answer : null);
  });

  useEffect(() => {
    if (!running) return;
    input.current?.focus();
    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [running]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!running) return;
    const result = judge(prompt, typed);
    if (result.kind === 'right') { end(result.answer); return; }
    setHint(result.message);
    input.current?.focus();
    input.current?.select();
  }

  const points = ended?.answer?.points ?? 0;
  const rarer = ended ? rarerAnswers(prompt, points) : [];

  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-[#17130f] text-white">
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-2xl flex-col px-5 pb-6 pt-4">
        <div className="flex min-h-16 items-center justify-between">
          <span className="text-xl font-extrabold text-day">The finale</span>
          {running ? (
            <Ring
              slices={[{ weight: 1, won: left / FINALE_SECONDS }]}
              label={`${left} seconds left`}
              className="w-16 text-day"
            >
              <span className="text-xl font-black tabular-nums text-white">{left}</span>
            </Ring>
          ) : slices && (
            <Ring slices={slices} className="w-16 text-day" />
          )}
        </div>

        {ended ? (
          <>
            <div className="my-auto py-6">
              <p className="text-2xl font-bold">{ended.answer?.name ?? 'Out of time'}</p>
              <p aria-live="polite" className="text-[8rem] font-black leading-[0.95] tracking-tighter text-day">
                +{points}
              </p>
              <p className="mb-8 mt-2 text-xl">{verdict(points)}</p>
              <Bar points={points} className="h-[18px]" />
              <div className="mt-2 flex justify-between text-white/80">
                <span>Everyone says it</span>
                <span>Almost nobody does</span>
              </div>
              <p className="mt-6 text-lg text-white/80">
                {rarer.length === 0
                  ? 'It doesn’t get rarer than that.'
                  : `${ended.answer ? 'Rarer still' : 'You could have said'}: ${rarer.map((a) => `${a.name} (+${a.points})`).join(' or ')}.`}
              </p>
            </div>
            <button type="button" onClick={onContinue} className={button}>{continueLabel}</button>
          </>
        ) : running ? (
          <form onSubmit={submit} className="flex flex-1 flex-col pt-6 sm:pt-12">
            <h1 className="text-[2.1rem] font-black leading-[1.06] tracking-tight text-balance sm:text-5xl">
              Name the rarest {prompt.text}
            </h1>
            <label htmlFor="finale-answer" className="mt-6 font-semibold text-white/80">
              Wrong answers are free. Your first right one is final.
            </label>
            <input
              ref={input}
              id="finale-answer"
              value={typed}
              onChange={(e) => { setTyped(e.target.value); setHint(''); }}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="go"
              aria-describedby="finale-hint"
              className="mt-2 min-h-16 w-full rounded-[18px] bg-white px-[18px] text-[22px] font-bold text-[#17130f] outline-none ring-day focus:ring-4"
            />
            <p id="finale-hint" aria-live="polite" className="mb-3 mt-3 min-h-12 text-lg font-semibold leading-snug text-day">
              {hint}
            </p>
            <button type="submit" className={button}>Lock it in</button>
          </form>
        ) : (
          <>
            <div className="my-auto py-6">
              <h1 className="text-[2.75rem] font-black leading-none tracking-tight text-day">Find the rarest right answer</h1>
              <p className="mt-3.5 text-xl leading-snug">
                This one has lots of right answers. Skip the obvious ones: the fewer people who’d say yours, the more it scores.
              </p>
              <p className="mb-2.5 mt-7 text-lg font-bold">Say the question was “Name a fruit”</p>
              <ul>
                {EXAMPLES.map((example) => (
                  <li key={example.name} className="grid min-h-10 grid-cols-[6rem_1fr_2.5rem] items-center gap-2.5 text-lg">
                    <span className="font-semibold">{example.name}</span>
                    <Bar points={example.points} className="h-3.5" />
                    <span className="text-right font-black text-day">+{example.points}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-lg leading-snug text-white/80">
                You get {FINALE_SECONDS} seconds. If an answer is wrong, try again. Your first right answer is final.
              </p>
            </div>
            <button type="button" onClick={onStart} className={button}>Show me the question</button>
          </>
        )}
      </div>
    </div>
  );
}
