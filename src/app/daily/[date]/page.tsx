import Link from 'next/link';
import { notFound } from 'next/navigation';
import Nav from '@/components/ui/Nav';
import DailyGame from '@/components/daily/DailyGame';
import ArchiveLeaderboard from '@/components/daily/ArchiveLeaderboard';
import { getDailyQuestions, isValidPastDate, matchesTodaysQuiz } from '@/lib/daily';

export default async function ArchivePage({
  params,
}: {
  params: Promise<{ date: string }>;
}) {
  const { date } = await params;

  if (!isValidPastDate(date)) notFound();

  const questions = getDailyQuestions(date);

  return (
    <div className="min-h-screen">
      <Nav backHref="/daily" />
      <main className="max-w-2xl mx-auto px-6 py-10">
        <div className="mb-8">
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border border-zinc-500/30">
            Archive
          </span>
          <h2 className="text-2xl font-bold tracking-tight mt-3">Daily Challenge</h2>
          <p className="text-sm text-zinc-500 mt-1">{date}</p>
        </div>
        {matchesTodaysQuiz(date) ? (
          <div className="rounded-xl border border-black/10 dark:border-white/10 p-8 text-center flex flex-col items-center gap-4">
            <p className="text-zinc-500">
              This quiz has the same questions as today&apos;s challenge, so it&apos;s locked until tomorrow.
            </p>
            <Link
              href="/daily"
              className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-500 transition-colors text-sm"
            >
              Play today&apos;s challenge
            </Link>
          </div>
        ) : (
          <DailyGame questions={questions} dateStr={date} isArchive />
        )}
        <ArchiveLeaderboard dateStr={date} />
      </main>
    </div>
  );
}
