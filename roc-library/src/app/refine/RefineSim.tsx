"use client";

import { Calculator, Check, Coins, PartyPopper, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import LevelChart, { ChartPanel, type LevelRow } from "./components/LevelChart";
import ModeTabs, { type Tool } from "./components/ModeTabs";
import BpTypePicker from "./components/BpTypePicker";
import BpStepPicker from "./components/BpStepPicker";
import {
  OptionEstimate,
  OptionPlanFields,
  OptionSpent,
  SlotLadder,
  goalText,
  missesPossible,
  optionChartRows,
  optionNow,
  optionZeny,
  stepLabel,
  useOptionPhase,
  type OptionRun,
} from "./OptionPhase";
import { optionName } from "@/data/bpOptions";
import type { OptionAttempt, OptionLadder, OptionNow } from "@/utils/bpOptionSim";
import SmithStage, { type Result, type StageControl } from "./components/SmithStage";
import {
  Approx,
  ForgeControls,
  CHUNK,
  HudStat,
  ItemFrame,
  ItemSwitch,
  LOG_SIZE,
  MILLION,
  MoneyInput,
  OddsLadder,
  PriceField,
  StageTag,
  Step,
  TIMING,
  average,
  baht,
  count,
  millions,
  nextFrame,
  percent,
  sleep,
  useForgeSound,
  usePricing,
  whole,
  type ForgeSound,
  type Pricing,
  type Speed,
} from "./components/parts";
import {
  BLESSING_ID,
  BLESSING_MAX,
  BLESSING_MIN,
  BLESSING_NAME,
  BP_SHOWN,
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
  MEDAL_ID,
  MEDAL_NAME,
  FURNACE_ID,
  FURNACE_NAME,
  HAMMER_ID,
  HAMMER_NAME,
  bpType,
  successRate,
  type BpType,
  type Equipment,
  type MaterialKind,
} from "@/data/refineRates";
import {
  attempt,
  averageCost,
  blessingStock,
  blessingsAt,
  bpAttempt,
  bpAverageCost,
  bpFurnacesAt,
  bpHammersAt,
  bpRateAt,
  bpStock,
  emptyTally,
  kindAt,
  kindsUsed,
  stockToPrepare,
  type AttemptResult,
  type BpSetup,
  type FailKind,
  type PlanRow,
  type RefineSetup,
  type Tally,
} from "@/utils/refineSim";

const FEES_KEY = "roc-refine-fees";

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
  /** Mysterious Medals and event-smith Zeny spent (BP equipment). */
  medals: number;
  fees: number;
  /** God Furnaces and God Hammers spent (BP equipment). */
  furnaces: number;
  hammers: number;
  /** Attempts made from each level, by outcome. */
  perLevel: Outcomes[];
  /** The totals at the moment the run first reached each level (for the Summary range). */
  reachedAt: (Totals | undefined)[];
}

/** What a run has spent and how its attempts went, without where it stands. */
type Totals = Omit<Run, "level" | "perLevel" | "reachedAt">;

const totalsOf = (run: Run): Totals => ({
  attempts: run.attempts,
  successes: run.successes,
  breaks: run.breaks,
  downgrades: run.downgrades,
  protected: run.protected,
  blessings: run.blessings,
  byKind: run.byKind,
  medals: run.medals,
  fees: run.fees,
  furnaces: run.furnaces,
  hammers: run.hammers,
});

/** What was spent between two moments of a run: `to` minus `from`. */
const between = (to: Totals, from: Totals): Totals => ({
  attempts: to.attempts - from.attempts,
  successes: to.successes - from.successes,
  breaks: to.breaks - from.breaks,
  downgrades: to.downgrades - from.downgrades,
  protected: to.protected - from.protected,
  blessings: to.blessings - from.blessings,
  byKind: {
    ore: to.byKind.ore - from.byKind.ore,
    hi: to.byKind.hi - from.byKind.hi,
    enriched: to.byKind.enriched - from.byKind.enriched,
    hd: to.byKind.hd - from.byKind.hd,
  },
  medals: to.medals - from.medals,
  fees: to.fees - from.fees,
  furnaces: to.furnaces - from.furnaces,
  hammers: to.hammers - from.hammers,
});

/** A Summary range: from a Refine level to a higher one, or to the end of the BP options. */
interface SummaryRange {
  from: number;
  to: number | "options";
}

/** What is paid for: a run so far, or the average. */
type Cost = Pick<Run, "attempts" | "blessings" | "byKind" | "medals" | "fees" | "furnaces" | "hammers">;

/** One line of the log: a Refine attempt, or a step of the BP options that follow it. */
type LogEntry = ({ part: "refine" } & AttemptResult & { n: number }) | ({ part: "option" } & OptionAttempt & { n: number });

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
  medals: 0,
  fees: 0,
  furnaces: 0,
  hammers: 0,
  perLevel: Array.from({ length: MAX_LEVEL }, noOutcomes),
  reachedAt: [],
});

/** A new run at `level`, which it has reached with nothing spent. */
const startRun = (level: number): Run => {
  const run = freshRun(level);
  run.reachedAt[level] = totalsOf(run);
  return run;
};

const addTo = (run: Run, r: AttemptResult): Run => {
  const outcome = r.fail ?? "success";
  const perLevel = run.perLevel.slice();
  perLevel[r.from] = { ...perLevel[r.from], [outcome]: perLevel[r.from][outcome] + 1 };
  const next: Run = {
    level: r.to,
    attempts: run.attempts + 1,
    successes: run.successes + (r.success ? 1 : 0),
    breaks: run.breaks + (r.fail === "break" ? 1 : 0),
    downgrades: run.downgrades + (r.fail === "downgrade" ? 1 : 0),
    protected: run.protected + (r.fail === "protected" ? 1 : 0),
    blessings: run.blessings + r.blessings,
    byKind: r.kind ? { ...run.byKind, [r.kind]: run.byKind[r.kind] + 1 } : run.byKind,
    medals: run.medals + r.medals,
    fees: run.fees + r.fee,
    furnaces: run.furnaces + r.furnaces,
    hammers: run.hammers + r.hammers,
    perLevel,
    reachedAt: run.reachedAt,
  };
  // The first time the run reaches a level, its totals are kept: a Summary range starts or ends there.
  if (!run.reachedAt[r.to]) {
    next.reachedAt = run.reachedAt.slice();
    next.reachedAt[r.to] = totalsOf(next);
  }
  return next;
};

const eventDay = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Bangkok",
});
const eventDate = (d: Date) => `${eventDay.format(d)} น.`;

