"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { EASE, QUICK, glow } from "@/utils/effects";

/** The boss's picture flies from where the player pressed to its new place in the Queue. */
function fly(row: HTMLElement, from: { x: number; y: number }) {
  const picture = row.querySelector("img");
  if (!picture) return;
  const to = picture.getBoundingClientRect();
  const ghost = document.createElement("img");
  ghost.src = picture.src;
  ghost.alt = "";
  ghost.setAttribute("aria-hidden", "true");
  ghost.className = "fly-ghost";
  document.body.appendChild(ghost);
  // when the new row is above the screen, the picture flies to the top edge, under the Navbar
  const y = Math.min(window.innerHeight - 40, Math.max(88, to.top + to.height / 2));
  ghost.animate(
    [
      { translate: `${from.x}px ${from.y}px`, scale: 0.5, opacity: 1 },
      { translate: `${(from.x + to.left + to.width / 2) / 2}px ${Math.min(from.y, y) - 70}px`, scale: 1.3, opacity: 1, offset: 0.45 },
      { translate: `${to.left + to.width / 2}px ${y}px`, scale: 0.8, opacity: 0.2 },
    ],
    { duration: QUICK, easing: "ease-in-out" },
  ).onfinish = () => ghost.remove();
}

/* Signature effect of the MVP Hunter: a newly timed boss shoots into the Queue, rows that change places glide there,
   and a Death time set again flashes its row. */
export function useQueueMotion() {
  const section = useRef<HTMLElement>(null);
  const seen = useRef<Map<string, { top: number; death: string }> | null>(null);
  const pressed = useRef<{ x: number; y: number; at: number } | null>(null);

  useEffect(() => {
    const note = (e: PointerEvent) => (pressed.current = { x: e.clientX, y: e.clientY, at: Date.now() });
    window.addEventListener("pointerdown", note, true);
    return () => window.removeEventListener("pointerdown", note, true);
  }, []);

  useLayoutEffect(() => {
    const rows = Array.from(section.current?.querySelectorAll<HTMLElement>("[data-queue]") ?? []);
    const before = seen.current;
    seen.current = new Map(rows.map((row) => [row.dataset.queue!, { top: row.offsetTop, death: row.dataset.death! }]));
    if (!before) return; // the Queue as it was saved: the Arrival effect brings it in

    rows.forEach((row) => {
      const old = before.get(row.dataset.queue!);
      if (!old) {
        row.animate([{ opacity: 0, translate: "72px 0", scale: 0.95 }, { opacity: 1, translate: "0 0", scale: 1 }], { duration: 200, delay: 100, easing: EASE, fill: "backwards" });
        glow(row);
        if (pressed.current && Date.now() - pressed.current.at < 1500) fly(row, pressed.current);
        return;
      }
      if (old.top !== row.offsetTop) row.animate([{ translate: `0 ${old.top - row.offsetTop}px` }, { translate: "0 0" }], { duration: 260, easing: EASE });
      if (old.death !== row.dataset.death) glow(row);
    });
  });

  return section;
}
