'use client';

import { useState } from 'react';
import Finale from '@/components/daily/Finale';
import { practiceFinales } from '@/lib/finale';

export default function FinalePractice() {
  const [round, setRound] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);

  return (
    <Finale
      key={round}
      prompt={practiceFinales[round % practiceFinales.length]}
      startedAt={startedAt}
      onStart={() => setStartedAt(Date.now())}
      onFinish={() => {}}
      onContinue={() => {
        setRound(round + 1);
        setStartedAt(Date.now());
      }}
      continueLabel="Try another"
    />
  );
}
