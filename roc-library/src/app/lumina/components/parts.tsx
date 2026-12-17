"use client";

import { useState } from "react";
import { Image as ImageIcon, Rotate3d, X } from "lucide-react";
import type { LuminaItem, LuminaMap } from "@/data/lumina";

export const num = (n: number) => n.toLocaleString("en-US");

/** An item with its picture from the game; a card shows a plain card mark, as the site has no picture of it. */
export function ItemTag({
  item,
  count,
  size = "md",
}: {
  item: LuminaItem;
  count?: number;
  size?: "sm" | "md";
}) {
  // the game's item pictures have a white ground: give them a white tile of their own
  const box = size === "sm" ? "h-8 w-7" : "h-11 w-9";
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`flex ${box} shrink-0 items-center justify-center overflow-hidden rounded-md bg-white p-0.5 ring-1 ring-(--lm-line)`}
      >
        {item.icon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/assets/images/lumina/items/${item.picture ?? item.id}.png`}
            alt=""
            loading="lazy"
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <span
            aria-hidden
            className="h-full w-full rounded border-2 border-(--lm-gold) bg-(--lm-gold)/20"
          />
        )}
      </span>
      <span className="leading-tight">
        {item.name}
        {count !== undefined && (
          <b className="ml-1.5 text-(--lm-maroon)">x{count}</b>
        )}
      </span>
    </span>
  );
}

/** A screenshot from the event page: nothing is downloaded until it is asked for. */
export function Shot({ file, alt }: { file: string; alt: string }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-bold text-(--lm-gold-ink) hover:bg-(--lm-cream) focus-visible:outline-2 focus-visible:outline-(--lm-gold)"
        onClick={() => setOpen(true)}
      >
        <ImageIcon className="h-3.5 w-3.5" aria-hidden />
        ดูภาพจากเกม
      </button>
    );
  }
  return (
    <figure className="relative w-fit max-w-full">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/assets/images/lumina/${file}.webp`}
        alt={alt}
        className="max-w-full rounded-lg ring-1 ring-(--lm-line)"
      />
      <button
        type="button"
        aria-label="ซ่อนภาพ"
        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
        onClick={() => setOpen(false)}
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </figure>
  );
}

/** A map and cell written the way players say it: ayothaya 157 111. */
export function Coords({
  map,
  at,
}: {
  map?: string;
  at?: { x: number; y: number };
}) {
  return (
    <span className="whitespace-nowrap rounded-md bg-(--lm-cream) px-1.5 py-0.5 font-mono text-xs text-(--lm-muted)">
      {[map, at && `${at.x} ${at.y}`].filter(Boolean).join(" ")}
    </span>
  );
}

/** A chapter's head: a gold Roman numeral, the title and where it happens. */
export function ChapterHead({
  id,
  mark,
  title,
  sub,
}: {
  id: string;
  mark: string;
  title: string;
  sub: string;
}) {
  return (
    <div className="flex items-center gap-4">
      <span
        aria-hidden
        className="flex h-12 w-12 shrink-0 rotate-45 items-center justify-center rounded-lg border-2 border-(--lm-gold) bg-(--lm-paper)"
      >
        <span className="-rotate-45 font-serif text-lg font-bold italic text-(--lm-gold-ink)">
          {mark}
        </span>
      </span>
      <div className="min-w-0">
        <h2 id={id} className="text-xl font-bold text-(--lm-ink) sm:text-2xl">
          {title}
        </h2>
        <p className="text-sm text-(--lm-muted)">{sub}</p>
      </div>
      <span
        aria-hidden
        className="hidden h-px flex-1 bg-linear-to-r from-(--lm-gold) to-transparent sm:block"
      />
    </div>
  );
}

/** A small "3D" button after a map's name; a map the site does not have yet shows as not available. */
export function View3dButton({
  map,
  onOpen,
  onHero = false,
}: {
  map: LuminaMap;
  onOpen: () => void;
  /** sits on the maroon hero bar: gold on maroon instead of gold ink on paper */
  onHero?: boolean;
}) {
  if (!map.map3d) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-(--lm-line) px-2 py-0.5 align-middle text-[11px] text-(--lm-muted)">
        <Rotate3d className="h-3 w-3" aria-hidden />
        3D ยังไม่มี
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`ดู ${map.name} แบบ 3D (โหลดประมาณ ${map.map3d})`}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 align-middle text-[11px] font-bold transition-colors hover:text-[#3b1a12] focus-visible:outline-2 ${
        onHero
          ? "border-(--lm-hero-gold) text-(--lm-hero-gold) hover:bg-(--lm-hero-gold) focus-visible:outline-(--lm-hero-gold)"
          : "border-(--lm-gold) text-(--lm-gold-ink) hover:bg-(--lm-gold) focus-visible:outline-(--lm-gold)"
      }`}
    >
      <Rotate3d className="h-3 w-3" aria-hidden />
      3D
    </button>
  );
}
