"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

/* The To top button (see GLOSSARY). The page scrolls inside the Shell (`#scroller` in the root layout), not the
   window, so this listens to that box. The way up is drawn here, not by the browser's own smooth scroll, which a
   system with its animation effects turned off (Windows) silently skips; it lasts 0.3 s for everyone. */

const SHOW_AFTER = 300;
const GAP = 24;
const SIZE = 48;
const RISE_MS = 300;

const scroller = () => document.getElementById("scroller");

/** How far above the bottom edge the button must sit to clear a bar a Tool keeps along the bottom (`data-bottom-bar`). */
function liftOverBars(): number {
  const spot = { left: innerWidth - GAP - SIZE, right: innerWidth - GAP, top: innerHeight - GAP - SIZE, bottom: innerHeight - GAP };
  let lift = GAP;
  for (const bar of document.querySelectorAll<HTMLElement>("[data-bottom-bar]")) {
    const r = bar.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right <= spot.left || r.left >= spot.right || r.top >= spot.bottom || r.bottom <= spot.top) continue;
    lift = Math.max(lift, innerHeight - r.top + 12);
  }
  return Math.round(lift);
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function riseToTop(box: HTMLElement) {
  const from = box.scrollTop;
  const began = performance.now();
  let frame = 0;
  const events = ["wheel", "touchstart", "keydown", "mousedown"];
  const stop = () => {
    cancelAnimationFrame(frame);
    events.forEach((type) => window.removeEventListener(type, stop));
  };
  events.forEach((type) => window.addEventListener(type, stop, { passive: true }));
  const step = (now: number) => {
    const t = Math.min(1, (now - began) / RISE_MS);
    box.scrollTop = from * (1 - easeOut(t));
    if (t < 1) frame = requestAnimationFrame(step);
    else stop();
  };
  frame = requestAnimationFrame(step);
}

export default function ToTopButton() {
  const [isVisible, setIsVisible] = useState(false);
  const [lift, setLift] = useState(GAP);

  useEffect(() => {
    const box = scroller();
    if (!box) return;
    const update = () => {
      setIsVisible(box.scrollTop > SHOW_AFTER);
      setLift(liftOverBars());
    };
    update();
    box.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    // a bar can come and go without any scrolling (the Rewards page's total appears on the first pick)
    const watch = window.setInterval(update, 400);
    return () => {
      box.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.clearInterval(watch);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <button
      type="button"
      onClick={() => {
        const box = scroller();
        if (box) riseToTop(box);
      }}
      className="btn btn-primary btn-circle effect-pop fixed z-30 shadow-lg"
      style={{ right: GAP, bottom: lift, transition: "bottom 0.2s ease, background-color 0.2s, border-color 0.2s" }}
      title="กลับขึ้นบนสุด"
      aria-label="กลับขึ้นบนสุด"
    >
      <ArrowUp aria-hidden="true" className="h-5 w-5" />
    </button>
  );
}
