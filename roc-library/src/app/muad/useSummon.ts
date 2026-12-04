"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";

/* The showcase "summons" its set: the circle charges, the character rises and the equipment flies out of them to its
   places. Swapping between the normal and the Costume set does it again, shorter. It is short and plays even when
   reduced motion is asked for; what keeps moving afterwards (CSS) does not (docs/adr/0005). */
export function useSummon(ready: boolean, set: string) {
  const scope = useRef<HTMLElement>(null);
  const arrived = useRef(false);

  useLayoutEffect(() => {
    const root = scope.current;
    if (!ready || !root) return;
    const first = !arrived.current;
    arrived.current = true;

    const context = gsap.context(() => {
      const one = (name: string) => root.querySelector<HTMLElement>(`[data-muad="${name}"]`);
      const stage = one("stage");
      const hero = one("hero");
      const burst = one("burst");
      if (!stage || !hero || !burst) return;

      const box = stage.getBoundingClientRect();
      const centre = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      // Measured before anything is moved.
      const chips = Array.from(root.querySelectorAll<HTMLElement>('[data-muad="chip"]'), (el) => {
        const r = el.getBoundingClientRect();
        return { el, x: centre.x - (r.left + r.width / 2), y: centre.y - (r.top + r.height / 2) };
      });

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      if (first) {
        tl.from(stage, { scale: 0.4, opacity: 0, duration: 0.34, ease: "back.out(1.7)", clearProps: "transform,opacity" }, 0)
          .from(hero, { y: 46, opacity: 0, duration: 0.36, clearProps: "transform,opacity" }, 0.08)
          .from(root.querySelectorAll('[data-muad="stat"]'), { y: -12, opacity: 0, duration: 0.22, stagger: 0.03, clearProps: "transform,opacity" }, 0.1);
      } else {
        tl.fromTo(hero, { scale: 0.8, filter: "brightness(3)" }, { scale: 1, filter: "brightness(1)", duration: 0.4, ease: "back.out(2)", clearProps: "transform,filter" }, 0);
      }
      tl.fromTo(burst, { scale: 0.5, opacity: 1 }, { scale: 1.9, opacity: 0, duration: 0.55, ease: "power2.out" }, 0.08);
      chips.forEach(({ el, x, y }, i) => {
        tl.from(el, { x, y, scale: 0.15, rotation: gsap.utils.random(-25, 25), opacity: 0, duration: 0.34, ease: "back.out(1.2)", clearProps: "transform,opacity" }, 0.08 + i * 0.018);
      });
    }, root);

    return () => context.revert();
  }, [ready, set]);

  return scope;
}
