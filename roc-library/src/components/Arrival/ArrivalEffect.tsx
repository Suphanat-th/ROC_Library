"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { hasArrival } from "@/components/Loader/PageShapes";
import { EASE, QUICK } from "@/utils/effects";
import { lockHeading } from "./lockHeading";

/* The Arrival effect (see GLOSSARY): a line of light sweeps down, the heading locks in and the blocks of the page come
   in one after another. It waits while the whole page is a Skeleton. The blocks come in only after a move inside the
   site: on a page opened straight from a link they are already on screen and are left alone, unless they take the
   place of a Skeleton. It plays even when reduced motion is asked for (docs/adr/0005). */

const BLOCKS = 6;
/** /status and /skill are two doors into one Tool: moving between them is not arriving. */
export const toolOf = (path: string) => (path === "/skill" ? "/status" : path);

/** The Tools with a poster look of their own wear the effect in their own colour, more lightly. */
function posterColour(path: string): string | undefined {
  if (path.startsWith("/5thAnvs")) return "#fd6c01";
  if (path === "/monsterx3") return "var(--color-accent)";
  return undefined;
}

const shownChildren = (el: Element) => Array.from(el.children).filter((kid): kid is HTMLElement => kid instanceof HTMLElement && kid.offsetHeight > 0);

/** The first level of the page that holds more than one thing: those things are its blocks. When there are only a few,
    the tallest one that holds several things is opened up too. */
function blocksOf(root: Element): HTMLElement[] {
  let blocks = shownChildren(root);
  for (let depth = 0; depth < 4 && blocks.length === 1; depth++) blocks = shownChildren(blocks[0]);
  for (let turn = 0; turn < 2 && blocks.length > 0 && blocks.length < 4; turn++) {
    const open = blocks.filter((el) => shownChildren(el).length > 1).sort((a, b) => b.offsetHeight - a.offsetHeight)[0];
    if (!open) break;
    blocks = blocks.flatMap((el) => (el === open ? shownChildren(el) : [el]));
  }
  return blocks;
}

function rise(blocks: HTMLElement[], light: boolean) {
  blocks
    .filter((el) => el.getBoundingClientRect().top < window.innerHeight)
    .forEach((el, i) => {
      el.animate(
        [
          { opacity: light ? 0.7 : 0.5, translate: light ? "0 6px" : "0 10px" },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: QUICK, delay: Math.min(i, BLOCKS - 1) * 45, easing: EASE, fill: "backwards" },
      );
    });
}

/** What has just taken the place of a Skeleton that stood for part of a page. */
function replacements(records: MutationRecord[]): HTMLElement[] {
  const places = new Set(
    records
      .filter((record) => Array.from(record.removedNodes).some((node) => node instanceof HTMLElement && node.dataset.skeleton === "part"))
      .map((record) => record.target),
  );
  return records
    .filter((record) => places.has(record.target))
    .flatMap((record) => Array.from(record.addedNodes))
    .filter((node): node is HTMLElement => node instanceof HTMLElement && node.isConnected && !node.dataset.skeleton);
}

export default function ArrivalEffect() {
  const pathname = usePathname();
  const tool = toolOf(pathname);
  const first = useRef(true);
  const opened = useRef(tool);
  const [sweep, setSweep] = useState<{ turn: number; colour?: string }>({ turn: 0 });

  useLayoutEffect(() => {
    if (tool !== opened.current) first.current = false;
    if (!hasArrival(tool)) return;
    const root = document.getElementById("page");
    if (!root) return;
    const colour = posterColour(tool);
    const waiting = () => root.querySelector('[data-skeleton="page"]') !== null;
    // on a page opened from a link, what replaces a Skeleton was not on screen yet, so it may come in too
    const full = !first.current || waiting();
    let stops: (() => void)[] = [];
    let arrived = false;

    const arrive = () => {
      arrived = true;
      setSweep((last) => ({ turn: last.turn + 1, colour }));
      if (full) rise(blocksOf(root), Boolean(colour));
      if (colour) return;
      const headings = Array.from(root.querySelectorAll("h1")).filter((h) => h.offsetWidth > 1);
      stops = headings.slice(0, 2).map((heading) => lockHeading(heading, full));
    };
    const ready = () => root.childElementCount > 0 && !waiting();

    // runs before the browser paints what has just arrived, so nothing flashes before it comes in
    const watch = new MutationObserver((records) => {
      if (!arrived) {
        if (ready()) arrive();
      } else rise(replacements(records), Boolean(colour));
    });
    watch.observe(root, { childList: true, subtree: true });
    if (ready()) arrive();

    return () => {
      watch.disconnect();
      stops.forEach((stop) => stop());
    };
  }, [tool]);

  if (sweep.turn === 0) return null;
  return <div key={sweep.turn} aria-hidden className="arrive-scan" style={sweep.colour ? ({ "--scan": sweep.colour } as React.CSSProperties) : undefined} />;
}
