import { minimapPosition } from "@/utils/mapRoute";
import type { LuminaMap } from "@/data/lumina";

export type PinState = "todo" | "next" | "done";

export interface Pin {
  x: number;
  y: number;
  /** a step number on the pin; a plain pulsing dot when missing */
  label?: string;
  state?: PinState;
  title?: string;
}

const PIN: Record<PinState, string> = {
  todo: "h-5 min-w-5 px-1 bg-(--lm-hero-gold) text-[#3b1a12]",
  next: "z-10 h-7 min-w-7 px-1 bg-(--lm-hero) text-(--lm-hero-gold) ring-2 ring-(--lm-hero-gold)",
  done: "h-5 min-w-5 px-1 bg-[#d8ccb8] text-[#3b1a12]/60 opacity-60",
};

/** A map's minimap from the game, with pins on the cells. It keeps a dark ground in both Theme modes, as the game
    draws minimaps for a dark window. */
export default function Minimap({
  map,
  pins = [],
  caption,
  className = "",
}: {
  map: LuminaMap;
  pins?: Pin[];
  /** the map's name, written on the picture */
  caption?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative aspect-square shrink-0 overflow-hidden rounded-xl bg-neutral ring-1 ring-(--lm-line) ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/assets/images/minimap/${map.code}.webp`}
        alt={`แผนที่ ${map.name}`}
        loading="lazy"
        className="h-full w-full"
      />
      {caption && (
        <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent px-2.5 pb-1.5 pt-5 text-xs font-bold text-white">
          {map.name}
        </span>
      )}
      {pins.map((pin) => {
        const at = minimapPosition(map, pin.x, pin.y);
        if (!at) return null;
        const style = { left: `${at.left * 100}%`, top: `${at.top * 100}%` };
        return pin.label ? (
          <span
            key={`${pin.x},${pin.y}`}
            title={pin.title}
            style={style}
            className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white whitespace-nowrap text-[11px] font-black shadow-[0_0_0_2px_rgb(0_0_0/0.7)] transition-[width,height,opacity] duration-300 ${PIN[pin.state ?? "todo"]}`}
          >
            {pin.label}
          </span>
        ) : (
          <span
            key={`${pin.x},${pin.y}`}
            aria-hidden
            style={style}
            className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2"
          >
            <span className="absolute -inset-1.5 rounded-full border-2 border-(--lm-hero-gold) motion-safe:animate-ping" />
            <span className="absolute inset-0 rounded-full border-2 border-white bg-(--lm-hero-gold) ring-2 ring-black" />
          </span>
        );
      })}
    </div>
  );
}
