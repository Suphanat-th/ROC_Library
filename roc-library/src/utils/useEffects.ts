"use client";

import { useEffect, useRef, useState } from "react";
import { playWhenSeen } from "./effects";

/** The value once it has stopped changing for a moment, so that nothing flashes at every key typed. */
export function useSettled<T>(value: T, wait = 220): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), wait);
    return () => window.clearTimeout(timer);
  }, [value, wait]);
  return settled;
}

/** Runs `play` each time `value` changes, but not for the value the page opened with. */
export function useOnChange(value: unknown, play: () => void) {
  const last = useRef(value);
  useEffect(() => {
    if (Object.is(last.current, value)) return;
    last.current = value;
    play();
  });
}

/** Each element matching `selector` that is below the screen when the page opens comes in as it is scrolled to. What
    is already on screen is left alone, so nothing the player is looking at is hidden. */
export function useRevealOnScroll<T extends HTMLElement>(selector: string) {
  const scope = useRef<T>(null);
  useEffect(() => {
    const below = Array.from(scope.current?.querySelectorAll(selector) ?? []).filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight,
    );
    const stops = below.map((el) =>
      playWhenSeen(el, [
        el.animate(
          [
            // no clip-path: the browser counts only the unclipped part as seen, so a tall element jumped into
            // (a link, the page's own scroll) would stay hidden until its top came back on screen
            { opacity: 0, translate: "0 44px" },
            { opacity: 1, translate: "0 0" },
          ],
          { duration: 360, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" },
        ),
      ]),
    );
    return () => stops.forEach((stop) => stop());
  }, [selector]);
  return scope;
}
