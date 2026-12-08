"use client";

/* Pieces the Refine simulator's two tools share (refining, and BP options): numbers, the plan's fields, the forge's
   speed and sounds, and the prices kept on this device. */

import { FastForward, Hammer, RotateCcw, Square, Volume2, VolumeX } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type Speed = "normal" | "fast";

export const SPEEDS: { id: Speed; name: string }[] = [
  { id: "normal", name: "ปกติ" },
  { id: "fast", name: "เร็ว" },
];

/** How long a swing lasts and how long the word stays before the next one, in ms. */
export const TIMING: Record<Speed, { swing: number; hold: number; rest: number }> = {
  normal: { swing: 640, hold: 170, rest: 420 },
  fast: { swing: 200, hold: 45, rest: 60 },
};

export const LOG_SIZE = 200;
/** Attempts worked out between two paints when Skip runs to the target. */
export const CHUNK = 50_000;

export const MILLION = 1_000_000;

const tenth = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 1 });
export const whole = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 });
const hundredth = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 });
export const count = (n: number) => (Number.isFinite(n) ? whole.format(Math.round(n)) : "มากเกินไป");
export const average = (n: number) => (Number.isFinite(n) ? tenth.format(n) : "มากเกินไป");
export const percent = (p: number) => `${tenth.format(p * 100)}%`;
export const millions = (zeny: number) => (Number.isFinite(zeny) ? hundredth.format(zeny / MILLION) : "มากเกินไป");
export const baht = (n: number) => (Number.isFinite(n) ? tenth.format(n) : "มากเกินไป");

export const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
export const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

// Prices ----------------------------------------------------------------------------------------------------------------

const PRICES_KEY = "roc-refine-prices";
const UNITS_KEY = "roc-refine-units";
const RATE_KEY = "roc-refine-rate";

/** The money a price is written in (GLOSSARY: Price unit); a Refine fee is always Zeny. */
export type PriceUnit = "zeny" | "baht";

/** What this device remembers of the prices; null when a saved value is broken. */
const readSaved = () => {
  try {
    return {
      prices: JSON.parse(localStorage.getItem(PRICES_KEY) ?? "{}") as Record<string, number>,
      units: JSON.parse(localStorage.getItem(UNITS_KEY) ?? "{}") as Record<string, PriceUnit>,
      rate: Math.max(0, Number(localStorage.getItem(RATE_KEY)) || 0),
    };
  } catch {
    return null;
  }
};

/** Item prices (by name), their Price units and the Baht rate, remembered on this device and shared by both tools. */
export function usePricing() {
  const [prices, setPrices] = useState<Record<string, number>>({});
  /** Price unit of each item, by its name; an item not listed is priced in Zeny. */
  const [units, setUnits] = useState<Record<string, PriceUnit>>({});
  /** Baht rate: baht for 1 M Zeny; 0 = not written yet. */
  const [rate, setRate] = useState(0);

  useEffect(() => {
    const saved = readSaved();
    if (!saved) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is read only after hydration
    setPrices(saved.prices);
    setUnits(saved.units);
    setRate(saved.rate);
  }, []);

  const unitOf = (name: string): PriceUnit => units[name] ?? "zeny";
  /** One item's price in Zeny; NaN when it is in baht and there is no Baht rate to turn it. */
  const zenyOf = (name: string) => {
    const price = prices[name] ?? 0;
    if (unitOf(name) === "zeny" || price === 0) return price;
    return rate > 0 ? (price / rate) * MILLION : NaN;
  };
  const savePrice = (name: string, value: number) => {
    const next = { ...prices, [name]: value };
    setPrices(next);
    localStorage.setItem(PRICES_KEY, JSON.stringify(next));
  };
  /** Changes an item's Price unit; with a Baht rate its price is turned into the new unit. */
  const saveUnit = (name: string, unit: PriceUnit) => {
    if (unit === unitOf(name)) return;
    const price = prices[name] ?? 0;
    if (rate > 0 && price > 0) {
      savePrice(name, unit === "baht" ? Math.round((price / MILLION) * rate * 10) / 10 : Math.round((price / rate) * MILLION));
    } else if (unit === "zeny" && price !== Math.round(price)) {
      savePrice(name, Math.round(price)); // Zeny has no decimals
    }
    const next = { ...units, [name]: unit };
    setUnits(next);
    localStorage.setItem(UNITS_KEY, JSON.stringify(next));
  };
  const saveRate = (value: number) => {
    setRate(value);
    localStorage.setItem(RATE_KEY, String(value));
  };
  /** Takes the player to the Baht rate field (each tool has its own, by `id`). */
  const focusRate = (id = "baht-rate") => {
    const input = document.getElementById(id);
    input?.scrollIntoView({ block: "center", behavior: "smooth" });
    input?.focus({ preventScroll: true });
  };
  return { prices, rate, unitOf, zenyOf, savePrice, saveUnit, saveRate, focusRate };
}

