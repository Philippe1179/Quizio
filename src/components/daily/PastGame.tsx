'use client';

import { useMemo } from 'react';
import DailyGame from '@/components/daily/DailyGame';
import { getDailyQuiz } from '@/lib/daily';

export default function PastGame({ dateStr }: { dateStr: string }) {
  const quiz = useMemo(() => getDailyQuiz(dateStr), [dateStr]);
  return <DailyGame quiz={quiz} dateStr={dateStr} isArchive />;
}
