"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { EASE } from "@/utils/effects";

/* Signature effect of the Guarantee page: choosing another Garantee Gacha brings its grade SS items in first, in a
   gold light, with the grade S items after them. */
export function useSlotEntrance(slot: RefObject<HTMLElement | null>, chosen: string) {
  const last = useRef(chosen);
  useLayoutEffect(() => {
    if (last.current === chosen) return;
    last.current = chosen;
    const items = (tier: string) => slot.current?.querySelectorAll(`[data-tier="${tier}"] li`) ?? [];
    items("gold").forEach((li, i) =>
      li.animate(
        [
          { opacity: 0, scale: 0.6, boxShadow: "0 0 0 4px var(--key-gold), 0 0 26px var(--key-gold)", borderRadius: "0.75rem" },
          { opacity: 1, scale: 1, boxShadow: "0 0 0 0 transparent, 0 0 0 transparent", borderRadius: "0.75rem" },
        ],
        { duration: 200, delay: Math.min(i, 10) * 10, easing: EASE, fill: "backwards" },
      ),
    );
    items("silver").forEach((li, i) =>
      li.animate([{ opacity: 0, translate: "0 16px" }, { opacity: 1, translate: "0 0" }], { duration: 140, delay: 100 + Math.min(i, 6) * 10, easing: EASE, fill: "backwards" }),
    );
  }, [slot, chosen]);
}
