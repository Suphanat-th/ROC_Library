"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import {
  ElementDot,
  MonsterElementLists,
  Stat,
} from "@/components/MonsterStats";
import type { Monster } from "@/types/monster";

/** What the card shows of a monster; HIT may be unknown (a Memorial Dungeon boss read off the game's info window). */
export type MonsterCardData = Pick<
  Monster,
  | "id"
  | "name"
  | "image"
  | "lv"
  | "hp"
  | "race"
  | "property"
  | "scale"
  | "def"
  | "mdef"
  | "element"
> & { hit?: number };

/**
 * A monster as the Monster x3 page first drew it: a large picture, name, level, race, size and element, then what
 * the page has to say about it (`children`, such as its EXP and JOB), and its stats and element table folded under
 * "รายละเอียดสถานะ". Drawn with the Theme's tokens, so a page that sets them for its own palette dresses it too.
 */
export default function MonsterCard({
  monster: m,
  rank,
  group,
  tag,
  pixelated,
  children,
}: {
  monster: MonsterCardData;
  /** its place in a sorted list, shown small in the picture's corner */
  rank?: number;
  /** a short line under the element, such as where it lives */
  group?: string;
  /** a badge beside the name, such as a mode */
  tag?: ReactNode;
  /** a small sprite drawn at twice its size: keep its pixels sharp */
  pixelated?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const detailsId = `monster-${m.id}-${m.name.replace(/\W+/g, "")}-details`;

  return (
    <article className="flex flex-col rounded-box border border-base-300 bg-base-100 p-4 transition-shadow hover:shadow-md">
      {/* The picture gets the full width of the card. A fixed-height flex box makes a tall
          sprite shrink to fit instead of spilling over the numbers below. */}
      <div className="relative flex h-44 items-center justify-center overflow-hidden rounded-field bg-base-200 p-3 sm:h-52">
        {rank !== undefined && (
          <span className="absolute left-3 top-2 text-xs font-bold tabular-nums text-base-content/50">
            #{rank}
          </span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={m.image}
          alt=""
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.visibility = "hidden";
          }}
          className={`max-h-full max-w-full object-contain ${pixelated ? "[image-rendering:pixelated]" : ""}`}
        />
      </div>

      <div className="mt-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-base-content">
          <span className="truncate">{m.name}</span>
          {tag}
        </h2>
        <p className="text-sm text-base-content/70">
          Lv {m.lv} · {m.race} · {m.scale}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-base-content/60">
          <span className="inline-flex items-center gap-1.5">
            <ElementDot element={m.property.split(" ")[0]} />
            {m.property}
          </span>
          {group && <span>{group}</span>}
        </p>
      </div>

      {children}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={detailsId}
        className="btn btn-ghost btn-sm mt-3 min-h-11 justify-between border-base-300"
      >
        {open ? "ซ่อนรายละเอียด" : "รายละเอียดสถานะ"}
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          id={detailsId}
          className="mt-3 space-y-3 border-t border-base-300 pt-3"
        >
          <dl className="grid grid-cols-4 gap-2 text-center">
            <Stat label="HP" value={m.hp.toLocaleString()} />
            <Stat label="DEF" value={m.def} />
            <Stat label="MDEF" value={m.mdef} />
            <Stat label="HIT" value={m.hit ?? "–"} />
          </dl>
          <MonsterElementLists element={m.element} />
        </div>
      )}
    </article>
  );
}