export type Pricing = ReturnType<typeof usePricing>;

// Sounds ----------------------------------------------------------------------------------------------------------------

const SOUND_KEY = "roc-refine-sound";
const SOUND = {
  strike: "/assets/audio/refine/strike.wav",
  success: "/assets/audio/refine/success.wav",
  fail: "/assets/audio/refine/fail.wav",
};

/** The forge's sounds and their switch (remembered on this device). */
export function useForgeSound() {
  const [soundOn, setSoundOn] = useState(true);
  const audio = useRef<Record<string, HTMLAudioElement>>({});
  const lastStrike = useRef(0);

  useEffect(() => {
    setSoundOn(localStorage.getItem(SOUND_KEY) !== "off");
  }, []);

  const play = (name: keyof typeof SOUND) => {
    if (!soundOn) return;
    if (name === "strike") {
      // Fast blows would pile up: one strike sound at a time.
      const now = performance.now();
      if (now - lastStrike.current <= 140) return;
      lastStrike.current = now;
    }
    audio.current[name] ??= new Audio(SOUND[name]);
    const sound = audio.current[name].cloneNode() as HTMLAudioElement;
    sound.volume = name === "strike" ? 0.55 : 0.7;
    sound.play().catch(() => {});
  };
  const switchSound = () => {
    setSoundOn(!soundOn);
    localStorage.setItem(SOUND_KEY, soundOn ? "off" : "on");
  };
  return { soundOn, play, switchSound };
}

export type ForgeSound = ReturnType<typeof useForgeSound>;

// Pieces of the page ----------------------------------------------------------------------------------------------------

/** The game's collection picture of an item, on the white card it is drawn for. */
export function ItemFrame({ src, alt, small = false }: { src: string; alt: string; small?: boolean }) {
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-lg bg-white ring-1 ring-base-300 ${small ? "h-14 w-11" : "h-16 w-12"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a small local picture from the game */}
      <img src={src} alt={alt} className="h-full w-full object-contain" />
    </span>
  );
}

export function HudStat({ label, value, tone = "text-stone-50" }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <dt className="text-[0.7rem] text-stone-400 sm:text-xs">{label}</dt>
      <dd className={`font-bold ${tone}`}>{value}</dd>
    </div>
  );
}

export function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2.5 flex items-center gap-2 font-semibold">
        <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-content">
          {n}
        </span>
        {title}
      </h3>
      {children}
    </div>
  );
}

/** Keeps digits and at most `decimals` places, and puts thousands commas in the whole part ("1250000.5" -> "1,250,000.5"). */
function cleanMoney(raw: string, decimals: number) {
  const digits = raw.replace(/[^\d.]/g, "");
  const dot = digits.indexOf(".");
  const whole = (dot < 0 ? digits : digits.slice(0, dot)).replace(/^0+(?=\d)/, "");
  const fraction =
    dot < 0 || decimals === 0
      ? null
      : digits
          .slice(dot + 1)
          .replace(/\./g, "")
          .slice(0, decimals);
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction === null ? grouped : `${grouped || "0"}.${fraction}`;
}

const moneyText = (value: number, decimals: number) =>
  value ? cleanMoney(String(Math.round(value * 10 ** decimals) / 10 ** decimals), decimals) : "";
