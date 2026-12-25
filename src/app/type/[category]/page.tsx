import ClientOnly from '@/components/ui/ClientOnly';
import Nav from '@/components/ui/Nav';
import { getCategoryById } from '@/lib/categories';
import { getQuestions, isTypeable } from '@/lib/questions';
import { notFound } from 'next/navigation';
import TypeGame from '@/components/type/TypeGame';

export default async function TypeAnswerPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const cat = getCategoryById(category);
  if (!cat) notFound();

  const questions = getQuestions(category).filter(isTypeable);
  if (questions.length === 0) notFound();

  return (
    <div className="min-h-screen">
      <Nav backHref={`/practice?topic=${category}`} />
      <main className="max-w-2xl mx-auto px-6 py-10">
        <div className="mb-8">
          <span className="text-sm text-muted font-medium">{cat.label}</span>
          <h2 className="text-2xl font-black tracking-tight mt-1">Type it</h2>
        </div>
        <ClientOnly>
          <TypeGame questions={questions} category={category} />
        </ClientOnly>
      </main>
    </div>
  );
}
