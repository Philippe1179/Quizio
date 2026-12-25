'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, Dumbbell, Sun, User, Users, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import SignInButton from './SignInButton';
import { Logo } from './Ring';

const TABS: { href: string; label: string; icon: LucideIcon; owns: RegExp }[] = [
  { href: '/', label: 'Today', icon: Sun, owns: /^\/($|daily)/ },
  { href: '/practice', label: 'Practice', icon: Dumbbell, owns: /^\/(practice|quiz|timed|type|flashcard|survival|map|flags|periodic|presidents)/ },
  { href: '/friends', label: 'Friends', icon: Users, owns: /^\/(friends|leaderboard|profile\/)/ },
  { href: '/profile', label: 'You', icon: User, owns: /^\/(profile$|settings)/ },
];

/**
 * The header, plus the tab bar on phones. Pages with a backHref are one level
 * down, so they get a back arrow instead of the tab bar.
 */
export default function Nav({ backHref, onDay = false }: { backHref?: string; onDay?: boolean }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();

  return (
    <>
      <header
        className={`sticky top-0 z-40 ${onDay ? 'bg-day text-on-day' : 'bg-paper'}`}
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-2 px-5">
          {backHref && (
            <Link href={backHref} aria-label="Back" className="-ml-2.5 flex h-11 w-11 items-center justify-center rounded-full">
              <ArrowLeft className="h-6 w-6" strokeWidth={2.75} />
            </Link>
          )}
          <Link href="/" aria-label="Quizio home"><Logo /></Link>
          <nav aria-label="Main" className="ml-auto hidden items-center gap-1 sm:flex">
            {TABS.map(({ href, label, owns }) => {
              const active = owns.test(pathname);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-11 items-center rounded-full px-4 font-bold ${
                    active ? (onDay ? 'bg-on-day text-white' : 'bg-day text-on-day') : 'hover:underline'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          {!loading && !user && (
            <SignInButton
              className={`ml-auto min-h-11 rounded-full px-5 font-bold sm:ml-2 ${
                onDay ? 'border-[2.5px] border-on-day' : 'bg-ink text-paper'
              }`}
            />
          )}
        </div>
      </header>

      {!backHref && (
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 gap-1 border-t-[1.5px] border-line bg-paper px-3 pt-2 sm:hidden"
          style={{ paddingBottom: 'max(0.6rem, env(safe-area-inset-bottom))' }}
        >
          {TABS.map(({ href, label, icon: Icon, owns }) => {
            const active = owns.test(pathname);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-sm font-bold ${
                  active ? 'bg-day text-on-day' : ''
                }`}
              >
                <Icon className="h-6 w-6" strokeWidth={2.4} />
                {label}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
