'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import AuthModal from './AuthModal';

export default function SignInButton({
  className = 'min-h-11 rounded-full bg-ink px-5 font-bold text-paper',
  children = 'Sign in',
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>{children}</button>
      {/* In the body, so it covers the header and tab bar. */}
      {open && createPortal(<AuthModal onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}
