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
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
  const weekdayName = format({ weekday: 'long' });
  const monthDay = format({ month: 'long', day: 'numeric' });

  return (
    // A past quiz wears its own day's color.
    <div className="min-h-screen" data-day={new Date(`${date}T12:00:00Z`).getUTCDay()}>
      <Nav backHref="/daily" onDay />
      <main>
        <p className="bg-day px-5 text-center text-lg font-bold text-on-day">
          {weekdayName}’s quiz, {monthDay}
        </p>
        {matchesTodaysQuiz(date) ? (
          <div className="flex flex-col items-center gap-5 rounded-b-[36px] bg-day px-5 pb-9 pt-6 text-center text-on-day">
            <p className="max-w-md text-xl font-bold">
              This quiz has the same questions as today’s, so it’s locked until tomorrow.
            </p>
            <Link
              href="/daily"
              className="flex min-h-14 items-center rounded-[18px] bg-on-day px-7 text-lg font-extrabold text-white"
            >
              Play today’s quiz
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
