/**
 * One animation-frame loop shared by everything that draws on the page (every card of the Monster database), so a
 * list of dozens of sprites costs one `requestAnimationFrame` a frame, not one each. It runs only while something is
 * subscribed. The next frame is asked for before anything is drawn, and a picture that throws is dropped, so one bad
 * picture cannot stop the others.
 */
type Tick = (now: number) => void;

const subscribers = new Set<Tick>();
let raf = 0;

function run(now: number) {
  raf = subscribers.size ? requestAnimationFrame(run) : 0;
  for (const tick of subscribers) {
    try {
      tick(now);
    } catch {
      subscribers.delete(tick);
    }
  }
}

/** Calls `tick(now)` every frame until the returned function is called. */
export function onFrame(tick: Tick): () => void {
  subscribers.add(tick);
  if (!raf) raf = requestAnimationFrame(run);
  return () => {
    subscribers.delete(tick);
  };
}
