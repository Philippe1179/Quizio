import Nav from '@/components/ui/Nav';
import PracticeMenu from '@/components/practice/PracticeMenu';
import { getCategoryById } from '@/lib/categories';

export const metadata = { title: 'Practice | Quizio' };

export default async function PracticePage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const { topic } = await searchParams;
  return (
    <div className="min-h-screen pb-24 sm:pb-0">
      <Nav />
      <main className="mx-auto max-w-5xl px-5 py-6 sm:py-10">
        <PracticeMenu initialTopic={getCategoryById(topic ?? '')?.id ?? 'countries'} />
      </main>
    </div>
  );
}
