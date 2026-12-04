"use client";

import { useEffect, useRef } from "react";
import type { Swiper as SwiperClass } from "swiper";
import { loadMotion, whenIdle, type Gsap } from "@/utils/motion";

const parts = (slide: Element, name: string) => Array.from(slide.querySelectorAll<HTMLElement>(`[data-slide="${name}"]`));

function sheen(gsap: Gsap, slide: Element) {
  gsap.fromTo(parts(slide, "sheen"), { xPercent: -160, opacity: 1 }, { xPercent: 420, duration: 0.6, ease: "power2.inOut", opacity: 1, onComplete() { gsap.set(this.targets(), { opacity: 0 }); } });
}

function lockKicker(gsap: Gsap, slide: Element) {
  parts(slide, "kicker").forEach((el) =>
    gsap.to(el, { duration: 0.55, ease: "none", scrambleText: { text: "{original}", chars: "upperCase", speed: 0.8 } }),
  );
}

/** A banner coming into view for the first time: the words step in, the big mark slams down and the art deals itself. */
function enter(gsap: Gsap, slide: Element) {
  const tl = gsap.timeline({ defaults: { ease: "power3.out", clearProps: "transform,opacity" } });
  tl.from(parts(slide, "title"), { y: 34, skewY: 5, opacity: 0, duration: 0.36 }, 0.04)
    .from(parts(slide, "text"), { x: -28, opacity: 0, duration: 0.28, stagger: 0.06 }, 0.14)
    .from(parts(slide, "glyph"), { scale: 2.4, rotation: -14, opacity: 0, duration: 0.42, ease: "back.out(1.5)" }, 0.06)
    .from(parts(slide, "piece"), { y: 90, scale: 0.35, rotation: () => gsap.utils.random(-30, 30), opacity: 0, duration: 0.36, stagger: 0.028, ease: "back.out(1.8)" }, 0.08);
  lockKicker(gsap, slide);
  sheen(gsap, slide);
}

/** The banner already on screen when GSAP arrives: nothing is hidden, it only comes alive. */
function greet(gsap: Gsap, slide: Element) {
  gsap.to(parts(slide, "piece"), { keyframes: { y: [0, -22, 0], scale: [1, 1.08, 1] }, duration: 0.55, stagger: 0.05, ease: "power2.inOut", clearProps: "transform" });
  lockKicker(gsap, slide);
  sheen(gsap, slide);
}

/** Each banner plays once per visit to the home page. Like the Sidebar, it plays even when reduced motion is asked
    for (docs/adr/0005). */
export function useSlideEntrance() {
  const swiper = useRef<SwiperClass | null>(null);
  const motion = useRef<Gsap | null>(null);
  const played = useRef(new Set<string>());

  const show = (how: (gsap: Gsap, slide: Element) => void) => {
    const gsap = motion.current;
    const slide = swiper.current?.slides[swiper.current.activeIndex];
    const id = slide?.querySelector<HTMLElement>("[data-slide-id]")?.dataset.slideId;
    if (!gsap || !slide || !id || played.current.has(id)) return;
    played.current.add(id);
    how(gsap, slide);
  };

  useEffect(() => {
    let gone = false;
    const cancel = whenIdle(() => {
      loadMotion().then(
        (gsap) => {
          if (gone) return;
          motion.current = gsap;
          show(greet);
        },
        () => {},
      );
    });
    return () => {
      gone = true;
      cancel();
    };
  }, []);

  return {
    onSwiper: (instance: SwiperClass) => {
      swiper.current = instance;
    },
    onSlideChangeTransitionStart: () => show(enter),
  };
}
