'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { NAVIGATION_START_EVENT } from '@/utils/navigationEvents';

interface LoadingContextType {
  /** Full-screen overlay for long blocking work (e.g. image export). Not for route changes. */
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  /** Path of the page being loaded; null once it is shown. */
  pendingHref: string | null;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

export function LoadingProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isLoading, setIsLoading] = useState(false);
  const [pending, setPending] = useState<{ href: string; from: string } | null>(null);
  const [shownPath, setShownPath] = useState(pathname);

  // Another page is on screen: whatever was pending is over.
  if (shownPath !== pathname) {
    setShownPath(pathname);
    setPending(null);
  }

  // There is deliberately no timeout: the feedback stays until the new page arrives.
  const pendingHref = pending && pending.from === pathname ? pending.href : null;

  useEffect(() => {
    const onStart = (event: Event) => {
      const target = new URL((event as CustomEvent<string>).detail, window.location.href).pathname;
      // Same page (a new query or #anchor, or Back to the page still on screen) shows nothing.
      setPending(target === pathname ? null : { href: target, from: pathname });
    };
    // A page brought back by the browser's Back button must not come back still covered.
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(null);
    };
    window.addEventListener(NAVIGATION_START_EVENT, onStart);
    window.addEventListener('pageshow', onShow);
    return () => {
      window.removeEventListener(NAVIGATION_START_EVENT, onStart);
      window.removeEventListener('pageshow', onShow);
    };
  }, [pathname]);

  return (
    <LoadingContext.Provider value={{ isLoading, setIsLoading, pendingHref }}>
      {children}
    </LoadingContext.Provider>
  );
}

export function useLoading() {
  const context = useContext(LoadingContext);
  if (context === undefined) {
    throw new Error('useLoading must be used within a LoadingProvider');
  }
  return context;
}
