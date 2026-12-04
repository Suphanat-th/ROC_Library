"use client";

import { useEffect } from "react";
import { loadMotion, whenIdle, type Gsap } from "@/utils/motion";

/* The text of the Sidebar's opening: each section's number and name run through characters and lock. The movement of
   the opening (scan line, rules drawing, modules folding down) is CSS (globals.css, "boot-"), which the browser can
   draw off the main thread and which needs nothing fetched. Like the rest of the Sidebar's effects it plays even when
   reduced motion is asked for. */
function lockText(gsap: Gsap, menu: HTMLElement) {
  const tl = gsap.timeline();
  const lock = (el: Element, chars: string, at: number) =>
    tl.to(el, { duration: 0.5, ease: "none", scrambleText: { text: "{original}", chars, speed: 0.8 } }, at);
  menu.querySelectorAll('[data-boot="eyebrow"]').forEach((el) => lock(el, "upperCase", 0.05));
  menu.querySelectorAll('[data-boot="bay"]').forEach((bay, column) => {
    const at = 0.06 + column * 0.045;
    bay.querySelectorAll('[data-boot="bay-name"]').forEach((el) => lock(el, "upperCase", at));
    bay.querySelectorAll('[data-boot="bay-number"]').forEach((el) => lock(el, "0123456789", at));
  });
}

export function useMenuBoot() {
  useEffect(() => {
    const flip = document.getElementById("sidebar-flip") as HTMLInputElement | null;
    const menu = document.querySelector<HTMLElement>(".shell-side");
    if (!flip || !menu) return;

    let gsap: Gsap | null = null;
    let context: ReturnType<Gsap["context"]> | null = null;
    let frame = 0;
    let gone = false;

    const cancelIdle = whenIdle(() => {
      loadMotion().then(
        (loaded) => {
          if (!gone) gsap = loaded;
        },
        () => {}, // without GSAP the menu opens the same, only the text stays still
      );
    });

    const play = () => {
      cancelAnimationFrame(frame);
      context?.revert();
      context = null;
      if (!flip.checked || !gsap) return;
      // A frame later, so a search left from last time has been cleared and every section is back on the board.
      frame = requestAnimationFrame(() => {
        context = gsap!.context(() => lockText(gsap!, menu), menu);
      });
    };

    flip.addEventListener("change", play);
    return () => {
      gone = true;
      cancelIdle();
      cancelAnimationFrame(frame);
      context?.revert();
      flip.removeEventListener("change", play);
    };
  }, []);
}
