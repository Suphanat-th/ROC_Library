'use client';

import { useEffect } from 'react';
import { useLoading } from '@/context/LoadingContext';
import { toolName } from '@/layout/sidebar/sidebar';
import PageShape, { shapeOf } from './PageShapes';

/**
 * Navigation feedback: the Skeleton of the page being opened takes the content's place, with a label naming it, and
 * the whole site takes no clicks or keys until that page arrives. The old page stays mounted underneath, untouched.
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
    <div className="nav-overlay fixed inset-0 z-[100] cursor-wait">
      {/* the Navbar stays in sight above; everything under it is the coming page's shape */}
      <div className="absolute inset-x-0 bottom-0 top-16 overflow-hidden bg-base-200">
        <PageShape shape={shapeOf(pendingHref)} />
      </div>
      <div
        role="status"
        className="absolute bottom-6 left-1/2 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-full border border-primary/40 bg-base-100 px-5 py-3 text-base-content shadow-2xl"
      >
        <span className="loading loading-spinner loading-sm text-primary" aria-hidden="true" />
        <p className="truncate font-semibold">
          กำลังเปิดหน้า{name && <span className="ml-1 text-primary">{name}</span>}
        </p>
      </div>
    </div>
  );
}
