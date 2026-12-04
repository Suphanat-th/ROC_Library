"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { X } from "lucide-react";
import type { PrizeAnnouncement } from "@/types/scroll";
import PrizeImage from "./PrizeImage";
import { TIER_ORDER, TIER_STYLE } from "./tierStyles";

interface Props {
  items: PrizeAnnouncement[];
  onDismiss: (key: string) => void;
  onDismissAll: () => void;
}

const MAX_SHOWN = 4;
const SPARKS = 16;

/** A card slams in from the right; the rarest Tiers (SSR, SR, R) also flash and throw sparks. */
function arrive(card: HTMLElement, delay: number) {
  const part = (name: string) => card.querySelector<HTMLElement>(`[data-fx="${name}"]`);
  const tl = gsap.timeline({ delay });
  tl.from(card, { x: 160, skewX: -14, opacity: 0, duration: 0.45, ease: "back.out(1.5)", clearProps: "transform,opacity" }, 0)
    .from(part("icon"), { scale: 0, rotation: -200, duration: 0.45, ease: "back.out(2.2)", clearProps: "transform" }, 0.12)
    .fromTo(part("sheen"), { xPercent: -140, opacity: 1 }, { xPercent: 520, opacity: 1, duration: 0.65, ease: "power2.inOut" }, 0.2)
    .set(part("sheen"), { opacity: 0 });

  const burst = part("burst");
  if (!burst || card.dataset.rare === undefined) return;
  tl.fromTo(part("flash"), { opacity: 0.85 }, { opacity: 0, duration: 0.45, ease: "power2.out" }, 0.18);
  tl.fromTo(part("ring"), { scale: 0.4, opacity: 1 }, { scale: 2.8, opacity: 0, duration: 0.55, ease: "power2.out" }, 0.22);
  for (let i = 0; i < SPARKS; i++) {
    const spark = document.createElement("span");
    spark.className = "absolute -left-1 -top-1 h-2 w-2 rotate-45 bg-current";
    burst.appendChild(spark);
    const angle = (i / SPARKS) * Math.PI * 2;
    const reach = gsap.utils.random(36, 110);
    tl.fromTo(
      spark,
      { x: 0, y: 0, scale: gsap.utils.random(0.6, 1.4), opacity: 1 },
      { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, scale: 0, opacity: 0, duration: gsap.utils.random(0.45, 0.8), ease: "power3.out", onComplete: () => spark.remove() },
      0.22,
    );
  }
}

// Congratulation toasts for Prizes flagged `announce`, newest on top, pinned under the Navbar.
export default function Announcements({ items, onDismiss, onDismissAll }: Props) {
  const shown = items.slice(0, MAX_SHOWN);
  const hidden = items.length - shown.length;
  const list = useRef<HTMLDivElement>(null);
  const tops = useRef(new Map<string, number>());
  const leaving = useRef(new Set<string>());

  const cards = () => Array.from(list.current?.querySelectorAll<HTMLElement>("[data-toast]") ?? []);

  // A new card arrives; a card that changed places glides from where it was. These short moves play even when
  // reduced motion is asked for (docs/adr/0005).
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    let arriving = 0;
    cards().forEach((card) => {
      const key = card.dataset.toast!;
      next.set(key, card.offsetTop);
      const before = tops.current.get(key);
      if (before === undefined) arrive(card, arriving++ * 0.08);
      else if (before !== card.offsetTop) gsap.fromTo(card, { y: before - card.offsetTop }, { y: 0, duration: 0.35, ease: "power3.out", clearProps: "transform" });
    });
    tops.current = next;
  });

  /** Slides the cards out, then lets the list forget them. */
  const leave = (keys: string[], done: () => void) => {
    const going = cards().filter((card) => keys.includes(card.dataset.toast!) && !leaving.current.has(card.dataset.toast!));
    if (going.length === 0) return done();
    going.forEach((card) => leaving.current.add(card.dataset.toast!));
    gsap.to(going, { x: 120, skewX: -8, scale: 0.9, opacity: 0, duration: 0.22, stagger: 0.05, ease: "power2.in", onComplete: done });
  };

  return (
    <div ref={list} className="toast toast-top toast-end top-20 z-50 w-96 max-w-[calc(100vw-1rem)] gap-3 p-0 pr-3">
      {shown.map((a) => {
        const style = TIER_STYLE[a.prize.tier];
        const rare = TIER_ORDER.indexOf(a.prize.tier) <= TIER_ORDER.indexOf("R");
        return (
          <div
            key={a.key}
            data-toast={a.key}
            data-rare={rare ? "" : undefined}
            role="status"
            className={`relative w-full overflow-hidden rounded-2xl border-2 bg-base-100 shadow-2xl ${style.border} ${style.glow}`}
          >
            <span
              aria-hidden="true"
              data-fx="sheen"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1/4 -skew-x-12 bg-linear-to-r from-transparent via-white/70 to-transparent opacity-0"
            />
            <span aria-hidden="true" data-fx="flash" className="pointer-events-none absolute inset-0 z-10 bg-white opacity-0" />
            <div className={`flex items-center gap-2 px-4 py-1.5 text-sm font-bold ${style.solid}`}>
              <span className="flex-1">Lucky Row !!</span>
              <button
                className="btn btn-ghost btn-xs btn-circle relative z-20 -mr-2"
                onClick={() => leave([a.key], () => onDismiss(a.key))}
                aria-label="ปิด"
              >
                <X size={14} />
              </button>
            </div>

            <div className={`flex items-center gap-4 p-4 ${style.bg}`}>
              <div className="relative shrink-0">
                <div data-fx="icon" className={`grid size-16 place-items-center rounded-xl border-2 bg-base-100 ${style.border}`}>
                  <PrizeImage src={a.prize.image} size={48} />
                </div>
                <span aria-hidden="true" data-fx="ring" className={`pointer-events-none absolute inset-0 rounded-full border-4 opacity-0 ${style.border}`} />
                <span aria-hidden="true" data-fx="burst" className={`pointer-events-none absolute left-1/2 top-1/2 ${style.text}`} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-base-content/60">ได้รับไอเท็ม</p>
                <p className="font-bold leading-tight">{a.prize.name}</p>
                <p className="mt-1 text-xs">
                  <span className={`font-bold ${style.text}`}>
                    {a.prize.tier} · {a.prize.rate.toFixed(2)}%
                  </span>
                  <span className="text-base-content/60"> · Row ที่ {a.row.toLocaleString()}</span>
                </p>
              </div>
            </div>
          </div>
        );
      })}

      {items.length > 1 && (
        <button className="btn btn-sm btn-neutral self-end shadow-lg" onClick={() => leave(shown.map((a) => a.key), onDismissAll)}>
          {hidden > 0 ? `+${hidden} ผู้โชคดีอีก · ` : ""}ปิดทั้งหมด
        </button>
      )}
    </div>
  );
}
