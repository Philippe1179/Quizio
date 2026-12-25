'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/** For games that shuffle on first render, where the server's order could never match the browser's. */
export default function ClientOnly({ children }: { children: React.ReactNode }) {
  const inBrowser = useSyncExternalStore(subscribe, () => true, () => false);
  return inBrowser ? children : null;
}
