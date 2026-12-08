"use client";

import { useImperativeHandle, useRef, useState } from "react";

/* The Refine simulator's stage: the smith at his anvil, the equipment's Refine level on the anvil, and the word Success
   or Fail after each Refine attempt. It is the Tool's Signature effect (Web Animations, no GSAP) and plays even when
   the device asks for less motion, like the other simulators' scenes. The parent drives it through `control`. */

export type Pose = "ready" | "strike" | "success" | "fail";

/* The smith's four poses, made with ChatGPT from the ROC refine event art: square, transparent, the anvil in the same
   place in each (measured within 1%), so swapping them reads as one motion. All four are drawn at once and only the
   current one shown, so no swap waits for a download. */
const POSES: Pose[] = ["ready", "strike", "success", "fail"];
/** Who refines: the young smith for ordinary equipment, the old event smith (Berlin Blacksmith) for BP equipment. */
export type SmithId = "young" | "elder";

const SMITHS: Record<
  SmithId,
  {
    file: string;
    alt: Record<Pose, string>;
    /** Where things are in the square picture, as fractions of its side: the equipment on the anvil (where the hammer
        lands) and the front of the anvil (where the Refine level is shown). */
    hit: { x: number; y: number };
    level: { x: number; y: number };
  }
> = {
  young: {
    file: "smith",
    alt: {
      ready: "ช่างตีบวกง้างค้อน",
      strike: "ช่างตีบวกทุบค้อนลงทั่ง",
      success: "ช่างตีบวกดีใจ ตีสำเร็จ",
      fail: "ช่างตีบวกตกใจ ตีไม่สำเร็จ",
    },
    hit: { x: 0.76, y: 0.66 },
    level: { x: 0.775, y: 0.79 },
  },
  // Pixel-art poses made with ChatGPT, put into the same square by script with the anvil aligned on its stump.
  elder: {
    file: "elder",
    alt: {
      ready: "ตาลุงช่างตีบวกแบกค้อน",
      strike: "ตาลุงช่างตีบวกทุบค้อนลงทั่ง",
      success: "ตาลุงช่างตีบวกหัวเราะ ตีสำเร็จ",
      fail: "ตาลุงช่างตีบวกเกาหัว ตีไม่สำเร็จ",
    },
    hit: { x: 0.73, y: 0.6 },
    level: { x: 0.75, y: 0.72 },
  },
};

export type Result = "success" | "break" | "downgrade" | "protected";

export interface Outcome {
  result: Result;
  /** The line under the word: "Break ที่ +7", "Downgrade +8 → +7", the material... */
  note: string;
  /** The wanted level was reached with this attempt. */
  done: boolean;
}

export interface StageControl {
  /** Swings the hammer over `ms`; resolves the moment it lands. */
  strike: (ms: number) => Promise<void>;
  /** Shows an attempt's outcome: the smith's pose, the word, and the outcome's own motion, lighter when `ms` is short. */
  show: (outcome: Outcome, ms: number) => void;
  /** Takes the word away (a new run, a reset). */
  clear: () => void;
}

/** When in the swing the hammer lands. */
const IMPACT = 0.72;

const WORD: Record<Result, { text: string; tone: string }> = {
  success: { text: "Success", tone: "text-amber-200" },
  break: { text: "Break", tone: "text-red-400" },
  downgrade: { text: "Downgrade", tone: "text-orange-300" },
  protected: { text: "Protected", tone: "text-sky-300" },
};

const SHARD_COLOURS = ["#c9ced6", "#8a93a0", "#e8b04a", "#5b616b"];