const moneyValue = (text: string) => Number(text.replace(/,/g, "")) || 0;

/** A number field that shows thousands commas while typing and keeps the caret where it was. */
export function MoneyInput({
  id,
  value,
  decimals = 0,
  onChange,
}: {
  id?: string;
  value: number;
  decimals?: number;
  onChange: (value: number) => void;
}) {
  const [text, setText] = useState(() => moneyText(value, decimals));
  const input = useRef<HTMLInputElement>(null);
  /** How many digits sat before the caret at the last keystroke, to put it back after the commas move. */
  const caret = useRef<number | null>(null);

  // A value changed from outside (a Price unit switch, a saved value) replaces what is shown.
  if (moneyValue(text) !== value) setText(moneyText(value, decimals));

  useLayoutEffect(() => {
    const el = input.current;
    if (caret.current === null || !el || document.activeElement !== el) return;
    let seen = 0;
    let at = 0;
    while (at < text.length && seen < caret.current) {
      if (text[at] !== ",") seen++;
      at++;
    }
    el.setSelectionRange(at, at);
    caret.current = null;
  }, [text]);

  return (
    <input
      ref={input}
      id={id}
      type="text"
      inputMode={decimals ? "decimal" : "numeric"}
      autoComplete="off"
      className="input input-bordered input-sm w-36 text-right tabular-nums"
      value={text}
      placeholder="0"
      onChange={(e) => {
        const raw = e.target.value;
        const before = raw.slice(0, e.target.selectionStart ?? raw.length).replace(/[^\d.]/g, "").length;
        const next = cleanMoney(raw, decimals);
        caret.current = before;
        setText(next);
        onChange(moneyValue(next));
      }}
    />
  );
}

export function PriceField({
  icon,
  label,
  value,
  onChange,
  unit,
  onUnit,
}: {
  icon?: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  unit: PriceUnit;
  /** Leave out for a price that is always Zeny (the Refine fee). */
  onUnit?: (unit: PriceUnit) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon */}
      {icon ? <img src={icon} alt="" className="h-6 w-6 shrink-0 [image-rendering:pixelated]" /> : <span className="w-6 shrink-0" />}
      <label className="flex min-w-0 flex-1 items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-sm">{label}</span>
        <MoneyInput value={value} decimals={unit === "baht" ? 1 : 0} onChange={onChange} />
      </label>
      {onUnit ? (
        <div className="join w-16 shrink-0" role="group" aria-label={`หน่วยราคา ${label}`}>
          {(["zeny", "baht"] as const).map((u) => (
            <button
              key={u}
              type="button"
              aria-pressed={unit === u}
              onClick={() => onUnit(u)}
              className={`btn join-item btn-xs h-8 w-8 px-0 text-sm ${unit === u ? "btn-primary" : "btn-ghost bg-base-200"}`}
              title={u === "zeny" ? "Zeny" : "บาท"}
            >
              {u === "zeny" ? "z" : "฿"}
            </button>
          ))}
        </div>
      ) : (
        <span className="w-16 shrink-0 pl-2 text-sm text-base-content/60" title="ค่าตีเป็น Zeny เสมอ">
          z
        </span>
      )}
    </div>
  );
}

