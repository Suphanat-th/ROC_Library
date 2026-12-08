"use client";

import { Calculator, Check, Coins, FastForward, PartyPopper, Hammer, Plus, RotateCcw, Square, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import LevelChart, { type LevelRow } from "./components/LevelChart";
import SmithStage, { type StageControl } from "./components/SmithStage";
import {
  BLESSING_ID,
  BLESSING_MAX,
  BLESSING_MIN,
  BLESSING_NAME,
  DEFAULT_FEES,
  EQUIPMENT,
  FAIL_OF,
  MATERIAL_KINDS,
  MAX_LEVEL,
  blessingCost,
  EVENT_NAME,
  eventAt,
  itemPicture,
  materialId,
  materialName,
  successRate,
  type Equipment,
  type MaterialKind,
} from "@/data/refineRates";
import {
  attempt,
  averageCost,
  blessingStock,
  blessingsAt,
  emptyTally,
  kindAt,
  kindsUsed,
  stockToPrepare,
  type AttemptResult,
  type FailKind,
  type PlanRow,
  type RefineSetup,
  type Tally,
} from "@/utils/refineSim";

type Speed = "normal" | "fast";

const SPEEDS: { id: Speed; name: string }[] = [
  { id: "normal", name: "ปกติ" },
  { id: "fast", name: "เร็ว" },
];

/** How long a swing lasts and how long the word stays before the next one, in ms. */
const TIMING: Record<Speed, { swing: number; hold: number; rest: number }> = {
  normal: { swing: 640, hold: 170, rest: 420 },
  fast: { swing: 200, hold: 45, rest: 60 },
};

const PRICES_KEY = "roc-refine-prices";
const FEES_KEY = "roc-refine-fees";
const UNITS_KEY = "roc-refine-units";
const RATE_KEY = "roc-refine-rate";

/** The money a price is written in (GLOSSARY: Price unit); a Refine fee is always Zeny. */
type PriceUnit = "zeny" | "baht";
const SOUND_KEY = "roc-refine-sound";
const LOG_SIZE = 200;
/** Attempts worked out between two paints when Skip runs to the target. */
const CHUNK = 50_000;

const SOUND = {
  strike: "/assets/audio/refine/strike.wav",
  success: "/assets/audio/refine/success.wav",
  fail: "/assets/audio/refine/fail.wav",
};

const FAIL_NOTE: Record<"break" | "downgrade", string> = {
  break: "พลาด → แตก",
  downgrade: "พลาด → ลด 1",
};

type Outcomes = Record<"success" | FailKind, number>;

interface Run {
  level: number;
  attempts: number;
  successes: number;
  breaks: number;
  downgrades: number;
  protected: number;
  blessings: number;
  byKind: Tally;
  /** Attempts made from each level, by outcome. */
  perLevel: Outcomes[];
}

/** What is paid for: a run so far, or the average. */
type Cost = Pick<Run, "attempts" | "blessings" | "byKind">;

const MILLION = 1_000_000;

interface LogEntry extends AttemptResult {
  n: number;
}

const noOutcomes = (): Outcomes => ({ success: 0, break: 0, downgrade: 0, protected: 0 });

const freshRun = (level: number): Run => ({
  level,
  attempts: 0,
  successes: 0,
  breaks: 0,
  downgrades: 0,
  protected: 0,
  blessings: 0,
  byKind: emptyTally(),
  perLevel: Array.from({ length: MAX_LEVEL }, noOutcomes),
});

const addTo = (run: Run, r: AttemptResult): Run => {
  const outcome = r.fail ?? "success";
  const perLevel = run.perLevel.slice();
  perLevel[r.from] = { ...perLevel[r.from], [outcome]: perLevel[r.from][outcome] + 1 };
  return {
    level: r.to,
    attempts: run.attempts + 1,
    successes: run.successes + (r.success ? 1 : 0),
    breaks: run.breaks + (r.fail === "break" ? 1 : 0),
    downgrades: run.downgrades + (r.fail === "downgrade" ? 1 : 0),
    protected: run.protected + (r.fail === "protected" ? 1 : 0),
    blessings: run.blessings + r.blessings,
    byKind: { ...run.byKind, [r.kind]: run.byKind[r.kind] + 1 },
    perLevel,
  };
};

const whole = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 });
const tenth = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 1 });
const count = (n: number) => (Number.isFinite(n) ? whole.format(Math.round(n)) : "มากเกินไป");
const average = (n: number) => (Number.isFinite(n) ? tenth.format(n) : "มากเกินไป");
const percent = (p: number) => `${tenth.format(p * 100)}%`;
const hundredth = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 });
const millions = (zeny: number) => (Number.isFinite(zeny) ? hundredth.format(zeny / MILLION) : "มากเกินไป");
const baht = (n: number) => (Number.isFinite(n) ? tenth.format(n) : "มากเกินไป");

const eventDay = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Bangkok",
});
const eventDate = (d: Date) => `${eventDay.format(d)} น.`;

