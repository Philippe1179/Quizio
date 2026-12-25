import Nav from '@/components/ui/Nav';
import PeriodicTableGame from '@/components/periodic/PeriodicTableGame';

export default function PeriodicPage() {
  return (
    <div className="min-h-screen">
      <Nav backHref="/practice" />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <PeriodicTableGame />
      </main>
    </div>
  );
}