export default function SmithStage({
  control,
  level,
  target,
  smith: who = "young",
  chipText,
  chipIcon,
  words = {},
}: {
  control: React.RefObject<StageControl | null>;
  level: number;
  target: number;
  smith?: SmithId;
  /** What the anvil shows in place of the Refine level (BP options: "ช่อง 4 · Lv3"). */
  chipText?: string;
  /** A small game icon shown before `chipText` (the option the slot holds). */
  chipIcon?: string;
  /** Words shown in place of the usual ones, by outcome. */
  words?: Partial<Record<Result, string>>;
}) {
  const look = SMITHS[who];
  const stage = useRef<HTMLDivElement>(null);
  const smith = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLSpanElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const [pose, setPose] = useState<Pose>("ready");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  /** Where the hammer lands, in the stage's own pixels. */
  const hitPoint = () => {
    const box = stage.current;
    const art = smith.current;
    if (!box || !art) return null;
    const b = box.getBoundingClientRect();
    const a = art.getBoundingClientRect();
    return { box, x: a.left - b.left + a.width * look.hit.x, y: a.top - b.top + a.height * look.hit.y, size: a.width };
  };

  const bit = (box: HTMLElement, x: number, y: number, className: string) => {
    const el = document.createElement("span");
    el.setAttribute("aria-hidden", "true");
    el.className = `pointer-events-none absolute ${className}`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    box.appendChild(el);
    return el;
  };

  const sparks = (count: number, hue: string, reach: number) => {
    const at = hitPoint();
    if (!at) return;
    for (let i = 0; i < count; i++) {
      const el = bit(at.box, at.x, at.y, "h-1.5 w-1.5 rounded-full");
      el.style.background = hue;
      el.style.boxShadow = `0 0 8px 2px ${hue}`;
      const angle = -Math.PI * (0.05 + Math.random() * 0.9);
      const far = reach * (0.5 + Math.random() * 0.7);
      el.animate(
        [
          { translate: "-50% -50%", opacity: 1, scale: 1.4 },
          {
            translate: `calc(-50% + ${Math.cos(angle) * far}px) calc(-50% + ${Math.sin(angle) * far + far * 0.35}px)`,
            opacity: 0,
            scale: 0.3,
          },
        ],
        { duration: 380 + Math.random() * 260, easing: "cubic-bezier(0.1, 0.7, 0.3, 1)" },
      ).onfinish = () => el.remove();
    }
  };

  /** Break: the piece flies apart in shards that fall to the floor. */
  const shatter = (count: number, light: boolean) => {
    const at = hitPoint();
    if (!at) return;
    const floor = at.size * 0.32;
    for (let i = 0; i < count; i++) {
      const el = bit(at.box, at.x, at.y, "h-3 w-2.5");
      el.style.background = SHARD_COLOURS[i % SHARD_COLOURS.length];
      el.style.clipPath = i % 2 ? "polygon(50% 0, 100% 100%, 0 80%)" : "polygon(0 0, 100% 30%, 40% 100%)";
      const dx = (Math.random() - 0.5) * at.size * 0.55;
      const rise = -(20 + Math.random() * 50);
      const spin = (Math.random() - 0.5) * 720;
      el.animate(
        [
          { translate: "-50% -50%", rotate: "0deg", opacity: 1 },
          { translate: `calc(-50% + ${dx * 0.5}px) calc(-50% + ${rise}px)`, rotate: `${spin / 2}deg`, opacity: 1, offset: 0.35 },
          { translate: `calc(-50% + ${dx}px) calc(-50% + ${floor}px)`, rotate: `${spin}deg`, opacity: 0 },
        ],
        { duration: light ? 300 : 520, easing: "cubic-bezier(0.3, 0, 0.7, 1)" },
      ).onfinish = () => el.remove();
    }
  };

  /** Protected: a ring of blue light closes over the piece like a shield. */
  const shield = (light: boolean) => {
    const at = hitPoint();
    if (!at) return;
    const ring = bit(at.box, at.x, at.y, "rounded-full border-2 border-sky-300");
    const size = at.size * 0.22;
    ring.style.width = ring.style.height = `${size}px`;
    ring.style.boxShadow = "0 0 18px 4px rgba(56,189,248,0.55), inset 0 0 14px rgba(56,189,248,0.45)";
    ring.animate(
      [
        { translate: "-50% -50%", scale: 1.6, opacity: 0 },
        { translate: "-50% -50%", scale: 1, opacity: 1, offset: 0.4 },
        { translate: "-50% -50%", scale: 1.05, opacity: 0 },
      ],
      { duration: light ? 260 : 480, easing: "ease-out" },
    ).onfinish = () => ring.remove();
  };

  /** A wash of light over the whole forge. */
  const wash = (colour: string, strength: number, ms: number) => {
    const el = flash.current;
    if (!el) return;
    el.style.background = `radial-gradient(ellipse at 60% 70%, ${colour}, transparent 70%)`;
    el.animate([{ opacity: 0 }, { opacity: strength, offset: 0.25 }, { opacity: 0 }], { duration: ms, easing: "ease-out" });
  };

  const shakeStage = (px: number, ms: number) =>
    stage.current?.animate(
      [0, -px, px * 0.8, -px * 0.5, px * 0.25, 0].map((x) => ({ translate: `${x}px 0` })),
      { duration: ms },
    );

  useImperativeHandle(control, () => ({
    strike: (ms) =>
      new Promise<void>((resolve) => {
        setPose("ready");
        word.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Math.min(120, ms * 0.3), fill: "forwards" });
        // Wind up (leaning back with the hammer raised), then the blow.
        smith.current?.animate(
          [
            { rotate: "0deg", translate: "0 0", offset: 0 },
            { rotate: "-2.5deg", translate: "-6px -4px", offset: IMPACT - 0.04 },
            { rotate: "1deg", translate: "4px 3px", offset: IMPACT + 0.06 },
            { rotate: "0deg", translate: "0 0", offset: 1 },
          ],
          { duration: ms, easing: "ease-in-out" },
        );
        window.setTimeout(() => {
          setPose("strike");
          sparks(ms < 400 ? 6 : 14, "#ffcf5a", ms < 400 ? 50 : 90);
          stage.current?.animate(
            [0, -5, 4, -2, 0].map((y) => ({ translate: `0 ${y}px` })),
            { duration: 160 },
          );
          resolve();
        }, ms * IMPACT);
      }),
    show: (next, ms) => {
      const light = ms < 200;
      setOutcome(next);
      setPose(next.result === "success" ? "success" : "fail");
      const el = word.current;
      if (el) {
        el.getAnimations().forEach((a) => a.cancel());
        el.animate(
          [
            { opacity: 0, scale: 0.5, translate: "0 12px" },
            { opacity: 1, scale: 1.12, translate: "0 0", offset: 0.55 },
            { opacity: 1, scale: 1, translate: "0 0" },
          ],
          { duration: Math.min(300, Math.max(120, ms)), easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "forwards" },
        );
      }
      const label = chip.current;

      if (next.done) {
        // The wanted level: a burst of light over the whole forge, many sparks, the level glowing green.
        wash("rgba(255,236,170,0.9)", 0.85, 700);
        sparks(46, "#7dffb0", 180);
        sparks(24, "#ffe27a", 140);
        label?.animate(
          [
            { scale: 1, boxShadow: "0 0 0 rgba(52,211,153,0)" },
            { scale: 1.5, boxShadow: "0 0 40px rgba(52,211,153,0.95)", offset: 0.3 },
            { scale: 1, boxShadow: "0 0 18px rgba(52,211,153,0.6)" },
          ],
          { duration: 700, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
        );
      } else if (next.result === "success") {
        // Gold sparks from the piece, and the new level pops up.
        sparks(light ? 6 : 14, "#fff1a8", light ? 50 : 80);
        label?.animate(
          [
            { translate: "0 10px", scale: 0.7, opacity: 0.4 },
            { translate: "0 -6px", scale: 1.25, opacity: 1, offset: 0.55 },
            { translate: "0 0", scale: 1, opacity: 1 },
          ],
          { duration: light ? 160 : 300, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", composite: "add" },
        );
      } else if (next.result === "break") {
        // The piece shatters: shards fall, the forge flashes red and shakes hard.
        shatter(light ? 6 : 14, light);
        wash("rgba(239,68,68,0.85)", light ? 0.35 : 0.6, light ? 220 : 420);
        shakeStage(light ? 4 : 11, light ? 180 : 360);
      } else if (next.result === "downgrade") {
        // The level drops: the number falls in from above, red, and settles lower.
        label?.animate(
          [
            { translate: "0 -22px", opacity: 0 },
            { translate: "0 6px", opacity: 1, offset: 0.6 },
            { translate: "0 0", opacity: 1 },
          ],
          { duration: light ? 200 : 380, easing: "cubic-bezier(0.3, 0, 0.3, 1.4)", composite: "add" },
        );
        label?.animate([{ color: "#fca5a5" }, { color: "#fca5a5", offset: 0.7 }, {}], { duration: light ? 260 : 520 });
        wash("rgba(249,115,22,0.8)", light ? 0.25 : 0.4, light ? 200 : 340);
        shakeStage(light ? 3 : 6, light ? 160 : 260);
      } else {
        // Protected: a blue shield closes over the piece; the level stays put.
        shield(light);
        wash("rgba(56,189,248,0.8)", light ? 0.25 : 0.4, light ? 200 : 380);
      }
    },
    clear: () => {
      setOutcome(null);
      setPose("ready");
    },
  }));

  const reached = level >= target;

  return (
    <div
      ref={stage}
      className="relative isolate h-80 overflow-hidden bg-[radial-gradient(ellipse_at_62%_88%,#7a2e0e_0%,#3a160a_40%,#140a07_78%)] sm:h-96 lg:h-[30rem]"
    >
      {/* Embers of the forge */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-orange-600/25 to-transparent" />
      {/* The wash of light an outcome throws over the forge */}
      <div ref={flash} aria-hidden className="pointer-events-none absolute inset-0 z-10 opacity-0 mix-blend-screen" />

      {/* Centred by the outer box; the inner one is the one that moves (both use the CSS translate property). */}
      <div className="absolute inset-y-0 left-1/2 aspect-square h-full -translate-x-1/2 sm:left-[40%]">
        <div ref={smith} className="absolute inset-0 origin-bottom">
          {POSES.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element -- four small local pictures swapped in place
            <img
              key={p}
              src={`/assets/images/refine/${look.file}-${p}.webp`}
              alt={p === pose ? look.alt[p] : ""}
              aria-hidden={p !== pose}
              draggable={false}
              className={`absolute inset-0 h-full w-full select-none object-contain ${p === pose ? "opacity-100" : "opacity-0"}`}
            />
          ))}

          {/* The Refine level, on the front of the anvil */}
          <span
            ref={chip}
            className={`absolute w-max -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg border px-2.5 py-0.5 font-black ${chipText ? "text-base sm:text-xl lg:text-2xl" : "text-xl sm:text-2xl lg:text-3xl"} tabular-nums tracking-wide shadow-lg backdrop-blur-sm ${
              reached
                ? "border-emerald-300 bg-emerald-500/30 text-emerald-100 shadow-emerald-400/40"
                : "border-amber-300/70 bg-black/45 text-amber-100 shadow-amber-500/30"
            }`}
            style={{
              left: `${look.level.x * 100}%`,
              top: `${look.level.y * 100}%`,
            }}
          >
            {chipText && chipIcon && (
              // eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon
              <img
                src={chipIcon}
                alt=""
                className="mr-1.5 inline-block h-5 w-5 align-[-0.15em] [image-rendering:pixelated] sm:h-6 sm:w-6"
              />
            )}
            {chipText ?? `+${level}`}
          </span>
        </div>
      </div>

      {/* Success / Fail, in the free space above the anvil */}
      <div aria-live="polite" className="pointer-events-none absolute right-[3%] top-[4%] z-20 sm:top-[8%]">
        <div ref={word} className="flex flex-col items-end" style={{ opacity: outcome ? 1 : 0 }}>
          {outcome && (
            <>
              <p
                className={`text-2xl font-black uppercase tracking-wider drop-shadow-[0_3px_0_rgba(0,0,0,0.7)] sm:text-5xl ${
                  outcome.done ? "text-emerald-300" : WORD[outcome.result].tone
                }`}
              >
                {outcome.done ? "Success!!" : (words[outcome.result] ?? WORD[outcome.result].text)}
              </p>
              <p className="mt-1 rounded-full bg-black/40 px-3 py-0.5 text-xs font-semibold text-white/90 sm:text-base">{outcome.note}</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
