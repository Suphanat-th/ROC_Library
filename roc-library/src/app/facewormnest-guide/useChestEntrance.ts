"use client";

import { useLayoutEffect, useRef } from "react";
import { playWhenSeen } from "@/utils/effects";

/* Signature effect of Faceworm Nest: choosing a Zone deals out its Treasure chests. The list is under the map, so
   when it is off screen the chests wait and pop in as the player scrolls to it. */
export function useChestEntrance(zone: unknown) {
  const list = useRef<HTMLUListElement>(null);
  const last = useRef(zone);

  useLayoutEffect(() => {
    const ul = list.current;
    if (!ul || last.current === zone) return;
    last.current = zone;
    const moves = Array.from(ul.children, (li, i) =>
      li.animate(
        [
          { opacity: 0, scale: 0.55, translate: "0 28px", boxShadow: "0 0 0 3px var(--color-primary)" },
          { opacity: 1, scale: 1.06, translate: "0 0", offset: 0.7 },
          { opacity: 1, scale: 1, boxShadow: "0 0 0 0 transparent" },
        ],
        { duration: 210, delay: Math.min(i, 9) * 10, easing: "ease-out", fill: "backwards" },
      ),
    );
    return playWhenSeen(ul, moves);
  }, [zone]);

  return list;
}
