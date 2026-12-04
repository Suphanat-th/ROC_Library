'use client';

import { useEffect } from 'react';
import { useLoading } from '@/context/LoadingContext';
import { toolName } from '@/layout/sidebar/sidebar';

/**
 * Navigation feedback: the whole site is dimmed behind one loading box and takes no clicks or keys until
 * the new page arrives. The old page stays mounted underneath, untouched.
 */
export default function NavigationOverlay() {
  const { pendingHref } = useLoading();

  useEffect(() => {
    if (!pendingHref) return;
    const site = document.getElementById('site');
    if (!site) return;
    // `inert` stops the keyboard and screen readers too, not only the pointer.
    site.inert = true;
    return () => {
      site.inert = false;
    };
  }, [pendingHref]);

  if (!pendingHref) return null;

  const name = toolName(pendingHref);

  return (
    <div className="nav-overlay fixed inset-0 z-[100] flex cursor-wait items-center justify-center bg-black/55 p-6">
      <div
        role="status"
        className="flex w-full max-w-xs flex-col items-center gap-4 rounded-box border border-primary/40 bg-base-100 p-8 text-center text-base-content shadow-2xl"
      >
        <span className="loading loading-spinner w-16 text-primary" aria-hidden="true" />
        <p className="text-lg font-semibold">
          กำลังเปิดหน้า
          {name && <span className="mt-1 block text-primary">{name}</span>}
        </p>
      </div>
    </div>
  );
}