/** The chance of each step on the way, as bars: the shape of the climb at a glance. */
export function OddsLadder({
  rows,
  showMaterial,
  title = "โอกาสตีขึ้นแต่ละขั้น",
}: {
  title?: string;
  rows: {
    to: number;
    /** Shown instead of +to. */
    label?: string;
    rate: number;
    material: string;
    /** What else the attempt spends, written on its bar ("BSB ×4", "Furnace ×2"). */
    extras?: string[];
  }[];
  showMaterial: boolean;
}) {
  const list = (
    <ol className="space-y-1">
      {rows.map((r) => (
        <li
          key={r.label ?? r.to}
          className={`grid ${r.label ? "grid-cols-[4.5rem_minmax(0,1fr)_3.5rem]" : "grid-cols-[2.5rem_minmax(0,1fr)_3.5rem]"} items-center gap-2 text-sm tabular-nums`}
          title={r.material}
        >
          <span className="font-semibold">{r.label ?? `+${r.to}`}</span>
          <span className="relative h-5 overflow-hidden rounded-md bg-base-200">
            <span
              className={`absolute inset-y-0 left-0 rounded-md ${r.rate >= 0.5 ? "bg-success/70" : r.rate >= 0.2 ? "bg-warning/70" : "bg-error/70"}`}
              style={{ width: `${Math.max(r.rate * 100, 1.5)}%` }}
            />
            {(showMaterial || (r.extras?.length ?? 0) > 0) && (
              <span className="absolute inset-y-0 left-2 flex items-center truncate text-[0.7rem] text-base-content/80">
                {[showMaterial ? r.material : "", ...(r.extras ?? [])].filter(Boolean).join(" · ")}
              </span>
            )}
          </span>
          <span className="text-right font-semibold">{percent(r.rate)}</span>
        </li>
      ))}
    </ol>
  );
  // A long climb folds away, so the plan stays short; its first and last chance tell its shape.
  if (rows.length > 6)
    return (
      <details className="group mt-4 rounded-xl bg-base-200/60">
        <summary className="flex cursor-pointer select-none items-center justify-between gap-2 px-3 py-2 text-xs text-base-content/70">
          <span>
            {title} <span className="text-base-content/50">· {rows.length} ขั้น</span>
          </span>
          <span className="tabular-nums">
            <b className="text-base-content">{percent(rows[0].rate)}</b> →{" "}
            <b className="text-base-content">{percent(rows[rows.length - 1].rate)}</b>
          </span>
        </summary>
        <div className="px-3 pb-3">{list}</div>
      </details>
    );
  return (
    <div className="mt-4">
      <p className="mb-1.5 text-xs text-base-content/60">{title}</p>
      {list}
    </div>
  );
}

/**
 * An item the player switches on from a chosen level (the Blacksmith Blessing): its picture, the
 * switch, what it does, the level it starts from and what each level spends.
 */
export function ItemSwitch({
  picture,
  name,
  on,
  onOn,
  from,
  onFrom,
  fromLevels,
  note,
  tone = "info",
  spends,
  warning,
}: {
  picture: string;
  name: string;
  on: boolean;
  onOn: (on: boolean) => void;
  from: number;
  onFrom: (level: number) => void;
  fromLevels: number[];
  note: string;
  /** The toggle's colour: info for keeping a Fail, success for raising the chance. */
  tone?: "info" | "success";
  /** What an attempt from each level spends (or gets), lit from `from` while on. */
  spends: { level: number; text: string }[];
  /** Shown while on, when the plan's levels never use it. */
  warning?: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-base-300 p-3">
      <ItemFrame src={picture} alt={name} />
      <div className="min-w-0 flex-1">
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className={`toggle toggle-sm ${tone === "success" ? "toggle-success" : "toggle-info"}`}
            checked={on}
            onChange={(e) => onOn(e.target.checked)}
          />
          <span className="text-sm font-semibold">ใช้ {name}</span>
        </label>
        <p className="mt-1 text-xs text-base-content/70">{note}</p>
        {on && (
          <label className="mt-2 flex items-center gap-2 text-sm">
            เริ่มใช้ตั้งแต่
            <select className="select select-bordered select-sm w-20 px-2" value={from} onChange={(e) => onFrom(Number(e.target.value))}>
              {fromLevels.map((l) => (
                <option key={l} value={l}>
                  +{l}
                </option>
              ))}
            </select>
          </label>
        )}
        <p className="mt-2 flex flex-wrap gap-1 text-[0.7rem] tabular-nums text-base-content/70">
          {spends.map((x) => (
            <span
              key={x.level}
              className={`rounded px-1.5 py-0.5 ${on && x.level >= from ? (tone === "success" ? "bg-success/15 text-base-content" : "bg-info/15 text-base-content") : "bg-base-200"}`}
            >
              +{x.level} {x.text}
            </span>
          ))}
        </p>
        {on && warning && <p className="mt-2 text-xs text-warning">{warning}</p>}
      </div>
    </div>
  );
}

