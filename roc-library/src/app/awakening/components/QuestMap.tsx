import { minimapPosition } from "@/utils/mapRoute";
import type { AwakeningMap } from "@/data/awakening";

export interface MapPin {
  x: number;
  y: number;
  /** a number on the pin; a Warp mark when missing */
  label?: string;
  tone?: "red" | "blue" | "gold";
  /** done pins fade; the next one is drawn larger */
  state?: "done" | "next";
  title?: string;
}

const TONE: Record<NonNullable<MapPin["tone"]>, string> = {
  red: "bg-[#e5484d] text-white",
  blue: "bg-[#3e63dd] text-white",
  gold: "bg-[#f5c542] text-[#2a1d00]",
};

/** A map's minimap from the game with pins on its cells. It keeps a dark ground in both Theme modes, as the game
    draws minimaps for a dark window. */
export default function QuestMap({ map, pins, className = "" }: { map: AwakeningMap; pins: MapPin[]; className?: string }) {
  return (
    <figure className={`relative aspect-square overflow-hidden rounded-xl bg-neutral ring-1 ring-base-content/10 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/assets/images/minimap/${map.code}.webp`} alt={`แผนที่ ${map.name}`} loading="lazy" className="h-full w-full" />
      <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent px-2.5 pb-1.5 pt-5 text-xs font-bold text-white">
        {map.name} <span className="font-mono opacity-80">({map.code})</span>
      </figcaption>
      {pins.map((pin) => {
        const at = minimapPosition(map, pin.x, pin.y);
        if (!at) return null;
        const style = { left: `${at.left * 100}%`, top: `${at.top * 100}%` };
        return pin.label ? (
          <span
            key={`${pin.x},${pin.y}`}
            title={pin.title}
            style={style}
            className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white px-1 font-black shadow-[0_0_0_2px_rgb(0_0_0/0.7)] ${TONE[pin.tone ?? "gold"]} ${
              pin.state === "next" ? "z-10 h-8 min-w-8 text-sm ring-4 ring-[#f5c542]" : pin.state === "done" ? "h-5 min-w-5 text-[10px] opacity-40" : "h-6 min-w-6 text-xs"
            }`}
          >
            {pin.label}
          </span>
        ) : (
          <span
            key={`${pin.x},${pin.y}`}
            title={pin.title ?? "Warp"}
            style={style}
            className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#e5484d] ring-2 ring-black"
          />
        );
      })}
    </figure>
  );
}
