/* GSAP for the places that are on every page (Sidebar) or the first page (Home): it is fetched only after the page
   is on screen, so it never delays one (docs/adr/0005). Pages that are about their motion import "gsap" directly. */

export type Gsap = typeof import("gsap").gsap;

let pending: Promise<Gsap> | null = null;

export function loadMotion(): Promise<Gsap> {
  pending ??= Promise.all([import("gsap"), import("gsap/ScrambleTextPlugin")])
    .then(([core, scramble]) => {
      core.gsap.registerPlugin(scramble.ScrambleTextPlugin);
      return core.gsap;
    })
    .catch((error) => {
      pending = null; // the next call tries again
      throw error;
    });
  return pending;
}

/** Runs once the browser has nothing more urgent to do. Returns a way to call it off. */
export function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, 600);
  return () => window.clearTimeout(id);
}

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