/** The Stock to prepare of recent plans, kept between renders (it is the slow part). */
const stockCache = new Map<string, StockRow[]>();
interface StockRow {
  key: string;
  name: string;
  picture: string;
  q50: number | null;
  q90: number | null;
}
const remembered = (key: string, work: () => StockRow[]) => {
  let rows = stockCache.get(key);
  if (!rows) {
    rows = work();
    stockCache.set(key, rows);
    if (stockCache.size > 8) stockCache.delete(stockCache.keys().next().value!);
  }
  return rows;
};

const levels = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export default function RefineSim() {
  const [tool, setTool] = useState<Tool>("normal");
  // One set of prices and one sound switch for both tabs (the Mysterious Medal and the ores are priced once).
  const pricing = usePricing();
  const sound = useForgeSound();
  return (
    <main className="mx-auto max-w-7xl px-4 pb-12 pt-4 text-base-content sm:px-6 lg:pt-8">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h1 className="text-2xl font-bold sm:text-3xl">Refine Simulator</h1>
        <p className="text-sm text-base-content/70">
          {tool === "bp" ? "ตีบวกอุปกรณ์ BP แล้วใส่ Options ต่อ ดูว่าต้องเตรียม Medal และแร่เท่าไหร่" : "ลองตีบวกอุปกรณ์ แล้วดูว่าต้องเตรียมแร่และ Zeny เท่าไหร่"}
        </p>
      </header>
      {/* Both tabs stay on the page, so each keeps its plan while the other is shown. */}
      <div hidden={tool !== "normal"}>
        <RefineTool mode="normal" onTool={setTool} pricing={pricing} sound={sound} />
      </div>
      <div hidden={tool !== "bp"}>
        <RefineTool mode="bp" onTool={setTool} pricing={pricing} sound={sound} />
      </div>
    </main>
  );
}

/**
 * Refining: ordinary equipment, or BP equipment (a separate kind of refining with its own table), whose run carries on
 * with the BP options once the target is reached.
 */