/** The mark before an estimated number. Mali draws "~" like a minus, so a plain font draws "≈". */
export function Approx() {
  return (
    <span className="mr-0.5 font-sans" aria-label="ประมาณ">
      ≈
    </span>
  );
}

/** The forge's buttons: go (or Stop while running), Skip and Auto on the left; speed, sound and reset on the right. */
export function ForgeControls({
  busy,
  reached,
  goLabel,
  onGo,
  onSkip,
  onStop,
  onReset,
  auto,
  onAuto,
  speed,
  onSpeed,
  soundOn,
  onSound,
}: {
  busy: boolean;
  reached: boolean;
  goLabel: string;
  onGo: () => void;
  onSkip: () => void;
  onStop: () => void;
  onReset: () => void;
  auto: boolean;
  onAuto: (on: boolean) => void;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
  soundOn: boolean;
  onSound: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-white/10 bg-black/35 px-3 py-3 sm:px-5">
      <div className="flex flex-wrap items-center gap-2">
        {busy ? (
          <button type="button" className="btn btn-error btn-lg min-w-40 rounded-xl" onClick={onStop}>
            <Square className="h-5 w-5" /> หยุด
          </button>
        ) : (
          <button
            type="button"
            disabled={reached}
            onClick={onGo}
            className="btn btn-lg min-w-40 rounded-xl border-0 bg-amber-400 text-stone-950 shadow-[0_0_24px_rgba(251,191,36,0.35)] hover:bg-amber-300 focus-visible:outline-amber-200 disabled:bg-white/10 disabled:text-stone-400 disabled:shadow-none"
          >
            <Hammer className="h-5 w-5" /> {goLabel}
          </button>
        )}
        <button
          type="button"
          disabled={reached}
          onClick={onSkip}
          title="ทำจนถึงเป้าทันที ไม่เล่นอนิเมชัน"
          className="btn btn-lg rounded-xl border border-amber-300/60 bg-transparent text-amber-200 hover:border-amber-200 hover:bg-amber-300/10 disabled:border-white/10 disabled:bg-transparent disabled:text-stone-500"
        >
          <FastForward className="h-5 w-5" /> Skip
        </button>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold">
          <input
            type="checkbox"
            className="toggle toggle-warning toggle-sm"
            checked={auto}
            disabled={busy}
            onChange={(e) => onAuto(e.target.checked)}
          />
          Auto
        </label>
      </div>

      <div className="ml-auto flex flex-wrap items-center gap-2 sm:border-l sm:border-white/10 sm:pl-4">
        <span className="text-xs text-stone-400">ความเร็ว</span>
        <div role="group" aria-label="ความเร็ว" className="flex rounded-xl bg-white/5 p-1">
          {SPEEDS.map((s) => (
            <button
              key={s.id}
              type="button"
              disabled={busy}
              aria-pressed={speed === s.id}
              onClick={() => onSpeed(s.id)}
              className={`rounded-lg px-3 py-1.5 text-sm transition-colors disabled:opacity-50 ${
                speed === s.id ? "bg-amber-400 font-semibold text-stone-950" : "text-stone-300 hover:bg-white/10"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onSound}
          aria-label={soundOn ? "ปิดเสียง" : "เปิดเสียง"}
          className="btn btn-ghost btn-sm btn-square text-stone-200 hover:bg-white/10"
        >
          {soundOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
        </button>
        <button type="button" onClick={onReset} className="btn btn-ghost btn-sm text-stone-200 hover:bg-white/10">
          <RotateCcw className="h-4 w-4" /> เริ่มใหม่
        </button>
      </div>
    </div>
  );
}

/** The name of one part of a BP run on the forge's foot ("ตีบวก", "Options"). */
export function StageTag({ children }: { children: React.ReactNode }) {
  return <span className="hidden w-14 shrink-0 text-xs font-semibold text-amber-300/80 sm:block">{children}</span>;
}
