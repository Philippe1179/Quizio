import Nav from '@/components/ui/Nav';
import DailyContent from '@/components/daily/DailyContent';

export default function DailyPage() {
  return (
    <div className="min-h-screen">
      <Nav backHref="/" onDay />
      <main>
        <DailyContent />
      </main>
    </div>
  );
}
