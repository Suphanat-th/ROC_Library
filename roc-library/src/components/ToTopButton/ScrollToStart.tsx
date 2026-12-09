"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { toolOf } from "@/components/Arrival/ArrivalEffect";
import { NAVIGATION_START_EVENT } from "@/utils/navigationEvents";

/** A Tool opens at its top (see GLOSSARY, Navigation feedback), also after Back or Forward. The page scrolls inside the
    Shell (`#scroller`), where Next's own scroll leaves a new page about 64 px down, its heading under the Navbar.
    A link to a place on a page (`#…`) is left to go there, and so is the very first page of a visit. */
export default function ScrollToStart() {
  const tool = toolOf(usePathname());
  const opened = useRef(tool);

  // Another Tool: once its page is in place
  useLayoutEffect(() => {
    if (opened.current === tool) return;
    opened.current = tool;
    if (location.hash) return;
    const box = document.getElementById("scroller");
    if (!box) return;
    box.scrollTop = 0;
    // Next scrolls once more when the page has settled; put it back if that moved it
    const frame = requestAnimationFrame(() => {
      if (!location.hash && box.scrollTop !== 0) box.scrollTop = 0;
    });
    return () => cancelAnimationFrame(frame);
  }, [tool]);

  // The same Tool again (its own link in the menu, or the other half of Status & Skill): the pathname does not say
  // "new page", so take the first scroll Next makes after the click and send it to the top
  useEffect(() => {
    let undo = () => {};
    const onStart = (event: Event) => {
      const target = new URL((event as CustomEvent<string>).detail, location.href);
      if (target.hash || toolOf(target.pathname) !== toolOf(location.pathname)) return;
      const box = document.getElementById("scroller");
      if (!box) return;
      undo();
      const toTop = () => {
        box.scrollTop = 0;
        undo();
      };
      const timer = window.setTimeout(() => undo(), 1500);
      box.addEventListener("scroll", toTop);
      undo = () => {
        window.clearTimeout(timer);
        box.removeEventListener("scroll", toTop);
        undo = () => {};
      };
    };
    window.addEventListener(NAVIGATION_START_EVENT, onStart);
    return () => {
      window.removeEventListener(NAVIGATION_START_EVENT, onStart);
      undo();
    };
  }, []);

  return null;
}
