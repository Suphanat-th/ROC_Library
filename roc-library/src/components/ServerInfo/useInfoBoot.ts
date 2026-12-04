"use client";

import { useEffect, useRef } from "react";
import { loadMotion, whenIdle, type Gsap } from "@/utils/motion";

/* Server Info "reads out" the first time it is looked at: a scan crosses the card, the heading and the rates run
   through characters and lock. The card is on screen all along; nothing is hidden while GSAP is fetched. */
function readOut(gsap: Gsap, card: HTMLElement) {
  const all = (name: string) => Array.from(card.querySelectorAll<HTMLElement>(`[data-info="${name}"]`));
  const tl = gsap.timeline();
  all("scan").forEach((el) => tl.fromTo(el, { left: "-30%", opacity: 1 }, { left: "110%", opacity: 1, duration: 0.6, ease: "power1.inOut", onComplete: () => void gsap.set(el, { opacity: 0 }) }, 0));
  all("heading").forEach((el) => tl.to(el, { duration: 0.55, ease: "none", scrambleText: { text: "{original}", chars: "upperAndLowerCase", speed: 0.9 } }, 0));
  all("tag").forEach((el, i) => tl.from(el, { scale: 1.8, duration: 0.3, ease: "back.out(2.5)", clearProps: "transform" }, 0.08 + i * 0.08));
  all("total").forEach((el, i) => tl.to(el, { duration: 0.45, ease: "none", scrambleText: { text: "{original}", chars: "0123456789", speed: 1 } }, 0.08 + i * 0.08));
}

export function useInfoBoot() {
  const card = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = card.current;
    if (!el) return;
    let gone = false;
    let observer: IntersectionObserver | null = null;
    let context: ReturnType<Gsap["context"]> | null = null;
    const cancel = whenIdle(() => {
      loadMotion().then(
        (gsap) => {
          if (gone) return;
          observer = new IntersectionObserver(
            ([entry]) => {
              if (!entry.isIntersecting) return;
              observer?.disconnect();
              context = gsap.context(() => readOut(gsap, el), el);
            },
            { threshold: 0.25 },
          );
          observer.observe(el);
        },
        () => {},
      );
    });
    return () => {
      gone = true;
      cancel();
      observer?.disconnect();
      context?.revert();
    };
  }, []);

  return card;
}