function RefineTool({ mode, onTool, pricing, sound }: { mode: Tool; onTool: (tool: Tool) => void; pricing: Pricing; sound: ForgeSound }) {
  const [bpTypeId, setBpTypeId] = useState<BpType>(BP_SHOWN[0]);
  const [equipment, setEquipment] = useState<Equipment>("w4");
  const [start, setStart] = useState(0);
  const [target, setTarget] = useState(mode === "bp" ? 13 : 9);
  const [firstKind, setFirstKind] = useState<MaterialKind>("ore");
  const [switches, setSwitches] = useState<PlanRow[]>([]);
  const [currentEvent] = useState(() => eventAt(new Date()));
  const eventNow = currentEvent !== undefined;
  const [eventOn, setEventOn] = useState(eventNow);
  const [blessingOn, setBlessingOn] = useState(false);
  const [blessingFrom, setBlessingFrom] = useState(BLESSING_MIN);
  /** The BP steps (by the level they start at) given a God Furnace or a God Hammer. */
  const [furnaceSteps, setFurnaceSteps] = useState<number[]>([]);
  const [hammerSteps, setHammerSteps] = useState<number[]>([]);

  const { prices, rate, unitOf, zenyOf, savePrice, saveUnit, saveRate, focusRate } = pricing;
  const { soundOn, play, switchSound } = sound;
  const [auto, setAuto] = useState(true);
  const [speed, setSpeed] = useState<Speed>("normal");
  const [fees, setFees] = useState<Record<Equipment, number>>(DEFAULT_FEES);
  const [run, setRun] = useState<Run>(() => startRun(0));
  const [log, setLog] = useState<LogEntry[]>([]);
  const [busy, setBusy] = useState(false);
  /** The Summary range the player picked (null: the whole run); kept only while the page is open. */
  const [range, setRange] = useState<SummaryRange | null>(null);

  const stage = useRef<StageControl | null>(null);
  const stop = useRef(false);
  /** Set by Skip: finish the run at once, without animation. */
  const skipNow = useRef(false);
  /** The run as it stands, for the loop in `go` (state is read once per render). */
  const live = useRef(run);
  /** Raised by every reset, so a loop still finishing cannot write into the new run. */
  const generation = useRef(0);

  // Fees are remembered on this device.
  useEffect(() => {
    try {
      setFees({
        ...DEFAULT_FEES,
        ...JSON.parse(localStorage.getItem(FEES_KEY) ?? "{}"),
      });
    } catch {
      /* a broken saved value: keep the defaults */
    }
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
  const bp = mode === "bp";
  const opt = useOptionPhase(zenyOf, (l, h) => reset(start, l, h));
  const bpKind = bpType(bpTypeId);
  /** BP options are offered for this plan (only BP types that have them; the switch is kept while another is chosen). */
  const optionsOn = bp && bpKind.options !== null && opt.enabled;
  /** The BP options follow refining in this plan (they need the equipment at +9 or more). */
  const optionsLive = optionsOn && target >= opt.set.needs.refine;
  const phaseOf = (r: Run, o: OptionRun) => (r.level < target ? "refine" : optionsLive && o.pos < opt.total ? "option" : "done");
  const phase = phaseOf(run, opt.run);
  const bpSetup: BpSetup = {
    table: bpKind.table,
    start,
    target,
    furnaceSteps: bp ? furnaceSteps : [],
    hammerSteps: bp ? hammerSteps : [],
  };
  const furnaceUsed = bp && levels(start, target - 1).some((l) => bpFurnacesAt(bpSetup, l) > 0);
  const hammerUsed = bp && levels(start, target - 1).some((l) => bpHammersAt(bpSetup, l) > 0);
  const used = bp ? [] : kindsUsed(setup);
  const blessingUsed = !bp && levels(start, target - 1).some((l) => blessingsAt(setup, l) > 0);
  /** What the totals spend on: each used item with its Zeny price, then the fee per attempt. */
  const priced: {
    name: string;
    icon: string | null;
    unit: string;
    /** Zeny for one of what `of` counts (NaN: priced in baht with no Baht rate). */
    each: number;
    of: (c: Cost) => number;
    /** What the list shows as the count, when it is not what is paid for (BP fees are counted in Zeny). */
    shown?: (c: Cost) => number;
  }[] = bp
    ? [
        { name: MEDAL_NAME, icon: itemPicture(MEDAL_ID), unit: "ชิ้น", each: zenyOf(MEDAL_NAME), of: (c: Cost) => c.medals },
        ...(furnaceUsed || run.furnaces > 0
          ? [{ name: FURNACE_NAME, icon: itemPicture(FURNACE_ID), unit: "ชิ้น", each: zenyOf(FURNACE_NAME), of: (c: Cost) => c.furnaces }]
          : []),
        ...(hammerUsed || run.hammers > 0
          ? [{ name: HAMMER_NAME, icon: itemPicture(HAMMER_ID), unit: "ชิ้น", each: zenyOf(HAMMER_NAME), of: (c: Cost) => c.hammers }]
          : []),
        { name: "ค่าตี", icon: null, unit: "ครั้ง", each: 1, of: (c: Cost) => c.fees, shown: (c: Cost) => c.attempts },
      ]
    : [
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

  const avg = bp ? bpAverageCost(bpSetup) : averageCost(setup);
  const avgZeny = zenyFor(avg);
  // Stock to prepare is the slow part (a long plan walks hundreds of thousands of totals): worked out once per plan,
  // not again on every attempt of a run.
  const planKey = JSON.stringify([
    mode,
    bpTypeId,
    equipment,
    start,
    target,
    eventOn,
    blessingOn,
    blessingFrom,
    firstKind,
    plan,
    [...bpSetup.furnaceSteps].sort((a, b) => a - b),
    [...bpSetup.hammerSteps].sort((a, b) => a - b),
  ]);
  const stock = remembered(planKey, () => [
    ...(bp
      ? [
          {
            key: "medal",
            name: MEDAL_NAME,
            picture: itemPicture(MEDAL_ID, true),
            q50: bpStock(bpSetup, "medals", 0.5),
            q90: bpStock(bpSetup, "medals", 0.9),
          },
          ...(furnaceUsed
            ? [
                {
                  key: "furnace",
                  name: FURNACE_NAME,
                  picture: itemPicture(FURNACE_ID, true),
                  q50: bpStock(bpSetup, "furnaces", 0.5),
                  q90: bpStock(bpSetup, "furnaces", 0.9),
                },
              ]
            : []),
          ...(hammerUsed
            ? [
                {
                  key: "hammer",
                  name: HAMMER_NAME,
                  picture: itemPicture(HAMMER_ID, true),
                  q50: bpStock(bpSetup, "hammers", 0.5),
                  q90: bpStock(bpSetup, "hammers", 0.9),
                },
              ]
            : []),
        ]
      : []),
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
  ]);
  // The Summary range (BP only for now): shown while it fits the plan, else the whole run.
  const rangeFits = (r: SummaryRange) =>
    r.from >= start && (r.to === "options" ? optionsLive && r.from <= target : r.from < r.to && r.to <= target);
  const shownRange = bp && start < target && range && rangeFits(range) ? range : null;
  const rangeFromTotals = shownRange ? run.reachedAt[shownRange.from] : undefined;
  const rangeToTotals = shownRange && shownRange.to !== "options" ? run.reachedAt[shownRange.to] : undefined;
  /** What the summary counts: the whole run, or what was spent from the first time it reached the range's start. */
  const spent: Totals = !shownRange
    ? totalsOf(run)
    : rangeFromTotals
      ? between(rangeToTotals ?? totalsOf(run), rangeFromTotals)
      : totalsOf(freshRun(0));
  /** Where the run stands against the range: not at its start yet, still in it, or past its end. */
  const rangeState = !shownRange
    ? null
    : !rangeFromTotals
      ? "before"
      : (shownRange.to === "options" ? phase !== "done" : !rangeToTotals)
        ? "within"
        : "done";
  const showRefinePart = !shownRange || shownRange.to !== "options" || shownRange.from < target;
  const showOptionPart = optionsLive && (!shownRange || shownRange.to === "options");
  const rangeName = (r: SummaryRange) => `+${r.from} → ${r.to === "options" ? "Options" : `+${r.to}`}`;
  const refineZeny = showRefinePart ? zenyFor(spent) : 0;
  const optZeny = showOptionPart ? optionZeny(opt.run, opt.money) : 0;
  const runZeny = refineZeny + optZeny;
  const reached = phase === "done";
  const optUnpriced = optionsLive
    ? [...(Number.isNaN(opt.money.materialZeny) ? [opt.priced.name] : []), ...(Number.isNaN(opt.money.medalZeny) && !bp ? [MEDAL_NAME] : [])]
    : [];

  const noteOf = (r: AttemptResult) => {
    if (!r.kind) {
      if (r.success) return `+${r.from} → +${r.to} · Medal ${r.medals}`;
      if (r.fail === "protected") return `Furnace กันไว้ที่ +${r.from} · ใช้ ${r.furnaces}`;
      return r.to === r.from ? `พลาดที่ +${r.from} · ไม่ต่ำกว่า +${r.from}` : `Downgrade +${r.from} → +${r.to}`;
    }
    const name = materialName(r.kind, equipment);
    if (r.success) return `+${r.from} → +${r.to} · ${name}`;
    if (r.fail === "break") return `Break ที่ +${r.from} · ${name}`;
    if (r.fail === "protected") return `BSB กันไว้ที่ +${r.from} · ใช้ BSB ${r.blessings}`;
    return `Downgrade +${r.from} → +${r.to} · ${name}`;
  };

  /** Starts the run again; the options part from `optLadder` and `held` when their plan has just changed. */
  const reset = (level = start, optLadder?: OptionLadder, held?: OptionNow) => {
    stop.current = true;
    generation.current++;
    live.current = startRun(level);
    setRun(live.current);
    opt.resetWith(optLadder, held);
    setLog([]);
    stage.current?.clear();
  };

  const resultOf = (r: AttemptResult) => r.fail ?? "success";
  const refineOnce = (level: number) => (bp ? bpAttempt(bpSetup, level) : attempt(setup, level));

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
    if (phaseOf(live.current, opt.live.current) === "done") return;
    stop.current = false;
    skipNow.current = skip;
    setBusy(true);
    const gen = generation.current;
    const mine = () => gen === generation.current;
    const halted = () => stop.current || !mine();
    let current = live.current;
    let optCurrent = opt.live.current;
    const keep = () => {
      if (!mine()) return;
      live.current = current;
      setRun(current);
      opt.keep(optCurrent);
    };
    let n = current.attempts + optCurrent.attempts;
    /** One attempt of whichever part the run is in: what to log and show. */
    const once = (): { entry: LogEntry; result: Result; note: string; success: boolean } => {
      if (phaseOf(current, optCurrent) === "refine") {
        const r = refineOnce(current.level);
        current = addTo(current, r);
        return { entry: { part: "refine", ...r, n: ++n }, result: resultOf(r), note: noteOf(r), success: r.success };
      }
      const { r, next } = opt.step(optCurrent);
      optCurrent = next;
      return { entry: { part: "option", ...r, n: ++n }, result: opt.resultOf(r), note: opt.noteOf(r, next.held), success: r.success };
    };
    const finished = () => phaseOf(current, optCurrent) === "done";

    if (!skip) {
      const { swing, hold, rest } = TIMING[speed];
      for (;;) {
        await (stage.current?.strike(swing) ?? Promise.resolve());
        if (halted() || skipNow.current) break;
        play("strike");
        // The blow is held a moment before the outcome shows, so the strike pose is seen.
        await sleep(hold);
        if (halted() || skipNow.current) break;
        const step = once();
        keep();
        setLog((old) => [step.entry, ...old].slice(0, LOG_SIZE));
        const done = finished();
        stage.current?.show({ result: step.result, done, note: step.note }, speed === "fast" ? 140 : 280);
        if (speed === "normal" || done) play(step.success ? "success" : "fail");
        if (done || !auto) break;
        await sleep(swing * (1 - 0.72) + rest);
        if (halted()) break;
      }
    }

    if (skipNow.current && !halted() && !finished()) {
      const batch: LogEntry[] = [];
      let last: ReturnType<typeof once> | null = null;
      do {
        for (let i = 0; i < CHUNK && !finished(); i++) {
          last = once();
          batch.push(last.entry);
          if (batch.length > LOG_SIZE) batch.shift();
        }
        keep();
        await nextFrame();
      } while (!halted() && !finished());
      if (mine()) setLog((old) => [...batch.reverse(), ...old].slice(0, LOG_SIZE));
      if (last && mine()) {
        const done = finished();
        stage.current?.show({ result: last.result, done, note: last.note }, 280);
        if (done) play("success");
      }
    }
    skipNow.current = false;
    setBusy(false);
  };

  // Setup ----------------------------------------------------------------------------------------------------------

  /** The lowest target the plan allows from `from`: the same level only when BP options follow (refining nothing). */
  const lowestTarget = (from: number, options = optionsOn) =>
    options && from >= opt.set.needs.refine ? from : Math.min(from + 1, MAX_LEVEL);
  /** Refining nothing is only a plan when the options follow: without them, the plan refines at least one level. */
  const refineSomething = () => {
    if (start >= MAX_LEVEL) {
      setStart(MAX_LEVEL - 1);
      reset(MAX_LEVEL - 1);
    } else {
      setTarget(start + 1);
      reset();
    }
  };
  const chooseBpType = (next: BpType) => {
    setBpTypeId(next);
    const set = bpType(next).options;
    if (set) {
      // The options start again on the new set's ladder (another sixth option, another material).
      const { ladder, held } = opt.chooseSet(set);
      reset(start, ladder, held);
    } else if (optionsOn && target <= start) refineSomething();
    else reset();
  };
  const switchOptions = (on: boolean) => {
    opt.setEnabled(on);
    if (!on && target <= start) refineSomething();
    else reset();
  };
  const chooseEquipment = (next: Equipment) => {
    setEquipment(next);
    reset();
  };
  const chooseStart = (next: number) => {
    setStart(next);
    if (target < lowestTarget(next)) setTarget(lowestTarget(next));
    reset(next);
  };
  const saveFee = (value: number) => {
    const next = { ...fees, [equipment]: value };
    setFees(next);
    localStorage.setItem(FEES_KEY, JSON.stringify(next));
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
  const nowRate =
    run.level >= target ? null : bp ? bpRateAt(bpSetup, run.level) : successRate(equipment, kindAt(plan, run.level), run.level, eventOn);
  const nowBlessings = run.level >= target || bp ? 0 : blessingsAt(setup, run.level);
  const nowFurnaces = run.level >= target || !bp ? 0 : bpFurnacesAt(bpSetup, run.level);
  const nowHammer = run.level < target && bp && bpHammersAt(bpSetup, run.level) > 0;
  const optNow = phase === "option" ? optionNow(opt) : null;

  const equipmentName = bp ? bpKind.name : (EQUIPMENT.find((e) => e.id === equipment)?.name ?? "");
  // A Fail can only Break or Downgrade where no Blessing covers the level.
  const unblessed = levels(start, target - 1).filter((l) => blessingsAt(setup, l) === 0);
  const breaksUsed = (!bp && unblessed.some((l) => FAIL_OF[kindAt(plan, l)] === "break")) || run.breaks > 0;
  const downgradesUsed = bp || unblessed.some((l) => FAIL_OF[kindAt(plan, l)] === "downgrade") || run.downgrades > 0;
  const protectedUsed = blessingUsed || furnaceUsed || run.protected > 0;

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

  /** The forge shows the options once refining is over (the plan's second part). */
  const showOptions = optionsLive && phase !== "refine";
  const chipText = phase === "refine" ? undefined : showOptions ? opt.chipOf(opt.run) : `+${run.level}`;
  const goLabel = reached
    ? optionsLive
      ? "ครบแผนแล้ว"
      : `ถึง +${target} แล้ว`
    : phase === "option"
      ? auto
        ? "ทำ Options จนครบ"
        : "ทำ Options 1 ครั้ง"
      : auto
        ? optionsLive
          ? `ตีถึง +${target} แล้วทำ Options`
          : `ตีจนถึง +${target}`
        : "ตี 1 ครั้ง";
  const optMisses = missesPossible(opt);
  /** Attempts of the whole run: refining, then the options. */
  const allAttempts = run.attempts + (optionsLive ? opt.run.attempts : 0);
  const optAvgZeny = optionsLive ? optionZeny(opt.avg, opt.money) : 0;
  const leftOut = [...new Set([...unpriced, ...optUnpriced])];

  return (
    <>
      {/* The forge: the smith, the run as it stands, the level ladder and the controls, all on one dark stage */}
      <section aria-label="ตีบวก" className="overflow-hidden rounded-box bg-[#140a07] text-stone-100 shadow-lg ring-1 ring-black/20">
        {/* On a phone the run's numbers sit in a strip above the smith; on a wider stage they float in its corner. */}
        <div className="relative flex flex-col">
          <SmithStage
            control={stage}
            level={phase === "refine" ? run.level : reached ? 1 : 0}
            target={phase === "refine" ? target : 1}
            smith={bp ? "elder" : "young"}
            chipText={chipText}
            chipIcon={showOptions ? opt.chipIconOf(opt.run) : undefined}
            words={showOptions ? { protected: "Reroll" } : undefined}
          />

          <div className="order-first flex items-center justify-between gap-3 bg-black/40 px-3 py-2 sm:absolute sm:left-5 sm:top-5 sm:order-none sm:block sm:max-w-[19rem] sm:rounded-xl sm:bg-black/55 sm:px-4 sm:py-3">
            <div>
              <p className="text-xs text-stone-300 sm:text-sm">
                {equipmentName}
                {showOptions && ` +${run.level} · Options`}
              </p>
              {showOptions ? (
                <p className="text-lg font-bold leading-tight sm:text-2xl">ใส่ถึงช่อง {opt.plan.through}</p>
              ) : (
                <p className="text-xl font-bold tabular-nums leading-tight sm:text-3xl">
                  +{start} <span className="text-amber-300/80">→</span> +{target}
                </p>
              )}
              {showOptions && (
                <ul className="mt-1 hidden text-xs leading-snug text-stone-300 sm:block">
                  {goalText(opt.plan, opt.set)
                    .split(" · ")
                    .map((g) => (
                      <li key={g}>{g}</li>
                    ))}
                </ul>
              )}
              <p className={`mt-1 hidden items-center gap-1 text-xs text-stone-300 ${showOptions || bp ? "" : "sm:flex"}`}>
                {bp && (
                  // eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon
                  <img src={itemPicture(MEDAL_ID)} alt={MEDAL_NAME} title={MEDAL_NAME} className="h-5 w-5 [image-rendering:pixelated]" />
                )}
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
                {!bp && eventOn && <span className="ml-1 rounded bg-amber-400/20 px-1.5 text-amber-200">Event</span>}
              </p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-2 sm:mt-2" aria-live="polite">
                {showOptions ? (
                  optNow ? (
                    <>
                      <span className="text-xs text-stone-300 sm:text-sm">{optNow.text}</span>
                      <span className="text-lg font-bold tabular-nums text-amber-300 sm:text-3xl">{percent(optNow.rate)}</span>
                    </>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-300 sm:text-sm">ครบตามแผนแล้ว</span>
                  )
                ) : nowRate === null ? (
                  <span className="text-xs font-semibold text-emerald-300 sm:text-sm">ถึงเป้าแล้ว</span>
                ) : (
                  <>
                    <span className="text-xs text-stone-300 sm:text-sm">โอกาสขึ้น +{run.level + 1}</span>
                    <span className="text-lg font-bold tabular-nums text-amber-300 sm:text-3xl">{percent(nowRate)}</span>
                    {nowBlessings > 0 && <span className="rounded bg-sky-400/20 px-1.5 text-xs text-sky-200">BSB ×{nowBlessings}</span>}
                    {nowFurnaces > 0 && <span className="rounded bg-sky-400/20 px-1.5 text-xs text-sky-200">Furnace ×{nowFurnaces}</span>}
                    {nowHammer && <span className="rounded bg-emerald-400/20 px-1.5 text-xs text-emerald-200">Hammer</span>}
                  </>
                )}
              </p>
            </div>
            {showOptions ? (
              <dl className="flex gap-3 text-xs tabular-nums sm:mt-2 sm:gap-4 sm:text-sm">
                <HudStat label="ทำ" value={count(opt.run.attempts)} />
                <HudStat label="สำเร็จ" value={count(opt.run.successes)} tone="text-emerald-300" />
                {optMisses && <HudStat label="ไม่ตรง" value={count(opt.run.misses)} tone="text-sky-300" />}
                <HudStat label="Down" value={count(opt.run.downgrades)} tone="text-amber-300" />
              </dl>
            ) : (
              <dl className="flex gap-3 text-xs tabular-nums sm:mt-2 sm:gap-4 sm:text-sm">
                <HudStat label="ตี" value={count(run.attempts)} />
                <HudStat label="สำเร็จ" value={count(run.successes)} tone="text-emerald-300" />
                {breaksUsed && <HudStat label="Break" value={count(run.breaks)} tone="text-red-300" />}
                {downgradesUsed && <HudStat label="Down" value={count(run.downgrades)} tone="text-amber-300" />}
                {protectedUsed && <HudStat label="กันไว้" value={count(run.protected)} tone="text-sky-300" />}
              </dl>
            )}
          </div>
        </div>

        {/* The run's route along the forge's foot: the levels, then (BP options) the slots; one row on a wide screen */}
        <div>
          {start < target && <LevelLadder start={start} target={target} level={run.level} stage={optionsLive ? "ตีบวก" : undefined} />}
          {optionsLive && <SlotLadder opt={opt} working={phase === "option"} />}
        </div>

        <ForgeControls
          busy={busy}
          reached={reached}
          goLabel={goLabel}
          onGo={() => go()}
          onSkip={() => go(true)}
          onStop={() => (stop.current = true)}
          onReset={() => reset()}
          auto={auto}
          onAuto={setAuto}
          speed={speed}
          onSpeed={setSpeed}
          soundOn={soundOn}
          onSound={switchSound}
        />
      </section>

      <ModeTabs value={mode} onChange={onTool} disabled={busy} />

      {/* The BP type: each one is refined on the same table; only Zodiac Manteau and Zodiac Boots go on to BP options. */}
      {bp && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-box border border-base-300 bg-base-100 px-4 py-3">
          <span className="text-sm font-semibold">ชนิดอุปกรณ์ BP</span>
          <BpTypePicker value={bpTypeId} onChange={chooseBpType} disabled={busy} />
          <p className="basis-full text-xs text-base-content/70 sm:basis-auto sm:flex-1">
            ตีที่ Berlin Blacksmith ด้วย {MEDAL_NAME} กับ Zeny · พลาดลด 1 ขั้น ไม่แตก ไม่ต่ำกว่า{" "}
            <b className="text-base-content">{bpKind.table.floors.map((f) => `+${f}`).join(", ")}</b> · ใช้ {FURNACE_NAME} กับ {HAMMER_NAME} แทนใบการันตีและ BSB
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* The plan: equipment, levels, materials, the Blessing and prices */}
        <fieldset disabled={busy} className="min-w-0 space-y-6 rounded-box border border-base-300 bg-base-100 p-4 sm:p-6">
          <legend className="sr-only">แผนตีบวก</legend>
          <h2 className="text-xl font-bold">แผนตีบวก</h2>

          {/* The refine event leads the plan: it changes every chance below. Lit gold while on, a dashed outline while off. */}
          {!bp && (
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
          )}

          {!bp && (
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
          )}

          <Step n={bp ? 1 : 2} title="ขั้นที่จะตี">
            <div className="flex items-end gap-2">
              <label className="form-control flex-1">
                <span className="mb-1 text-xs text-base-content/70">ตอนนี้</span>
                <select className="select select-bordered w-full" value={start} onChange={(e) => chooseStart(Number(e.target.value))}>
                  {levels(0, optionsOn ? MAX_LEVEL : MAX_LEVEL - 1).map((l) => (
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
                  {levels(lowestTarget(start), MAX_LEVEL).map((l) => (
                    <option key={l} value={l}>
                      +{l}
                      {l === start ? " (ไม่ตี ทำ Options เลย)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {bp && (
              <>
                <p className="mt-2 text-xs text-base-content/70">
                  ต้องมี Level BP:{" "}
                  {bpKind.table.bpLevels
                    .map((b, i, all) => `${i === 0 ? `ตีถึง +${b.upTo}` : `+${all[i - 1].upTo + 1} ถึง +${b.upTo}`} ใช้ ${b.level} ขึ้นไป`)
                    .join(" · ")}
                </p>
              </>
            )}
          </Step>

          {!bp && (
            <>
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
                <ItemSwitch
                  picture={itemPicture(BLESSING_ID, true)}
                  name={BLESSING_NAME}
                  on={blessingOn}
                  onOn={setBlessingOn}
                  from={blessingFrom}
                  onFrom={setBlessingFrom}
                  fromLevels={levels(BLESSING_MIN, BLESSING_MAX)}
                  note={`ตีพลาดแล้วไม่แตก ไม่ลดขั้น ใช้ได้ตอนตีจาก +${BLESSING_MIN} ถึง +${BLESSING_MAX}`}
                  spends={levels(BLESSING_MIN, BLESSING_MAX).map((l) => ({ level: l, text: `×${blessingCost(l)}` }))}
                  warning={blessingUsed ? undefined : `ช่วง +${start} → +${target} ไม่มีขั้นที่ใช้ BSB ได้`}
                />

                <OddsLadder
                  rows={levels(start, target - 1).map((l) => {
                    const kind = kindAt(plan, l);
                    return {
                      to: l + 1,
                      rate: successRate(equipment, kind, l, eventOn),
                      material: materialName(kind, equipment),
                      extras: blessingsAt(setup, l) > 0 ? [`BSB ×${blessingsAt(setup, l)}`] : [],
                    };
                  })}
                  showMaterial={plan.length > 1}
                />
              </Step>
            </>
          )}

          {bp && (
            <Step n={2} title="กันตกและเพิ่มโอกาส">
              {start < target ? (
                <BpStepPicker
                  table={bpKind.table}
                  steps={levels(start, target - 1)}
                  furnaceSteps={furnaceSteps}
                  hammerSteps={hammerSteps}
                  onChange={(f, h) => {
                    setFurnaceSteps(f);
                    setHammerSteps(h);
                    reset();
                  }}
                />
              ) : (
                <p className="text-sm text-base-content/60">แผนนี้ไม่ได้ตีบวก ทำ Options อย่างเดียว</p>
              )}
            </Step>
          )}

          {bp && bpKind.options !== null && <OptionPlanFields opt={opt} n={3} refineTarget={target} onEnabled={switchOptions} />}

          <Step n={bp ? (bpKind.options ? 4 : 3) : 5} title="ราคา">
            <div className="space-y-2">
              <label className="mb-3 flex items-center gap-2 rounded-box bg-base-200 px-3 py-2">
                <span className="min-w-0 flex-1 text-sm font-semibold">เรท บาท / 1M Zeny</span>
                <MoneyInput id={`baht-rate-${mode}`} value={rate} decimals={2} onChange={saveRate} />
                <span className="w-16 text-sm text-base-content/60">บาท</span>
              </label>
              {[
                ...(bp ? [{ name: MEDAL_NAME, icon: itemPicture(MEDAL_ID) }] : []),
                ...(furnaceUsed ? [{ name: FURNACE_NAME, icon: itemPicture(FURNACE_ID) }] : []),
                ...(hammerUsed ? [{ name: HAMMER_NAME, icon: itemPicture(HAMMER_ID) }] : []),
                ...(optionsLive ? [{ name: opt.priced.name, icon: itemPicture(opt.priced.item) }] : []),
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
              {bp ? (
                <p className="flex items-center gap-2 text-sm">
                  <span className="w-6 shrink-0" />
                  <span className="flex-1">ค่าตี / ครั้ง</span>
                  <span className="text-base-content/70 tabular-nums">
                    ตามตาราง {count(Math.min(...bpKind.table.steps.map((s) => s.zeny)))} –{" "}
                    {count(Math.max(...bpKind.table.steps.map((s) => s.zeny)))} z
                  </span>
                </p>
              ) : (
                <PriceField label="ค่าตี / ครั้ง" value={fee} onChange={saveFee} unit="zeny" />
              )}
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
              {optionsLive && ` · Options ถึงช่อง ${opt.plan.through}`}
              <span
                className={`badge badge-sm ${allAttempts === 0 ? "badge-ghost" : reached ? "badge-success" : "badge-warning"} whitespace-nowrap`}
              >
                {allAttempts === 0
                  ? "ยังไม่ได้ตี"
                  : reached
                    ? optionsLive
                      ? "ครบแผนแล้ว"
                      : "ถึงเป้าแล้ว"
                    : phase === "option"
                      ? "กำลังทำ Options"
                      : `อยู่ที่ +${run.level}`}
              </span>
            </p>
          </div>

          {bp && start < target && <RangePicker range={shownRange} start={start} target={target} options={optionsLive} onChange={setRange} />}

          {/* The whole sum, the number the player came for (or the Summary range's) */}
          <div className="mt-4 rounded-box bg-primary/10 px-4 py-4 sm:px-5">
            <p className="text-sm text-base-content/70">{shownRange ? `รวมช่วง ${rangeName(shownRange)}` : "รวมทั้งหมด"}</p>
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
                <button type="button" className="link link-primary text-sm" onClick={() => focusRate(`baht-rate-${mode}`)}>
                  ใส่เรท บาท/M เพื่อดูเป็นบาท
                </button>
              )}
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-base-content/60">
              {allAttempts === 0 ? "กดตีบนเตาด้านบน แล้วจะนับให้ตรงนี้" : `${count(runZeny)} z`}
            </p>
            {shownRange && allAttempts > 0 && rangeState !== "done" && (
              <p className="mt-1 text-xs text-warning">
                {rangeState === "before"
                  ? `ยังไม่ถึง +${shownRange.from} จึงยังไม่มีอะไรในช่วงนี้`
                  : shownRange.to === "options"
                    ? "ยังไม่ครบ Options นับเท่าที่ใช้ไปถึงตอนนี้"
                    : `ยังไม่ถึง +${shownRange.to} นับเท่าที่ใช้ไปถึงตอนนี้`}
              </p>
            )}
          </div>

          {/* Each thing spent: how many, and what it cost; with BP options, refining and the options apart */}
          {showRefinePart && (
            <>
            {showOptionPart && <PartHead title="ตีบวก" zeny={refineZeny} />}
            <ul className="mt-3 divide-y divide-base-200">
              {priced.map((p) => {
                const n = (p.shown ?? p.of)(spent);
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
                        `${millions(p.of(spent) * p.each)} M`
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums text-base-content/70">
              <span>
                สำเร็จ <b className="text-success">{count(spent.successes)}</b>
              </span>
              {breaksUsed && (
                <span>
                  Break <b className="text-error">{count(spent.breaks)}</b>
                </span>
              )}
              {downgradesUsed && (
                <span>
                  Downgrade <b className="text-warning">{count(spent.downgrades)}</b>
                </span>
              )}
              {protectedUsed && (
                <span>
                  Protected <b className="text-info">{count(spent.protected)}</b>
                </span>
              )}
            </p>
            </>
          )}
          {showOptionPart && (
            <>
              {showRefinePart && <PartHead title="Options" zeny={optZeny} />}
              <div className="mt-1">
                <OptionSpent opt={opt} />
              </div>
            </>
          )}
          {leftOut.length > 0 && <p className="mt-2 text-xs text-warning">ยังไม่รวม {leftOut.join(", ")} เพราะราคาเป็นบาทแต่ยังไม่มีเรท บาท/M</p>}

          {/* The estimate: worked out from the chances, never a result; drawn apart (dashed, muted, every number "~") */}
          <div className="mt-6 rounded-box border-2 border-dashed border-base-300 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge-outline badge-sm gap-1 whitespace-nowrap text-base-content/70">
                <Calculator className="h-3 w-3" aria-hidden /> คาดการณ์
              </span>
              <h3 className="font-semibold">ระบบคาดว่าควรเตรียม</h3>
            </div>
            <p className="mt-1 text-xs text-base-content/60">คำนวณจากโอกาสสำเร็จของแผนนี้ ไม่ใช่ผลที่จะเกิดจริง ตีจริงอาจใช้มากหรือน้อยกว่านี้</p>

            {optionsLive && <h4 className="mt-3 text-sm font-semibold text-base-content/80">ตีบวก</h4>}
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
              {protectedUsed && (
                <div>
                  <dt className="text-xs text-base-content/60">เฉลี่ย Protected</dt>
                  <dd>
                    <Approx />
                    {average(avg.protected)} ครั้ง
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
                <dt className="text-xs text-base-content/60">{optionsLive ? "เฉลี่ยตีบวก" : "เฉลี่ยรวม"}</dt>
                <dd>
                  <Approx />
                  {millions(avgZeny)} M
                  {rate > 0 && !optionsLive && (
                    <span className="text-base-content/60">
                      {" "}
                      · <Approx />
                      {baht((avgZeny / MILLION) * rate)} บาท
                    </span>
                  )}
                </dd>
              </div>
            </dl>
            {optionsLive && (
              <>
                <h4 className="mt-4 border-t border-base-200 pt-3 text-sm font-semibold text-base-content/80">
                  Options <span className="font-normal text-base-content/60">(สุ่ม Option ถือว่าออกเท่ากันทุกแบบ)</span>
                </h4>
                <div className="mt-2">
                  <OptionEstimate opt={opt} />
                </div>
                <p className="mt-4 flex flex-wrap items-baseline gap-x-2 border-t border-base-200 pt-3 tabular-nums">
                  <span className="text-sm text-base-content/70">เฉลี่ยรวมทั้งแผน</span>
                  <b className="text-lg">
                    <Approx />
                    {millions(avgZeny + optAvgZeny)} M
                  </b>
                  {rate > 0 && (
                    <span className="text-sm text-base-content/60">
                      · <Approx />
                      {baht(((avgZeny + optAvgZeny) / MILLION) * rate)} บาท
                    </span>
                  )}
                </p>
              </>
            )}
          </div>

          <p className="mt-3 text-xs text-base-content/60">
            {bp
              ? `พลาดแล้วลด 1 ขั้น แต่ไม่ต่ำกว่า ${bpKind.table.floors.map((f) => `+${f}`).join(", ")} · ค่าตีตามตารางของกิจกรรม`
              : "Break นับไว้แล้วตีต่อที่ขั้นเดิม ไม่คิดราคาอุปกรณ์ที่แตก"}{" "}
            {optionsLive && `· Options อัปไม่ผ่านลด 1 Lv ${opt.set.traded ? `· Enchant Stone คิดเป็น ${opt.priced.name} ชิ้นละ ${opt.priced.per} ` : ""}`}· ราคาที่เป็นบาทแปลงด้วยเรท
            บาท/M
          </p>

          <details className="group mt-5 rounded-box bg-base-200">
            <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold">
              บันทึกการตี{" "}
              <span className="font-normal text-base-content/60">
                ({whole.format(allAttempts)} ครั้ง
                {allAttempts > LOG_SIZE ? `, แสดง ${LOG_SIZE} ครั้งล่าสุด` : ""})
              </span>
            </summary>
            {log.length === 0 ? (
              <p className="px-4 pb-4 text-sm text-base-content/60">ยังไม่ได้ตี กดปุ่มตีในเตาด้านบนเพื่อเริ่ม</p>
            ) : (
              <ol className="max-h-64 space-y-1 overflow-y-auto px-4 pb-4 text-sm tabular-nums" aria-label="บันทึกการตี">
                {log.map((e) =>
                  e.part === "option" ? (
                    <li key={e.n} className="flex items-center gap-3">
                      <span className="w-12 shrink-0 text-right text-xs text-base-content/50">#{whole.format(e.n)}</span>
                      <span
                        className={`w-40 shrink-0 font-semibold ${e.success ? "text-success" : e.step.act === "roll" ? "text-info" : "text-warning"}`}
                      >
                        {e.step.act === "roll"
                          ? e.rolled === null
                            ? `ช่อง ${e.step.slot} สุ่มไม่สำเร็จ`
                            : `ช่อง ${e.step.slot} ได้ ${optionName(e.rolled, 1)}`
                          : e.success
                            ? `ช่อง ${e.step.slot} ขึ้น Lv${e.step.level + 1}`
                            : `ช่อง ${e.step.slot} Lv${e.step.level} ไม่ผ่าน`}
                      </span>
                      {/* eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon */}
                      <img src={itemPicture(opt.priced.item)} alt="" className="h-5 w-5 shrink-0 [image-rendering:pixelated]" />
                      <span className="truncate text-xs text-base-content/60">
                        {opt.priced.name} ×{e.material * opt.priced.per} · Medal ×{e.medals}
                        {e.reset > 0 && ` · Reset ${millions(e.reset)}M`}
                      </span>
                    </li>
                  ) : (
                    <li key={e.n} className="flex items-center gap-3">
                      <span className="w-12 shrink-0 text-right text-xs text-base-content/50">#{whole.format(e.n)}</span>
                      <span className={`w-40 shrink-0 font-semibold ${LOG_TONE[resultOf(e)]}`}>
                        {e.success
                          ? `+${e.from} → +${e.to} สำเร็จ`
                          : e.fail === "break"
                            ? `+${e.from} Break`
                            : e.fail === "protected"
                              ? `+${e.from} Protected`
                              : e.to === e.from
                                ? `+${e.from} พลาด ไม่ลดขั้น`
                                : `+${e.from} → +${e.to} Downgrade`}
                      </span>
                      {/* eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon */}
                      <img
                        src={itemPicture(e.kind ? materialId(e.kind, equipment) : MEDAL_ID)}
                        alt=""
                        className="h-5 w-5 shrink-0 [image-rendering:pixelated]"
                      />
                      <span className="truncate text-xs text-base-content/60">
                        {e.kind ? materialName(e.kind, equipment) : `Medal ×${e.medals}`}
                        {e.blessings > 0 && ` + BSB ×${e.blessings}`}
                        {e.furnaces > 0 && ` + Furnace ×${e.furnaces}`}
                        {e.hammers > 0 && " + Hammer"}
                      </span>
                    </li>
                  ),
                )}
              </ol>
            )}
          </details>
        </section>
      </div>

      {optionsLive ? (
        // One Forge log for the BP run: refining, then the options
        <ChartPanel label="บันทึกเตา ตีบวกและ Options">
          {start < target && (
            <LevelChart
              embedded
              rows={chartRows}
              shown={chartShown}
              names={{ protected: "Protected (Furnace)" }}
              current={allAttempts > 0 && phase === "refine" ? run.level : null}
            />
          )}
          <LevelChart
            embedded
            rows={optionChartRows(opt)}
            shown={["success", ...(optMisses ? (["protected"] as const) : []), "downgrade"]}
            title="ทำ Options แต่ละจังหวะกี่ครั้ง"
            names={{ protected: "ได้ Option อื่น", downgrade: "ลด 1 Lv" }}
            labelOf={(i) => stepLabel(opt.ladder, i)}
            current={phase === "option" ? opt.run.pos : null}
          />
        </ChartPanel>
      ) : (
        <LevelChart
          rows={chartRows}
          shown={chartShown}
          names={bp ? { protected: "Protected (Furnace)" } : undefined}
          current={allAttempts > 0 && phase === "refine" ? run.level : null}
        />
      )}
    </>
  );
}

/**
 * The Summary range: the whole run ("ทั้งหมด"), or from one Refine level to a higher one, or to the end of the BP
 * options. The end list starts above the chosen start; a start at the target can only end with the options.
 */
function RangePicker({
  range,
  start,
  target,
  options,
  onChange,
}: {
  range: SummaryRange | null;
  start: number;
  target: number;
  options: boolean;
  onChange: (range: SummaryRange | null) => void;
}) {
  const froms = levels(start, options ? target : target - 1);
  const tos = range ? levels(range.from + 1, target) : [];
  const chooseFrom = (value: string) => {
    if (value === "") return onChange(null);
    const from = Number(value);
    const keep = range && (range.to === "options" || range.to > from) ? range.to : null;
    onChange({ from, to: from >= target ? "options" : (keep ?? target) });
  };
  const select = "select select-bordered select-sm w-28";
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
      <span className="text-base-content/70">ช่วงที่ดู</span>
      <select aria-label="ช่วงที่ดู ตั้งแต่" className={select} value={range ? range.from : ""} onChange={(e) => chooseFrom(e.target.value)}>
        <option value="">ทั้งหมด</option>
        {froms.map((l) => (
          <option key={l} value={l}>
            +{l}
          </option>
        ))}
      </select>
      {range && (
        <>
          <span aria-hidden>→</span>
          <select
            aria-label="ช่วงที่ดู ถึง"
            className={select}
            value={range.to}
            onChange={(e) => onChange({ from: range.from, to: e.target.value === "options" ? "options" : Number(e.target.value) })}
          >
            {tos.map((l) => (
              <option key={l} value={l}>
                +{l}
              </option>
            ))}
            {options && <option value="options">Options</option>}
          </select>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(null)}>
            <X className="h-4 w-4" aria-hidden /> ดูทั้งหมด
          </button>
        </>
      )}
    </div>
  );
}

/** The heading of one part of the summary (refining, or the options) with what it cost. */
function PartHead({ title, zeny }: { title: string; zeny: number }) {
  return (
    <h3 className="mt-5 flex items-baseline justify-between border-b border-base-300 pb-1.5">
      <span className="font-semibold">{title}</span>
      <span className="tabular-nums text-sm text-base-content/70">
        <b className="text-base text-base-content">{millions(zeny)}</b> M
      </span>
    </h3>
  );
}

const LOG_TONE: Record<"success" | FailKind, string> = {
  success: "text-success",
  break: "text-error",
  downgrade: "text-warning",
  protected: "text-info",
};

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

/** The levels from the start to the target along the foot of the forge: climbed, current and still ahead. */
function LevelLadder({ start, target, level, stage }: { start: number; target: number; level: number; stage?: string }) {
  const low = Math.min(start, level);
  return (
    <div className="flex items-center gap-3 bg-black/20 px-3 py-2.5 sm:px-5">
      {stage && <StageTag>{stage}</StageTag>}
      <ol className="flex min-w-0 flex-1 gap-1 sm:gap-1.5" aria-label={`ขั้นปัจจุบัน +${level} จากเป้า +${target}`}>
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
    </div>
  );
}
