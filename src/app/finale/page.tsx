import type { Metadata } from 'next';
import Nav from '@/components/ui/Nav';
import FinalePractice from '@/components/practice/FinalePractice';

export const metadata: Metadata = { title: 'Rarest answer | Quizio' };

export default function FinalePage() {
  return (
    <div className="min-h-screen">
      <Nav backHref="/practice" />
      <main>
        <FinalePractice />
      </main>
    </div>
  );
}