const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const levels = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export default function RefineSim() {
  const [equipment, setEquipment] = useState<Equipment>("w4");
  const [start, setStart] = useState(4);
  const [target, setTarget] = useState(9);
  const [firstKind, setFirstKind] = useState<MaterialKind>("ore");
  const [switches, setSwitches] = useState<PlanRow[]>([]);
  const [currentEvent] = useState(() => eventAt(new Date()));
  const eventNow = currentEvent !== undefined;
  const [eventOn, setEventOn] = useState(eventNow);
  const [blessingOn, setBlessingOn] = useState(false);
  const [blessingFrom, setBlessingFrom] = useState(BLESSING_MIN);

  const [auto, setAuto] = useState(true);
  const [speed, setSpeed] = useState<Speed>("normal");
  const [soundOn, setSoundOn] = useState(true);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [fees, setFees] = useState<Record<Equipment, number>>(DEFAULT_FEES);
  /** Price unit of each item, by its name; an item not listed is priced in Zeny. */
  const [units, setUnits] = useState<Record<string, PriceUnit>>({});
  /** Baht rate: baht for 1 M Zeny; 0 = not written yet. */
  const [rate, setRate] = useState(0);

  const [run, setRun] = useState<Run>(() => freshRun(4));
  const [log, setLog] = useState<LogEntry[]>([]);
  const [busy, setBusy] = useState(false);

  const stage = useRef<StageControl | null>(null);
  const stop = useRef(false);
  /** Set by Skip: finish the run at once, without animation. */
  const skipNow = useRef(false);
  /** The run as it stands, for the loop in `go` (state is read once per render). */
  const live = useRef(run);
  /** Raised by every reset, so a loop still finishing cannot write into the new run. */
  const generation = useRef(0);
  const audio = useRef<Record<string, HTMLAudioElement>>({});
  const lastStrikeSound = useRef(0);

  // Prices, fees and the sound switch are remembered on this device.
  useEffect(() => {
    try {
      setPrices(JSON.parse(localStorage.getItem(PRICES_KEY) ?? "{}"));
      setFees({
        ...DEFAULT_FEES,
        ...JSON.parse(localStorage.getItem(FEES_KEY) ?? "{}"),
      });
      setUnits(JSON.parse(localStorage.getItem(UNITS_KEY) ?? "{}"));
      setRate(Math.max(0, Number(localStorage.getItem(RATE_KEY)) || 0));
    } catch {
      /* a broken saved value: keep the defaults */
    }
    setSoundOn(localStorage.getItem(SOUND_KEY) !== "off");
  }, []);

  // Leaving the page ends a running Auto.
  useEffect(
    () => () => {
      stop.current = true;
    },
    [],
  );

  const plan: PlanRow[] = [
    { from: start, kind: firstKind },
    ...switches.filter((s) => s.from > start && s.from < target).sort((a, b) => a.from - b.from),
  ];
  const setup: RefineSetup = { equipment, plan, start, target, event: eventOn, blessingFrom: blessingOn ? blessingFrom : null };
  const fee = fees[equipment];
  const unitOf = (name: string): PriceUnit => units[name] ?? "zeny";
  /** One item's price in Zeny; NaN when it is in baht and there is no Baht rate to turn it. */
  const zenyOf = (name: string) => {
    const price = prices[name] ?? 0;
    if (unitOf(name) === "zeny" || price === 0) return price;
    return rate > 0 ? (price / rate) * MILLION : NaN;
  };
  const used = kindsUsed(setup);
  const blessingUsed = levels(start, target - 1).some((l) => blessingsAt(setup, l) > 0);
  /** What the totals spend on: each used item with its Zeny price, then the fee per attempt. */
  const priced: { name: string; icon: string | null; unit: string; each: number; of: (c: Cost) => number }[] = [
    ...used.map((k) => ({
      name: materialName(k, equipment),
      icon: itemPicture(materialId(k, equipment)),
      unit: "ชิ้น",
      each: zenyOf(materialName(k, equipment)),
      of: (c: Cost) => c.byKind[k],
    })),
    ...(blessingUsed || run.blessings > 0
      ? [{ name: BLESSING_NAME, icon: itemPicture(BLESSING_ID), unit: "ชิ้น", each: zenyOf(BLESSING_NAME), of: (c: Cost) => c.blessings }]
      : []),
    { name: "ค่าตี", icon: null, unit: "ครั้ง", each: fee, of: (c: Cost) => c.attempts },
  ];
  /** Items priced in baht that cannot be turned into Zeny yet (no Baht rate): left out of the totals. */
  const unpriced = priced.filter((p) => Number.isNaN(p.each)).map((p) => p.name);
  const zenyFor = (c: Cost) => priced.reduce((sum, p) => (Number.isNaN(p.each) ? sum : sum + p.of(c) * p.each), 0);

  const avg = averageCost(setup);
  const avgZeny = zenyFor(avg);
  const stock = [
    ...used.map((kind) => ({
      key: kind,
      name: materialName(kind, equipment),
      picture: itemPicture(materialId(kind, equipment), true),
      q50: stockToPrepare(setup, kind, 0.5),
      q90: stockToPrepare(setup, kind, 0.9),
    })),
    ...(blessingUsed
      ? [
          {
            key: "bsb",
            name: BLESSING_NAME,
            picture: itemPicture(BLESSING_ID, true),
            q50: blessingStock(setup, 0.5),
            q90: blessingStock(setup, 0.9),
          },
        ]
      : []),
  ];
  const runZeny = zenyFor(run);
  const reached = run.level >= target;

  const play = (name: keyof typeof SOUND) => {
    if (!soundOn) return;
    audio.current[name] ??= new Audio(SOUND[name]);
    const sound = audio.current[name].cloneNode() as HTMLAudioElement;
    sound.volume = name === "strike" ? 0.55 : 0.7;
    sound.play().catch(() => {});
  };

  const noteOf = (r: AttemptResult) => {
    const name = materialName(r.kind, equipment);
    if (r.success) return `+${r.from} → +${r.to} · ${name}`;
    if (r.fail === "break") return `Break ที่ +${r.from} · ${name}`;
    if (r.fail === "protected") return `BSB กันไว้ที่ +${r.from} · ใช้ BSB ${r.blessings}`;
    return `Downgrade +${r.from} → +${r.to} · ${name}`;
  };

  const reset = (level = start) => {
    stop.current = true;
    generation.current++;
    live.current = freshRun(level);
    setRun(live.current);
    setLog([]);
    stage.current?.clear();
  };

  const resultOf = (r: AttemptResult) => r.fail ?? "success";

  /**
   * One press of the hammer button: one Refine attempt, or with Auto every attempt until the target (or Stop). With
   * `skip` (the Skip button), every attempt to the target at once, without animation; pressed during a run, Skip
   * finishes that run the same way.
   */
  const go = async (skip = false) => {
    if (busy) {
      if (skip) skipNow.current = true;
      return;
    }
    if (live.current.level >= target) return;
    stop.current = false;
    skipNow.current = skip;
    setBusy(true);
    const gen = generation.current;
    const mine = () => gen === generation.current;
    const halted = () => stop.current || !mine();
    const keep = (next: Run) => {
      if (!mine()) return;
      live.current = next;
      setRun(next);
    };
    let current = live.current;
    let n = current.attempts;

    if (!skip) {
      const { swing, hold, rest } = TIMING[speed];
      for (;;) {
        await (stage.current?.strike(swing) ?? Promise.resolve());
        if (halted() || skipNow.current) break;
        const now = performance.now();
        if (now - lastStrikeSound.current > 140) {
          lastStrikeSound.current = now;
          play("strike");
        }
        // The blow is held a moment before the outcome shows, so the strike pose is seen.
        await sleep(hold);
        if (halted() || skipNow.current) break;
        const r = attempt(setup, current.level);
        current = addTo(current, r);
        keep(current);
        setLog((old) => [{ ...r, n: ++n }, ...old].slice(0, LOG_SIZE));
        const done = current.level >= target;
        stage.current?.show({ result: resultOf(r), done, note: noteOf(r) }, speed === "fast" ? 140 : 280);
        if (speed === "normal" || done) play(r.success ? "success" : "fail");
        if (done || !auto) break;
        await sleep(swing * (1 - 0.72) + rest);
        if (halted()) break;
      }
    }

    if (skipNow.current && !halted() && current.level < target) {
      const batch: LogEntry[] = [];
      let last: AttemptResult | null = null;
      do {
        for (let i = 0; i < CHUNK && current.level < target; i++) {
          last = attempt(setup, current.level);
          current = addTo(current, last);
          batch.push({ ...last, n: ++n });
          if (batch.length > LOG_SIZE) batch.shift();
        }
        keep(current);
        await nextFrame();
      } while (!halted() && current.level < target);
      if (mine()) setLog((old) => [...batch.reverse(), ...old].slice(0, LOG_SIZE));
      if (last && mine()) {
        const done = current.level >= target;
        stage.current?.show({ result: resultOf(last), done, note: noteOf(last) }, 280);
        if (done) play("success");
      }
    }
    skipNow.current = false;
    setBusy(false);
  };

  // Setup ----------------------------------------------------------------------------------------------------------

  const chooseEquipment = (next: Equipment) => {
    setEquipment(next);
    reset();
  };
  const chooseStart = (next: number) => {
    setStart(next);
    if (target <= next) setTarget(next + 1);
    reset(next);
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
  const saveFee = (value: number) => {
    const next = { ...fees, [equipment]: value };
    setFees(next);
    localStorage.setItem(FEES_KEY, JSON.stringify(next));
  };
  const focusRate = () => {
    const input = document.getElementById("baht-rate");
    input?.scrollIntoView({ block: "center", behavior: "smooth" });
    input?.focus({ preventScroll: true });
  };
  const switchSound = () => {
    setSoundOn(!soundOn);
    localStorage.setItem(SOUND_KEY, soundOn ? "off" : "on");
  };
  const addSwitch = () => {
    const last = Math.max(start, ...switches.map((s) => s.from));
    const from = Math.min(last + 1, target - 1);
    setSwitches([...switches, { from, kind: firstKind === "hd" ? "ore" : "hd" }]);
  };
  const changeSwitch = (i: number, row: PlanRow) => setSwitches(switches.map((s, j) => (j === i ? row : s)));
  const removeSwitch = (i: number) => setSwitches(switches.filter((_, j) => j !== i));

  /** The level a material used from `from` carries the equipment to: the next switch, or the target. */
  const rangeEnd = (from: number) => plan.find((row) => row.from > from)?.from ?? target;

  // The step the smith is on now: its chance, and the Blessings it would spend.
  const nowRate = reached ? null : successRate(equipment, kindAt(plan, run.level), run.level, eventOn);
  const nowBlessings = reached ? 0 : blessingsAt(setup, run.level);

  const equipmentName = EQUIPMENT.find((e) => e.id === equipment)?.name ?? "";
  // A Fail can only Break or Downgrade where no Blessing covers the level.
  const unblessed = levels(start, target - 1).filter((l) => blessingsAt(setup, l) === 0);
  const breaksUsed = unblessed.some((l) => FAIL_OF[kindAt(plan, l)] === "break") || run.breaks > 0;
  const downgradesUsed = unblessed.some((l) => FAIL_OF[kindAt(plan, l)] === "downgrade") || run.downgrades > 0;
  const protectedUsed = blessingUsed || run.protected > 0;

  // The levels the chart shows: the run's, and any lower one a Downgrade reached.
  const lowest = Math.min(start, ...run.perLevel.map((o, l) => (o.success + o.break + o.downgrade + o.protected > 0 ? l : MAX_LEVEL)));
  const chartRows: LevelRow[] = levels(lowest, target - 1).map((l) => ({
    from: l,
    average: avg.visits[l] ?? 0,
    ...run.perLevel[l],
  }));
  const chartShown = [
    "success" as const,
    ...(downgradesUsed ? ["downgrade" as const] : []),
    ...(protectedUsed ? ["protected" as const] : []),
    ...(breaksUsed ? ["break" as const] : []),
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 pb-12 pt-4 text-base-content sm:px-6 lg:pt-8">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h1 className="text-2xl font-bold sm:text-3xl">Refine Simulator</h1>
        <p className="text-sm text-base-content/70">ลองตีบวกอุปกรณ์ แล้วดูว่าต้องเตรียมแร่และ Zeny เท่าไหร่</p>
      </header>

      {/* The forge: the smith, the run as it stands, the level ladder and the controls, all on one dark stage */}
      <section aria-label="ตีบวก" className="overflow-hidden rounded-box bg-[#140a07] text-stone-100 shadow-lg ring-1 ring-black/20">
        {/* On a phone the run's numbers sit in a strip above the smith; on a wider stage they float in its corner. */}
        <div className="relative flex flex-col">
          <SmithStage control={stage} level={run.level} target={target} />

          <div className="order-first flex items-center justify-between gap-3 bg-black/40 px-3 py-2 sm:absolute sm:left-5 sm:top-5 sm:order-none sm:block sm:max-w-[60%] sm:rounded-xl sm:bg-black/45 sm:px-4 sm:py-3 sm:backdrop-blur-sm">
            <div>
              <p className="text-xs text-stone-300 sm:text-sm">{equipmentName}</p>
              <p className="text-xl font-bold tabular-nums leading-tight sm:text-3xl">
                +{start} <span className="text-amber-300/80">→</span> +{target}
              </p>
              <p className="mt-1 hidden items-center gap-1 text-xs text-stone-300 sm:flex">
                {used.map((k) => (
                  // eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon
                  <img
                    key={k}
                    src={itemPicture(materialId(k, equipment))}
                    alt={materialName(k, equipment)}
                    title={materialName(k, equipment)}
                    className="h-5 w-5 [image-rendering:pixelated]"
                  />
                ))}
                {blessingUsed && (
                  // eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon
                  <img
                    src={itemPicture(BLESSING_ID)}
                    alt={BLESSING_NAME}
                    title={`${BLESSING_NAME} ตั้งแต่ +${blessingFrom}`}
                    className="h-5 w-5 [image-rendering:pixelated]"
                  />
                )}
                {eventOn && <span className="ml-1 rounded bg-amber-400/20 px-1.5 text-amber-200">Event</span>}
              </p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-2 sm:mt-2" aria-live="polite">
                {nowRate === null ? (
                  <span className="text-xs font-semibold text-emerald-300 sm:text-sm">ถึงเป้าแล้ว</span>
                ) : (
                  <>
                    <span className="text-xs text-stone-300 sm:text-sm">โอกาสขึ้น +{run.level + 1}</span>
                    <span className="text-lg font-bold tabular-nums text-amber-300 sm:text-3xl">{percent(nowRate)}</span>
                    {nowBlessings > 0 && <span className="rounded bg-sky-400/20 px-1.5 text-xs text-sky-200">BSB ×{nowBlessings}</span>}
                  </>
                )}
              </p>
            </div>
            <dl className="flex gap-3 text-xs tabular-nums sm:mt-2 sm:gap-4 sm:text-sm">
              <HudStat label="ตี" value={count(run.attempts)} />
              <HudStat label="สำเร็จ" value={count(run.successes)} tone="text-emerald-300" />
              {breaksUsed && <HudStat label="Break" value={count(run.breaks)} tone="text-red-300" />}
              {downgradesUsed && <HudStat label="Down" value={count(run.downgrades)} tone="text-amber-300" />}
              {protectedUsed && <HudStat label="กันไว้" value={count(run.protected)} tone="text-sky-300" />}
            </dl>
          </div>
        </div>

        <LevelLadder start={start} target={target} level={run.level} />

        {/* Refining on the left; how it is shown on the right */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-white/10 bg-black/35 px-3 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            {busy ? (
              <button type="button" className="btn btn-error btn-lg min-w-40 rounded-xl" onClick={() => (stop.current = true)}>
                <Square className="h-5 w-5" /> หยุด
              </button>
            ) : (
              <button
                type="button"
                disabled={reached}
                onClick={() => go()}
                className="btn btn-lg min-w-40 rounded-xl border-0 bg-amber-400 text-stone-950 shadow-[0_0_24px_rgba(251,191,36,0.35)] hover:bg-amber-300 focus-visible:outline-amber-200 disabled:bg-white/10 disabled:text-stone-400 disabled:shadow-none"
              >
                <Hammer className="h-5 w-5" /> {reached ? `ถึง +${target} แล้ว` : auto ? `ตีจนถึง +${target}` : "ตี 1 ครั้ง"}
              </button>
            )}
            <button
              type="button"
              disabled={reached}
              onClick={() => go(true)}
              title="ตีจนถึงเป้าทันที ไม่เล่นอนิเมชัน"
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
                onChange={(e) => setAuto(e.target.checked)}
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
                  onClick={() => setSpeed(s.id)}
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
              onClick={switchSound}
              aria-label={soundOn ? "ปิดเสียง" : "เปิดเสียง"}
              className="btn btn-ghost btn-sm btn-square text-stone-200 hover:bg-white/10"
            >
              {soundOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </button>
            <button type="button" onClick={() => reset()} className="btn btn-ghost btn-sm text-stone-200 hover:bg-white/10">
              <RotateCcw className="h-4 w-4" /> เริ่มใหม่
            </button>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* The plan: equipment, levels, materials, the Blessing and prices */}
        <fieldset disabled={busy} className="min-w-0 space-y-6 rounded-box border border-base-300 bg-base-100 p-4 sm:p-6">
          <legend className="sr-only">แผนตีบวก</legend>
          <h2 className="text-xl font-bold">แผนตีบวก</h2>

          {/* The refine event leads the plan: it changes every chance below. Lit gold while on, a dashed outline while off. */}
          <label
            className={`-mt-2 flex cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 transition-colors ${
              eventOn
                ? "border-amber-400 bg-linear-to-r from-amber-300 to-orange-300 text-stone-950 shadow-[0_6px_20px_-6px_rgba(245,158,11,0.6)]"
                : "border-dashed border-amber-400/70 bg-amber-400/5 hover:bg-amber-400/10"
            }`}
          >
            <PartyPopper className={`h-8 w-8 shrink-0 ${eventOn ? "text-stone-900" : "text-amber-500"}`} aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2">
                <span className="text-lg font-bold leading-tight">{EVENT_NAME}</span>
                {eventNow && <span className="rounded-full bg-red-600 px-2 py-0.5 text-[0.7rem] font-semibold text-white">กำลังจัดอยู่</span>}
              </span>
              <span className={`block text-xs ${eventOn ? "text-stone-800" : "text-base-content/70"}`}>
                {currentEvent
                  ? `ถึง ${eventDate(currentEvent.to)} · ${eventOn ? "ใช้อัตรากิจกรรมอยู่" : "ปิดอยู่ ใช้อัตราปกติ"}`
                  : eventOn
                    ? "ลองดูด้วยอัตรากิจกรรม (ตอนนี้ไม่มีกิจกรรม)"
                    : "ตอนนี้ไม่มีกิจกรรม · เปิดเพื่อลองดูโอกาสช่วงกิจกรรม"}
              </span>
            </span>
            <input
              type="checkbox"
              className={`toggle shrink-0 ${eventOn ? "border-stone-900 bg-white text-stone-900" : "toggle-warning"}`}
              checked={eventOn}
              onChange={(e) => setEventOn(e.target.checked)}
              aria-label={`ใช้อัตรา${EVENT_NAME}`}
            />
          </label>

          <Step n={1} title="อุปกรณ์">
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5">
              {EQUIPMENT.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  aria-pressed={equipment === e.id}
                  onClick={() => chooseEquipment(e.id)}
                  className={`btn btn-sm h-auto min-h-9 px-1 py-1 text-xs leading-tight ${equipment === e.id ? "btn-primary" : "btn-ghost bg-base-200"}`}
                >
                  {e.name}
                </button>
              ))}
            </div>
          </Step>

          <Step n={2} title="ขั้นที่จะตี">
            <div className="flex items-end gap-2">
              <label className="form-control flex-1">
                <span className="mb-1 text-xs text-base-content/70">ตอนนี้</span>
                <select className="select select-bordered w-full" value={start} onChange={(e) => chooseStart(Number(e.target.value))}>
                  {levels(0, MAX_LEVEL - 1).map((l) => (
                    <option key={l} value={l}>
                      +{l}
                    </option>
                  ))}
                </select>
              </label>
              <span className="pb-3 text-base-content/50" aria-hidden>
                →
              </span>
              <label className="form-control flex-1">
                <span className="mb-1 text-xs text-base-content/70">ตีถึง</span>
                <select className="select select-bordered w-full" value={target} onChange={(e) => setTarget(Number(e.target.value))}>
                  {levels(start + 1, MAX_LEVEL).map((l) => (
                    <option key={l} value={l}>
                      +{l}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </Step>

          <Step n={3} title="แร่ที่ใช้">
            <ul className="space-y-4">
              <li>
                <p className="mb-2 text-sm text-base-content/70">
                  เลือกแร่ 1 อย่าง · ใช้ช่วง{" "}
                  <b className="tabular-nums text-base-content">
                    +{start} → +{rangeEnd(start)}
                  </b>
                </p>
                <MaterialPicker
                  equipment={equipment}
                  value={firstKind}
                  onChange={setFirstKind}
                  label={`แร่ตั้งแต่ +${start}`}
                  from={start}
                  event={eventOn}
                />
              </li>
              {switches.map((s, i) => {
                const ignored = s.from <= start || s.from >= target;
                return (
                  <li key={i} className={`rounded-xl bg-base-200/70 p-3 ${ignored ? "opacity-50" : ""}`}>
                    <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <label className="flex items-center gap-1.5 text-sm text-base-content/70">
                        เปลี่ยนแร่ตั้งแต่
                        <select
                          className="select select-bordered select-sm w-20 px-2"
                          value={s.from}
                          onChange={(e) => changeSwitch(i, { ...s, from: Number(e.target.value) })}
                        >
                          {levels(1, MAX_LEVEL - 1).map((l) => (
                            <option key={l} value={l}>
                              +{l}
                            </option>
                          ))}
                        </select>
                      </label>
                      {!ignored && (
                        <span className="text-sm text-base-content/70">
                          ใช้ช่วง{" "}
                          <b className="tabular-nums text-base-content">
                            +{s.from} → +{rangeEnd(s.from)}
                          </b>
                        </span>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm btn-square ml-auto"
                        aria-label="ลบช่วงนี้"
                        onClick={() => removeSwitch(i)}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <MaterialPicker
                      equipment={equipment}
                      value={s.kind}
                      onChange={(kind) => changeSwitch(i, { ...s, kind })}
                      label={`แร่ตั้งแต่ +${s.from}`}
                      from={s.from}
                      event={eventOn}
                    />
                  </li>
                );
              })}
            </ul>
            {switches.some((s) => s.from <= start || s.from >= target) && (
              <p className="mt-1 text-xs text-base-content/60">
                แถวที่จางอยู่นอกช่วง +{start + 1} ถึง +{target - 1} จึงไม่ถูกใช้
              </p>
            )}
            <button
              type="button"
              className="btn btn-sm mt-3 h-auto w-full flex-col gap-0 border-2 border-dashed border-base-300 bg-transparent py-2 font-normal shadow-none hover:border-primary/60 hover:bg-primary/5"
              onClick={addSwitch}
              disabled={target - start < 2}
            >
              <span className="flex items-center gap-1 font-semibold text-primary">
                <Plus className="h-4 w-4" /> เพิ่มช่วงเปลี่ยนแร่
              </span>
              <span className="text-xs text-base-content/60">เช่น ใช้แร่ธรรมดาก่อน แล้วเปลี่ยนเป็น HD ตั้งแต่ขั้นสูง</span>
            </button>
          </Step>

          <Step n={4} title="กันแตก (BSB)">
            <div className="flex items-start gap-3 rounded-xl border border-base-300 p-3">
              <ItemFrame src={itemPicture(BLESSING_ID, true)} alt={BLESSING_NAME} />
              <div className="min-w-0 flex-1">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    className="toggle toggle-info toggle-sm"
                    checked={blessingOn}
                    onChange={(e) => setBlessingOn(e.target.checked)}
                  />
                  <span className="text-sm font-semibold">ใช้ {BLESSING_NAME}</span>
                </label>
                <p className="mt-1 text-xs text-base-content/70">
                  ตีพลาดแล้วไม่แตก ไม่ลดขั้น ใช้ได้ตอนตีจาก +{BLESSING_MIN} ถึง +{BLESSING_MAX}
                </p>
                {blessingOn && (
                  <label className="mt-2 flex items-center gap-2 text-sm">
                    เริ่มใช้ตั้งแต่
                    <select
                      className="select select-bordered select-sm w-20 px-2"
                      value={blessingFrom}
                      onChange={(e) => setBlessingFrom(Number(e.target.value))}
                    >
                      {levels(BLESSING_MIN, BLESSING_MAX).map((l) => (
                        <option key={l} value={l}>
                          +{l}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <p className="mt-2 flex flex-wrap gap-1 text-[0.7rem] tabular-nums text-base-content/70">
                  {levels(BLESSING_MIN, BLESSING_MAX).map((l) => (
                    <span
                      key={l}
                      className={`rounded px-1.5 py-0.5 ${blessingOn && l >= blessingFrom ? "bg-info/15 text-base-content" : "bg-base-200"}`}
                    >
                      +{l} ×{blessingCost(l)}
                    </span>
                  ))}
                </p>
                {blessingOn && !blessingUsed && (
                  <p className="mt-2 text-xs text-warning">
                    ช่วง +{start} → +{target} ไม่มีขั้นที่ใช้ BSB ได้
                  </p>
                )}
              </div>
            </div>

            <OddsLadder
              rows={levels(start, target - 1).map((l) => {
                const kind = kindAt(plan, l);
                return {
                  to: l + 1,
                  rate: successRate(equipment, kind, l, eventOn),
                  material: materialName(kind, equipment),
                  blessings: blessingsAt(setup, l),
                };
              })}
              showMaterial={plan.length > 1}
            />
          </Step>

          <Step n={5} title="ราคา">
            <div className="space-y-2">
              <label className="mb-3 flex items-center gap-2 rounded-box bg-base-200 px-3 py-2">
                <span className="min-w-0 flex-1 text-sm font-semibold">เรท บาท / 1M Zeny</span>
                <MoneyInput id="baht-rate" value={rate} decimals={2} onChange={saveRate} />
                <span className="w-16 text-sm text-base-content/60">บาท</span>
              </label>
              {[
                ...used.map((k) => ({ name: materialName(k, equipment), icon: itemPicture(materialId(k, equipment)) })),
                ...(blessingUsed ? [{ name: BLESSING_NAME, icon: itemPicture(BLESSING_ID) }] : []),
              ].map((item) => (
                <PriceField
                  key={item.name}
                  icon={item.icon}
                  label={`${item.name} / ชิ้น`}
                  value={prices[item.name] ?? 0}
                  onChange={(v) => savePrice(item.name, v)}
                  unit={unitOf(item.name)}
                  onUnit={(u) => saveUnit(item.name, u)}
                />
              ))}
              <PriceField label="ค่าตี / ครั้ง" value={fee} onChange={saveFee} unit="zeny" />
            </div>
          </Step>
        </fieldset>

        {/* The answer: first what this run has used and cost, then the system's estimate of what to prepare, marked as one */}
        <section
          aria-label="รอบนี้ใช้ไป"
          className="order-first min-w-0 rounded-box border border-base-300 bg-base-100 p-4 sm:p-6 lg:order-none"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">รอบนี้ใช้ไป</h2>
            <p className="flex items-center gap-2 text-sm text-base-content/60">
              {equipmentName} · +{start} → +{target}
              <span
                className={`badge badge-sm ${run.attempts === 0 ? "badge-ghost" : reached ? "badge-success" : "badge-warning"} whitespace-nowrap`}
              >
                {run.attempts === 0 ? "ยังไม่ได้ตี" : reached ? "ถึงเป้าแล้ว" : `อยู่ที่ +${run.level}`}
              </span>
            </p>
          </div>

          {/* The whole sum, the number the player came for */}
          <div className="mt-4 rounded-box bg-primary/10 px-4 py-4 sm:px-5">
            <p className="text-sm text-base-content/70">รวมทั้งหมด</p>
            <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="tabular-nums">
                <span className="text-4xl font-bold text-primary sm:text-5xl">{millions(runZeny)}</span>{" "}
                <span className="text-lg font-semibold text-base-content/70">M</span>
              </span>
              {rate > 0 ? (
                <span className="tabular-nums">
                  <span className="text-2xl font-bold sm:text-3xl">{baht((runZeny / MILLION) * rate)}</span>{" "}
                  <span className="text-base-content/70">บาท</span>
                </span>
              ) : (
                <button type="button" className="link link-primary text-sm" onClick={focusRate}>
                  ใส่เรท บาท/M เพื่อดูเป็นบาท
                </button>
              )}
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-base-content/60">
              {run.attempts === 0 ? "กดตีบนเตาด้านบน แล้วจะนับให้ตรงนี้" : `${count(runZeny)} z`}
            </p>
          </div>

          {/* Each thing spent: how many, and what it cost */}
          <ul className="mt-3 divide-y divide-base-200">
            {priced.map((p) => {
              const n = p.of(run);
              return (
                <li key={p.name} className="flex items-center gap-3 py-2.5">
                  {p.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon
                    <img src={p.icon} alt="" className="h-6 w-6 shrink-0 [image-rendering:pixelated]" />
                  ) : (
                    <Coins className="h-6 w-6 shrink-0 p-0.5 text-base-content/60" aria-hidden />
                  )}
                  <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                  <span className="tabular-nums">
                    <b className="text-lg">{count(n)}</b> <span className="text-xs text-base-content/60">{p.unit}</span>
                  </span>
                  <span className="w-24 text-right text-sm tabular-nums text-base-content/70">
                    {Number.isNaN(p.each) ? (
                      <span className="text-xs text-warning">ไม่มีเรท</span>
                    ) : p.each === 0 ? (
                      <span className="text-xs text-base-content/40">ไม่ใส่ราคา</span>
                    ) : (
                      `${millions(n * p.each)} M`
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums text-base-content/70">
            <span>
              สำเร็จ <b className="text-success">{count(run.successes)}</b>
            </span>
            {breaksUsed && (
              <span>
                Break <b className="text-error">{count(run.breaks)}</b>
              </span>
            )}
            {downgradesUsed && (
              <span>
                Downgrade <b className="text-warning">{count(run.downgrades)}</b>
              </span>
            )}
            {protectedUsed && (
              <span>
                Protected <b className="text-info">{count(run.protected)}</b>
              </span>
            )}
          </p>
          {unpriced.length > 0 && (
            <p className="mt-2 text-xs text-warning">ยังไม่รวม {unpriced.join(", ")} เพราะราคาเป็นบาทแต่ยังไม่มีเรท บาท/M</p>
          )}

          {/* The estimate: worked out from the chances, never a result; drawn apart (dashed, muted, every number "~") */}
          <div className="mt-6 rounded-box border-2 border-dashed border-base-300 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge-outline badge-sm gap-1 whitespace-nowrap text-base-content/70">
                <Calculator className="h-3 w-3" aria-hidden /> คาดการณ์
              </span>
              <h3 className="font-semibold">ระบบคาดว่าควรเตรียม</h3>
            </div>
            <p className="mt-1 text-xs text-base-content/60">คำนวณจากโอกาสสำเร็จของแผนนี้ ไม่ใช่ผลที่จะเกิดจริง ตีจริงอาจใช้มากหรือน้อยกว่านี้</p>

            <ul className="mt-3 space-y-2">
              {stock.map((s) => (
                <li key={s.key} className="flex items-center gap-3">
                  <ItemFrame src={s.picture} alt="" small />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{s.name}</p>
                    <p className="text-xs text-base-content/60">
                      โอกาส 90% ที่พอถึงเป้า · ครึ่งต่อครึ่งใช้ <Approx />
                      {s.q50 === null ? "-" : count(s.q50)}
                    </p>
                  </div>
                  <span className="whitespace-nowrap tabular-nums text-base-content/80">
                    <span className="text-2xl font-semibold">
                      <Approx />
                      {s.q90 === null ? "-" : count(s.q90)}
                    </span>{" "}
                    <span className="text-xs">ชิ้น</span>
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-base-200 pt-3 text-sm tabular-nums sm:grid-cols-4">
              <div>
                <dt className="text-xs text-base-content/60">เฉลี่ยตี</dt>
                <dd>
                  <Approx />
                  {average(avg.attempts)} ครั้ง
                </dd>
              </div>
              {breaksUsed && (
                <div>
                  <dt className="text-xs text-base-content/60">เฉลี่ย Break</dt>
                  <dd>
                    <Approx />
                    {average(avg.breaks)} ครั้ง
                  </dd>
                </div>
              )}
              {downgradesUsed && (
                <div>
                  <dt className="text-xs text-base-content/60">เฉลี่ย Downgrade</dt>
                  <dd>
                    <Approx />
                    {average(avg.downgrades)} ครั้ง
                  </dd>
                </div>
              )}
              {blessingUsed && (
                <div>
                  <dt className="text-xs text-base-content/60">เฉลี่ย BSB</dt>
                  <dd>
                    <Approx />
                    {average(avg.blessings)} ชิ้น
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-base-content/60">เฉลี่ยรวม</dt>
                <dd>
                  <Approx />
                  {millions(avgZeny)} M
                  {rate > 0 && (
                    <span className="text-base-content/60">
                      {" "}
                      · <Approx />
                      {baht((avgZeny / MILLION) * rate)} บาท
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <p className="mt-3 text-xs text-base-content/60">Break นับไว้แล้วตีต่อที่ขั้นเดิม ไม่คิดราคาอุปกรณ์ที่แตก · ราคาที่เป็นบาทแปลงด้วยเรท บาท/M</p>

          <details className="group mt-5 rounded-box bg-base-200">
            <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold">
              บันทึกการตี{" "}
              <span className="font-normal text-base-content/60">
                ({whole.format(run.attempts)} ครั้ง
                {run.attempts > LOG_SIZE ? `, แสดง ${LOG_SIZE} ครั้งล่าสุด` : ""})
              </span>
            </summary>
            {log.length === 0 ? (
              <p className="px-4 pb-4 text-sm text-base-content/60">ยังไม่ได้ตี กดปุ่มตีในเตาด้านบนเพื่อเริ่ม</p>
            ) : (
              <ol className="max-h-64 space-y-1 overflow-y-auto px-4 pb-4 text-sm tabular-nums" aria-label="บันทึกการตี">
                {log.map((e) => (
                  <li key={e.n} className="flex items-center gap-3">
                    <span className="w-12 shrink-0 text-right text-xs text-base-content/50">#{whole.format(e.n)}</span>
                    <span className={`w-40 shrink-0 font-semibold ${LOG_TONE[resultOf(e)]}`}>
                      {e.success
                        ? `+${e.from} → +${e.to} สำเร็จ`
                        : e.fail === "break"
                          ? `+${e.from} Break`
                          : e.fail === "protected"
                            ? `+${e.from} Protected`
                            : `+${e.from} → +${e.to} Downgrade`}
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon */}
                    <img src={itemPicture(materialId(e.kind, equipment))} alt="" className="h-5 w-5 shrink-0 [image-rendering:pixelated]" />
                    <span className="truncate text-xs text-base-content/60">
                      {materialName(e.kind, equipment)}
                      {e.blessings > 0 && ` + BSB ×${e.blessings}`}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </details>
        </section>
      </div>

      <LevelChart rows={chartRows} shown={chartShown} />
    </main>
  );
}

const LOG_TONE: Record<"success" | FailKind, string> = {
  success: "text-success",
  break: "text-error",
  downgrade: "text-warning",
  protected: "text-info",
};

/** The game's collection picture of an item, on the white card it is drawn for. */
function ItemFrame({ src, alt, small = false }: { src: string; alt: string; small?: boolean }) {
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-lg bg-white ring-1 ring-base-300 ${small ? "h-14 w-11" : "h-16 w-12"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a small local picture from the game */}
      <img src={src} alt={alt} className="h-full w-full object-contain" />
    </span>
  );
}

/** The four kinds of Refine material as pictures to pick from, named for the equipment chosen. */
function MaterialPicker({
  equipment,
  value,
  onChange,
  label,
  from,
  event,
}: {
  equipment: Equipment;
  value: MaterialKind;
  onChange: (kind: MaterialKind) => void;
  label: string;
  /** The first level the material is used from: its chance there is shown on each card. */
  from: number;
  event: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
      {MATERIAL_KINDS.map((kind) => {
        const chosen = kind === value;
        const fail = FAIL_OF[kind];
        return (
          <button
            key={kind}
            type="button"
            role="radio"
            aria-checked={chosen}
            onClick={() => onChange(kind)}
            className={`relative flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 px-2 pb-2.5 pt-3 text-center shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:hover:-translate-y-0.5 ${
              chosen ? "border-primary bg-primary/10 shadow-md" : "border-base-300 bg-base-100 hover:border-primary/50 hover:shadow-md"
            }`}
          >
            {/* the radio's own mark, so the cards read as a choice */}
            <span
              aria-hidden
              className={`absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full border-2 ${
                chosen ? "border-primary bg-primary text-primary-content" : "border-base-content/25 bg-base-100"
              }`}
            >
              {chosen && <Check className="h-3 w-3" strokeWidth={3.5} />}
            </span>
            <ItemFrame src={itemPicture(materialId(kind, equipment), true)} alt="" small />
            <span className="text-xs font-semibold leading-tight">{materialName(kind, equipment)}</span>
            <span className="text-[0.7rem] tabular-nums text-base-content/70">
              ขึ้น +{from + 1} <b className="text-sm text-base-content">{percent(successRate(equipment, kind, from, event))}</b>
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-base-200 px-2 py-0.5 text-[0.7rem] text-base-content/80">
              <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${fail === "break" ? "bg-error" : "bg-warning"}`} />
              {FAIL_NOTE[fail]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function HudStat({ label, value, tone = "text-stone-50" }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <dt className="text-[0.7rem] text-stone-400 sm:text-xs">{label}</dt>
      <dd className={`font-bold ${tone}`}>{value}</dd>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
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
function MoneyInput({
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

function PriceField({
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
function OddsLadder({
  rows,
  showMaterial,
}: {
  rows: {
    to: number;
    rate: number;
    material: string;
    blessings: number;
  }[];
  showMaterial: boolean;
}) {
  return (
    <div className="mt-4">
      <p className="mb-1.5 text-xs text-base-content/60">โอกาสตีขึ้นแต่ละขั้น</p>
      <ol className="space-y-1">
        {rows.map((r) => (
          <li
            key={r.to}
            className="grid grid-cols-[2.5rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-sm tabular-nums"
            title={r.material}
          >
            <span className="font-semibold">+{r.to}</span>
            <span className="relative h-5 overflow-hidden rounded-md bg-base-200">
              <span
                className={`absolute inset-y-0 left-0 rounded-md ${r.rate >= 0.5 ? "bg-success/70" : r.rate >= 0.2 ? "bg-warning/70" : "bg-error/70"}`}
                style={{ width: `${Math.max(r.rate * 100, 1.5)}%` }}
              />
              {(showMaterial || r.blessings > 0) && (
                <span className="absolute inset-y-0 left-2 flex items-center truncate text-[0.7rem] text-base-content/80">
                  {[showMaterial ? r.material : "", r.blessings > 0 ? `BSB ×${r.blessings}` : ""].filter(Boolean).join(" · ")}
                </span>
              )}
            </span>
            <span className="text-right font-semibold">{percent(r.rate)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The levels from the start to the target along the foot of the forge: climbed, current and still ahead. */
function LevelLadder({ start, target, level }: { start: number; target: number; level: number }) {
  const low = Math.min(start, level);
  return (
    <ol className="flex gap-1 bg-black/20 px-3 py-2.5 sm:gap-1.5 sm:px-5" aria-label={`ขั้นปัจจุบัน +${level} จากเป้า +${target}`}>
      {levels(low, target).map((l) => {
        const current = l === level;
        const done = current && l >= target;
        return (
          <li
            key={l}
            aria-current={current ? "step" : undefined}
            className={`flex h-7 min-w-0 flex-1 items-center justify-center rounded-md text-xs font-bold tabular-nums transition-colors sm:text-sm ${
              done
                ? "bg-emerald-400 text-emerald-950 shadow-[0_0_16px_rgba(52,211,153,0.6)]"
                : current
                  ? "bg-amber-400 text-stone-950 shadow-[0_0_16px_rgba(251,191,36,0.5)]"
                  : l < level
                    ? "bg-amber-400/25 text-amber-100"
                    : l === target
                      ? "text-amber-200 ring-1 ring-inset ring-amber-300/60"
                      : "text-stone-400 ring-1 ring-inset ring-white/10"
            }`}
          >
            +{l}
          </li>
        );
      })}
    </ol>
  );
}

/** The mark before an estimated number. Mali draws "~" like a minus, so a plain font draws "≈". */
function Approx() {
  return (
    <span className="mr-0.5 font-sans" aria-label="ประมาณ">
      ≈
    </span>
  );
}
