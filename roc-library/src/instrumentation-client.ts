import { NAVIGATION_START_EVENT } from "@/utils/navigationEvents";

/**
 * Next calls this for every client-side move: a clicked link, router.push / replace, and Back / Forward.
 * It feeds Navigation feedback (src/context/LoadingContext.tsx).
 */
export function onRouterTransitionStart(href: string) {
  // Sent after the router's own call has finished: a state update made inside it would be held back
  // until the new page is ready, which is exactly when the feedback is no longer wanted.
  queueMicrotask(() => window.dispatchEvent(new CustomEvent(NAVIGATION_START_EVENT, { detail: href })));
}
