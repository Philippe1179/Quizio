'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import DailyGame from './DailyGame';
import { getDailyQuestions, getTodayUTC } from '@/lib/daily';
import { addDays, dayColor, monthDay, weekdayName } from '@/lib/days';
import type { Question } from '@/lib/questions';

export default function DailyContent() {
  const [dateStr, setDateStr] = useState<string>('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [showArchive, setShowArchive] = useState(false);

  useEffect(() => {
    const d = getTodayUTC();
    setDateStr(d);
    setQuestions(getDailyQuestions(d));
  }, []);

  const handleComplete = useCallback(() => setShowArchive(true), []);

  if (!dateStr) return <div className="h-80 rounded-b-[36px] bg-day" />;

  const pastDays = Array.from({ length: 14 }, (_, i) => addDays(dateStr, -(i + 1)));

  return (
    <>
      <DailyGame questions={questions} dateStr={dateStr} onComplete={handleComplete} />
      {showArchive && (
        <section className="mx-auto max-w-2xl px-5 pb-12">
          <h2 className="text-2xl font-extrabold">Quizzes you can still play</h2>
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
            {pastDays.map((date) => (
              <Link
                key={date}
                href={`/daily/${date}`}
                aria-label={`${weekdayName(date)}, ${monthDay(date)}`}
                className="flex min-h-16 flex-col items-center justify-center rounded-2xl font-bold text-on-day"
                style={{ background: dayColor(date) }}
              >
                <span>{weekdayName(date).slice(0, 3)}</span>
                <span className="text-xl font-black leading-none">{Number(date.slice(8))}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
