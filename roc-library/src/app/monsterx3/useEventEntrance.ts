"use client";

import { useEffect, useRef } from "react";
import { EASE } from "@/utils/effects";

/* Signature effect of Monster x3: as the page opens its monster cards pop up in turn and the big "x3" is stamped on.
   The cards are only moved, never hidden: on a page opened from a link they are already on screen. */
export function useEventEntrance() {
  const page = useRef<HTMLElement>(null);
  useEffect(() => {
    const cards = Array.from(page.current?.querySelectorAll("article") ?? []).filter((card) => card.getBoundingClientRect().top < window.innerHeight);
    cards.forEach((card, i) =>
      card.animate([{ translate: "0 0", scale: 1 }, { translate: "0 18px", scale: 0.95, offset: 0.01 }, { translate: "0 -6px", scale: 1.02, offset: 0.65 }, { translate: "0 0", scale: 1 }], {
        duration: 300,
        delay: Math.min(i, 6) * 45,
        easing: EASE,
      }),
    );
    page.current?.querySelector("[data-stamp]")?.animate(
      [
        { opacity: 0, scale: 2.6, rotate: "-16deg" },
        { opacity: 1, scale: 0.92, rotate: "3deg", offset: 0.7 },
        { opacity: 1, scale: 1, rotate: "0deg" },
      ],
      { duration: 340, delay: 220, easing: EASE, fill: "backwards" },
    );
  }, []);
  return page;
}
