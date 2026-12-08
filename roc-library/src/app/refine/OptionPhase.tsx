"use client";

/* BP options (GLOSSARY: BP option, Option slot, Option roll, Option upgrade, Special option, Option reset, Enchant
   Stone) as the second part of a BP run: once the shoes reach the Refine target, the same run carries on with the
   options. Its plan, its summary and its estimate are kept apart from refining's. Enchant Stones are counted and priced
   as the Oridecon or Elunium they are traded from. */

import { Check, Info } from "lucide-react";
import { useRef, useState } from "react";
import {
  MAX_OPTION_LEVEL,
  OPTION_KINDS,
  OPTION_NEEDS,
  RESET_ZENY,
  SPECIAL_EFFECTS,
  SPECIAL_ICON,
  SPECIAL_NAME,
  STONE_ORES,
  STONE_TRADE,
  optionIconId,
  optionName,
  optionTitle,
  type OptionKind,
  type OptionSlot,
  type RolledSlot,
  type StoneOre,
} from "@/data/bpOptions";
import { MEDAL_ID, MEDAL_NAME, itemPicture } from "@/data/refineRates";
import {
  emptyNow,
  optionAttempt,
  optionAverage,
  optionLadder,
  optionStock,
  targetsOf,
  type OptionAttempt,
  type OptionLadder,
  type OptionNow,
  type OptionPlan,
  type SlotGoal,
  type SlotNow,
} from "@/utils/bpOptionSim";
import type { LevelRow, RowLabel } from "./components/LevelChart";
import { Approx, ItemFrame, OddsLadder, StageTag, Step, average, count, millions } from "./components/parts";
import type { Result } from "./components/SmithStage";

/** Each step's outcomes this run: a success, a failed upgrade (one level down), a roll that gave another option. */
interface StepOutcomes {
  success: number;
  downgrade: number;
  miss: number;
}

export interface OptionRun {
  /** The step the plan is at (steps.length: done). */
  pos: number;
  /** What the shoes hold now. */
  held: OptionNow;
  attempts: number;
  successes: number;
  rolls: number;
  misses: number;
  resets: number;
  downgrades: number;
  stones: number;
  medals: number;
  zeny: number;
  resetZeny: number;
  perStep: StepOutcomes[];
}

const freshRun = (ladder: OptionLadder, held: OptionNow): OptionRun => ({
  pos: ladder.start,
  held,
  attempts: 0,
  successes: 0,
  rolls: 0,
  misses: 0,
  resets: 0,
  downgrades: 0,
  stones: 0,
  medals: 0,
  zeny: 0,
  resetZeny: 0,
  perStep: ladder.steps.map(() => ({ success: 0, downgrade: 0, miss: 0 })),
});

/** What the shoes hold after the attempt. */
const heldAfter = (held: OptionNow, r: OptionAttempt): OptionNow => {
  const { step } = r;
  const level = r.success ? step.level + 1 : Math.max(1, step.level - 1);
  if (step.slot === 2) return { ...held, special: level };
  const slot = step.slot as RolledSlot;
  const kind = step.act === "roll" ? r.rolled : held.rolled[slot].kind;
  return { ...held, rolled: { ...held.rolled, [slot]: { kind, level: step.act === "roll" ? 1 : level } } };
};

const addTo = (run: OptionRun, r: OptionAttempt): OptionRun => {
  const perStep = run.perStep.slice();
  const outcome: keyof StepOutcomes = r.success ? "success" : r.step.act === "roll" ? "miss" : "downgrade";
  perStep[r.from] = { ...perStep[r.from], [outcome]: perStep[r.from][outcome] + 1 };
  return {
    pos: r.to,
    held: heldAfter(run.held, r),
    attempts: run.attempts + 1,
    successes: run.successes + (r.success ? 1 : 0),
    rolls: run.rolls + (r.step.act === "roll" ? 1 : 0),
    misses: run.misses + (outcome === "miss" ? 1 : 0),
    resets: run.resets + (r.reset > 0 ? 1 : 0),
    downgrades: run.downgrades + (outcome === "downgrade" ? 1 : 0),
    stones: run.stones + r.stones,
    medals: run.medals + r.medals,
    zeny: run.zeny + r.zeny,
    resetZeny: run.resetZeny + r.reset,
    perStep,
  };
};

const kindName = (kind: OptionKind | "any" | null) => (kind === null ? "ว่าง" : kind === "any" ? "อะไรก็ได้" : optionTitle(kind));

/** A slot's option at its level, by its game name ("Attack Delay 5" is "ASPD+1"). */
const heldName = (slot: OptionSlot, held: OptionNow) => {
  if (slot === 2) return held.special > 0 ? `${SPECIAL_NAME} ${held.special}` : "ว่าง";
  const s = held.rolled[slot];
  return s.kind && s.level > 0 ? optionName(s.kind, s.level) : "ว่าง";
};

const levelOf = (slot: OptionSlot, held: OptionNow) => (slot === 2 ? held.special : held.rolled[slot].level);

/** The icon of what a slot holds now (none while empty). */
const heldIcon = (slot: OptionSlot, held: OptionNow) => {
  if (slot === 2) return held.special > 0 ? itemPicture(SPECIAL_ICON) : null;
  const s = held.rolled[slot];
  return s.kind && s.level > 0 ? itemPicture(optionIconId(s.kind, s.level)) : null;
};

/** An option's game icon (24 px), or an empty socket. */
function OptionIcon({ src, className = "h-6 w-6" }: { src: string | null; className?: string }) {
  if (!src) return <span aria-hidden className={`${className} shrink-0 rounded-full border border-dashed border-current opacity-30`} />;
  // eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon
  return <img src={src} alt="" className={`${className} shrink-0 [image-rendering:pixelated]`} />;
}

/** The six options (and "any") as buttons with their icons. */
function KindPicker({
  value,
  onChange,
  label,
}: {
  value: OptionKind | "any";
  onChange: (kind: OptionKind | "any") => void;
  label: string;
}) {
  const choices: { id: OptionKind | "any"; name: string }[] = [
    { id: "any", name: "อะไรก็ได้" },
    ...OPTION_KINDS.map((k) => ({ id: k.id, name: optionTitle(k.id) })),
  ];
  return (
    <div role="radiogroup" aria-label={label} className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
      {choices.map((c) => {
        const chosen = c.id === value;
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={chosen}
            onClick={() => onChange(c.id)}
            className={`flex min-w-0 items-center gap-1.5 rounded-lg border-2 px-2 py-1.5 text-left text-xs leading-tight transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              chosen ? "border-primary bg-primary/10 font-semibold" : "border-base-300 hover:border-primary/50"
            }`}
          >
            {c.id === "any" ? (
              <span
                aria-hidden
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-base-300 text-sm font-bold text-base-content/70"
              >
                ?
              </span>
            ) : (
              <OptionIcon src={itemPicture(optionIconId(c.id))} />
            )}
            <span className="min-w-0">{c.name}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Short and long names of a step, for the chart and the chances. */
export const stepLabel = (ladder: OptionLadder, i: number): RowLabel => {
  const step = ladder.steps[i];
  if (step.act === "roll") return { short: `${step.slot}·สุ่ม`, long: `ช่อง ${step.slot} · สุ่ม Option` };
  if (step.level === 0) return { short: `${step.slot}·Lv1`, long: `ช่อง ${step.slot} · ใส่ Lv1` };
  return { short: `${step.slot}·Lv${step.level + 1}`, long: `ช่อง ${step.slot} · Lv${step.level} → Lv${step.level + 1}` };
};

const slotDone = (s: SlotNow, wanted: OptionKind | "any", target: number) =>
  s.kind !== null && (wanted === "any" || s.kind === wanted) && s.level >= target;

/** The state the plan starts from: slots after the first one not done are taken as empty (they are filled in order). */
const usableNow = (plan: OptionPlan, now: OptionNow): OptionNow => {
  const out = emptyNow();
  for (const { slot, target } of targetsOf(plan)) {
    if (slot === 2) {
      out.special = now.special;
      break;
    }
    out.rolled[slot] = now.rolled[slot];
    if (!slotDone(now.rolled[slot], plan.goals[slot].kind, target)) break;
  }
  return out;
};

/** The estimate of recent plans, kept between renders (the Stock to prepare is the heavy part). */
const stockCache = new Map<string, OptionStock>();
interface OptionStock {
  stones: [number | null, number | null];
  medals: [number | null, number | null];
}
const remembered = (key: string, work: () => OptionStock) => {
  let value = stockCache.get(key);
  if (!value) {
    value = work();
    stockCache.set(key, value);
    if (stockCache.size > 8) stockCache.delete(stockCache.keys().next().value!);
  }
  return value;
};

const levels = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const INITIAL_PLAN: OptionPlan = {
  through: 4,
  goals: { 4: { kind: "any", level: 5 }, 3: { kind: "any", level: 5 } },
  special: 5,
};

/** Money of the options part, from the ore and Medal prices (Zeny of steps and resets is fixed by the table). */
export interface OptionMoney {
  oreZeny: number;
  medalZeny: number;
}

/**
 * The options part of a BP plan: its plan, the run so far and what it takes. `onChange` is called with the new ladder
 * and starting state whenever the plan changes, so the whole run can start again.
 */
export function useOptionPhase(zenyOf: (name: string) => number, onChange: (ladder: OptionLadder, held: OptionNow) => void) {
  const [enabled, setEnabled] = useState(true);
  const [plan, setPlan] = useState<OptionPlan>(INITIAL_PLAN);
  const [now, setNow] = useState<OptionNow>(emptyNow);
  const [oreId, setOreId] = useState<StoneOre>("ori");
  const [run, setRun] = useState<OptionRun>(() => freshRun(optionLadder(INITIAL_PLAN, emptyNow()), emptyNow()));
  /** The run as it stands, for the loop that drives it (state is read once per render). */
  const live = useRef(run);

  const start = usableNow(plan, now);
  const ladder = optionLadder(plan, start);
  const total = ladder.steps.length;
  const startStep = ladder.steps[ladder.start];
  const startHolds = startStep?.act === "roll" && start.rolled[startStep.slot as RolledSlot].kind !== null;
  const avg = optionAverage(ladder, startHolds);
  const stock = remembered(JSON.stringify([plan, start]), () => ({
    stones: [optionStock(ladder, "stones", 0.5), optionStock(ladder, "stones", 0.9)],
    medals: [optionStock(ladder, "medals", 0.5), optionStock(ladder, "medals", 0.9)],
  }));
  const ore = STONE_ORES.find((o) => o.id === oreId)!;
  const money: OptionMoney = { oreZeny: zenyOf(ore.name), medalZeny: zenyOf(MEDAL_NAME) };

  const keep = (next: OptionRun) => {
    live.current = next;
    setRun(next);
  };
  const resetWith = (l: OptionLadder = ladder, held: OptionNow = start) => keep(freshRun(l, held));

  /** One step of the plan from where `current` stands. */
  const step = (current: OptionRun) => {
    const s = ladder.steps[current.pos];
    const holds = s.act === "roll" && current.held.rolled[s.slot as RolledSlot].kind !== null;
    const r = optionAttempt(ladder, current.pos, holds);
    return { r, next: addTo(current, r) };
  };

  const noteOf = (r: OptionAttempt, held: OptionNow) => {
    const slot = r.step.slot;
    if (r.step.act === "roll") {
      const got = optionName(r.rolled!, 1);
      return r.success ? `ช่อง ${slot} ได้ ${got}` : `ได้ ${got} · ไม่ใช่ที่ต้องการ`;
    }
    return r.success ? `ช่อง ${slot} → ${heldName(slot, held)}` : `ช่อง ${slot} ลดเหลือ Lv${levelOf(slot, held)}`;
  };
  const resultOf = (r: OptionAttempt): Result => (r.success ? "success" : r.step.act === "roll" ? "protected" : "downgrade");

  /** What the anvil shows: the slot being worked and its level. */
  const chipOf = (current: OptionRun) => {
    const slot = ladder.steps[current.pos]?.slot ?? ladder.slots[ladder.slots.length - 1].slot;
    const level = levelOf(slot, current.held);
    return `ช่อง ${slot} · ${level > 0 ? `Lv${level}` : "ว่าง"}`;
  };
  /** The icon beside the anvil's words: what the slot being worked holds. */
  const chipIconOf = (current: OptionRun) => {
    const slot = ladder.steps[current.pos]?.slot ?? ladder.slots[ladder.slots.length - 1].slot;
    return heldIcon(slot, current.held) ?? undefined;
  };

  const change = (nextPlan: OptionPlan, nextNow: OptionNow) => {
    setPlan(nextPlan);
    setNow(nextNow);
    const held = usableNow(nextPlan, nextNow);
    onChange(optionLadder(nextPlan, held), held);
  };

  return {
    enabled,
    setEnabled,
    plan,
    now,
    start,
    ladder,
    total,
    startHolds,
    avg,
    stock,
    ore,
    setOreId,
    money,
    run,
    live,
    keep,
    resetWith,
    step,
    noteOf,
    resultOf,
    chipOf,
    chipIconOf,
    change,
  };
}

export type OptionPhase = ReturnType<typeof useOptionPhase>;

/** Zeny of what the options part spent (or takes on average), with the ore and Medals at their prices. */
export const optionZeny = (c: { stones: number; medals: number; zeny: number; resetZeny: number }, m: OptionMoney) =>
  c.stones * STONE_TRADE * (Number.isNaN(m.oreZeny) ? 0 : m.oreZeny) +
  c.medals * (Number.isNaN(m.medalZeny) ? 0 : m.medalZeny) +
  c.zeny +
  c.resetZeny;

/** The rate of the step being worked, and what it is (for the forge's corner). */
export function optionNow(opt: OptionPhase) {
  const step = opt.ladder.steps[opt.run.pos];
  if (!step) return null;
  return {
    rate: opt.ladder.p[opt.run.pos],
    text: step.act === "roll" ? `สุ่มช่อง ${step.slot} ได้ ${kindName(step.wanted)}` : `โอกาส${stepLabel(opt.ladder, opt.run.pos).long}`,
  };
}

/** The plan's goal in one line. */
export const goalText = (plan: OptionPlan) =>
  targetsOf(plan)
    .map(({ slot, target }) =>
      slot === 2
        ? `ช่อง 2 ${SPECIAL_NAME} ${target}`
        : `ช่อง ${slot} ${plan.goals[slot].kind === "any" ? `อะไรก็ได้ Lv${target}` : optionName(plan.goals[slot].kind as OptionKind, target)}`,
    )
    .join(" · ");

/** Whether a roll can give another option than the one wanted (then resets and "ไม่ตรง" are worth showing). */
export const missesPossible = (opt: OptionPhase) =>
  opt.ladder.steps.some((s, i) => s.act === "roll" && i >= opt.ladder.start && opt.ladder.p[i] < 1);

export const optionChartRows = (opt: OptionPhase): LevelRow[] =>
  opt.ladder.steps
    .map((_, i) => ({
      from: i,
      average: opt.avg.visits[i] ?? 0,
      success: opt.run.perStep[i]?.success ?? 0,
      downgrade: opt.run.perStep[i]?.downgrade ?? 0,
      protected: opt.run.perStep[i]?.miss ?? 0,
      break: 0,
    }))
    .filter((r) => r.from >= opt.ladder.start || r.success + r.downgrade + r.protected > 0);

// Pieces of the page ----------------------------------------------------------------------------------------------------

/** The options part of the plan: what to fill, what the shoes hold now, and the ore the stones are traded from. */
export function OptionPlanFields({
  opt,
  n,
  refineTarget,
  onEnabled,
}: {
  opt: OptionPhase;
  n: number;
  refineTarget: number;
  /** Turns the options part on or off (the refining plan may have to change with it). */
  onEnabled: (on: boolean) => void;
}) {
  const { plan, now } = opt;
  const planSlots = targetsOf(plan);
  const firstOpen = planSlots.findIndex(({ slot, target }) =>
    slot === 2 ? now.special < target : !slotDone(now.rolled[slot], plan.goals[slot].kind, target),
  );
  const tooLow = refineTarget < OPTION_NEEDS.refine;
  const setGoal = (slot: RolledSlot, goal: Partial<SlotGoal>) =>
    opt.change({ ...plan, goals: { ...plan.goals, [slot]: { ...plan.goals[slot], ...goal } } }, now);
  const setHeld = (slot: RolledSlot, kind: OptionKind | null, level: number) =>
    opt.change(plan, { ...now, rolled: { ...now.rolled, [slot]: { kind, level: kind ? Math.max(1, level) : 0 } } });

  return (
    <Step n={n} title="Options หลังตีบวก">
      <label
        className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 ${
          opt.enabled && !tooLow ? "border-primary bg-primary/10" : "border-dashed border-base-300"
        } ${tooLow ? "opacity-70" : "cursor-pointer"}`}
      >
        <input
          type="checkbox"
          className="toggle toggle-primary toggle-sm"
          checked={opt.enabled && !tooLow}
          disabled={tooLow}
          onChange={(e) => onEnabled(e.target.checked)}
        />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">ทำ Options ต่อเมื่อตีถึงเป้า</span>
          <span className="block text-xs text-base-content/70">
            {tooLow
              ? `ต้องตีถึง +${OPTION_NEEDS.refine} ขึ้นไปก่อน ถึงจะใส่ Options ได้`
              : `ต้องมี Level BP ${OPTION_NEEDS.bpLevel} · ใส่ทีละช่อง 4 → 3 → 2 ช่องก่อนหน้าต้องถึง Lv5 ก่อน`}
          </span>
        </span>
      </label>

      {opt.enabled && !tooLow && (
        <div className="mt-4 space-y-5">
          <div>
            <p className="mb-1.5 text-sm text-base-content/70">ใส่ถึงช่อง</p>
            <div role="radiogroup" aria-label="ใส่ถึงช่อง" className="grid grid-cols-3 gap-2">
              {([4, 3, 2] as const).map((slot) => {
                const chosen = plan.through === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    onClick={() => opt.change({ ...plan, through: slot }, now)}
                    className={`relative flex cursor-pointer flex-col items-center gap-0.5 rounded-xl border-2 px-2 py-2.5 text-center shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      chosen
                        ? "border-primary bg-primary/10 shadow-md"
                        : "border-base-300 bg-base-100 hover:border-primary/50 hover:shadow-md"
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full border-2 ${
                        chosen ? "border-primary bg-primary text-primary-content" : "border-base-content/25 bg-base-100"
                      }`}
                    >
                      {chosen && <Check className="h-2.5 w-2.5" strokeWidth={3.5} />}
                    </span>
                    <span className="text-lg font-bold">ช่อง {slot}</span>
                    <span className="text-[0.7rem] leading-tight text-base-content/65">
                      {slot === 4 ? "ช่องแรก" : slot === 3 ? "4 ถึง Lv5 ก่อน" : SPECIAL_NAME}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-sm text-base-content/70">Option ที่ต้องการ</p>
            <ul className="space-y-2">
              {planSlots.map(({ slot, target }) =>
                slot === 2 ? (
                  <li key={slot} className="rounded-xl border border-base-300 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex items-center gap-1.5 text-sm font-semibold">
                        <OptionIcon src={itemPicture(SPECIAL_ICON)} />
                        ช่อง 2 · {SPECIAL_NAME}
                      </span>
                      <label className="ml-auto flex items-center gap-2 text-sm">
                        ถึง
                        <select
                          className="select select-bordered select-sm w-20 px-2"
                          value={plan.special}
                          onChange={(e) => opt.change({ ...plan, special: Number(e.target.value) }, now)}
                        >
                          {levels(1, MAX_OPTION_LEVEL).map((l) => (
                            <option key={l} value={l}>
                              Lv{l}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <p className="mt-1 text-xs text-base-content/70">{SPECIAL_EFFECTS[plan.special - 1]}</p>
                  </li>
                ) : (
                  <li key={slot} className="rounded-xl border border-base-300 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex-1 text-sm font-semibold">ช่อง {slot}</span>
                      {slot === plan.through ? (
                        <select
                          aria-label={`Lv ที่ต้องการ ช่อง ${slot}`}
                          className="select select-bordered select-sm w-20 px-2"
                          value={plan.goals[slot].level}
                          onChange={(e) => setGoal(slot, { level: Number(e.target.value) })}
                        >
                          {levels(1, MAX_OPTION_LEVEL).map((l) => (
                            <option key={l} value={l}>
                              Lv{l}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="rounded-lg bg-base-200 px-2 py-1 text-sm" title="ต้องถึง Lv5 ก่อนใส่ช่องถัดไป">
                          Lv5
                        </span>
                      )}
                    </div>
                    <KindPicker label={`Option ช่อง ${slot}`} value={plan.goals[slot].kind} onChange={(kind) => setGoal(slot, { kind })} />
                    <p className="mt-1.5 text-xs text-base-content/70">
                      {plan.goals[slot].kind === "any"
                        ? `สุ่มได้อะไรก็เก็บไว้ แล้วอัปถึง Lv${target}`
                        : `ได้ ${optionName(plan.goals[slot].kind as OptionKind, target)} · สุ่มไม่ตรงต้อง Reset (${millions(RESET_ZENY[slot])}M) แล้วสุ่มใหม่`}
                    </p>
                  </li>
                ),
              )}
            </ul>
            <p className="mt-2 flex items-start gap-1.5 text-xs text-base-content/60">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              สมมติว่าทั้ง {OPTION_KINDS.length} Option สุ่มออกเท่ากัน (1/{OPTION_KINDS.length}) เพราะยังไม่มีอัตราจริงจากเกม
            </p>
          </div>

          <div>
            <p className="mb-1.5 text-sm text-base-content/70">ตอนนี้รองเท้ามี</p>
            <ul className="space-y-2">
              {planSlots.map(({ slot }, i) => {
                // A slot can hold something only once every slot before it is done.
                const locked = firstOpen >= 0 && i > firstOpen;
                return (
                  <li key={slot} className={`flex flex-wrap items-center gap-2 ${locked ? "opacity-50" : ""}`}>
                    <span className="w-14 text-sm font-semibold">ช่อง {slot}</span>
                    <OptionIcon src={locked ? null : heldIcon(slot, now)} className="h-6 w-6 text-base-content" />
                    {slot === 2 ? (
                      <select
                        aria-label="ตอนนี้ ช่อง 2"
                        className="select select-bordered select-sm w-28 px-2"
                        value={locked ? 0 : now.special}
                        disabled={locked}
                        onChange={(e) => opt.change(plan, { ...now, special: Number(e.target.value) })}
                      >
                        {levels(0, MAX_OPTION_LEVEL).map((l) => (
                          <option key={l} value={l}>
                            {l === 0 ? "ว่าง" : `Lv${l}`}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <>
                        <select
                          aria-label={`ตอนนี้ ช่อง ${slot}`}
                          className="select select-bordered select-sm min-w-0 flex-1"
                          value={(locked ? null : now.rolled[slot].kind) ?? ""}
                          disabled={locked}
                          onChange={(e) => setHeld(slot, (e.target.value || null) as OptionKind | null, now.rolled[slot].level)}
                        >
                          <option value="">ว่าง</option>
                          {OPTION_KINDS.map((k) => (
                            <option key={k.id} value={k.id}>
                              {optionTitle(k.id)}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label={`Lv ตอนนี้ ช่อง ${slot}`}
                          className="select select-bordered select-sm w-20 px-2"
                          value={locked || !now.rolled[slot].kind ? 0 : now.rolled[slot].level}
                          disabled={locked || !now.rolled[slot].kind}
                          onChange={(e) => setHeld(slot, now.rolled[slot].kind, Number(e.target.value))}
                        >
                          {!now.rolled[slot].kind || locked ? <option value={0}>-</option> : null}
                          {levels(1, MAX_OPTION_LEVEL).map((l) => (
                            <option key={l} value={l}>
                              Lv{l}
                            </option>
                          ))}
                        </select>
                      </>
                    )}
                    {locked && <span className="w-full pl-24 text-xs text-base-content/60">ใส่ได้เมื่อช่องก่อนหน้าครบ</span>}
                  </li>
                );
              })}
            </ul>
            {opt.startHolds && (
              <p className="mt-2 text-xs text-base-content/70">
                ช่อง {opt.ladder.steps[opt.ladder.start].slot} มี Option ที่ไม่ต้องการอยู่ ต้อง Reset ก่อนสุ่มใหม่
              </p>
            )}
          </div>

          <div>
            <p className="mb-1.5 text-sm text-base-content/70">
              แลก Enchant Stone ด้วย <span className="text-base-content/50">(1 ชิ้น = แร่ {STONE_TRADE} ชิ้น)</span>
            </p>
            <div role="radiogroup" aria-label="แร่ที่ใช้แลก Enchant Stone" className="grid grid-cols-2 gap-2">
              {STONE_ORES.map((o) => {
                const chosen = o.id === opt.ore.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    onClick={() => opt.setOreId(o.id)}
                    className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-sm transition ${
                      chosen ? "border-primary bg-primary/10 font-semibold" : "border-base-300 hover:border-primary/50"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon */}
                    <img src={itemPicture(o.item)} alt="" className="h-6 w-6 [image-rendering:pixelated]" />
                    {o.name} ×{STONE_TRADE}
                  </button>
                );
              })}
            </div>
          </div>

          <OddsLadder
            title="โอกาสแต่ละจังหวะ"
            rows={opt.ladder.steps.map((s, i) => ({
              to: i,
              label: stepLabel(opt.ladder, i).short,
              rate: opt.ladder.p[i],
              material: `${opt.ore.name} ×${s.cost.stones * STONE_TRADE} · Medal ×${s.cost.medals}`,
            }))}
            showMaterial
          />
        </div>
      )}
    </Step>
  );
}

/** The shoes' slots on the forge's dark strip: each slot's option now and its levels, the slot being worked lit. */
export function SlotLadder({ opt, working }: { opt: OptionPhase; working: boolean }) {
  const held = opt.run.held;
  const current = working ? (opt.ladder.steps[opt.run.pos]?.slot ?? null) : null;
  return (
    <div className="flex items-center gap-3 border-t border-white/5 bg-black/20 px-3 py-2.5 sm:px-5">
      <StageTag>Options</StageTag>
      <ol className="grid min-w-0 flex-1 gap-2 sm:auto-cols-fr sm:grid-flow-col" aria-label="ช่อง Options">
        {targetsOf(opt.plan).map(({ slot, target }) => {
          const level = levelOf(slot, held);
          const isNow = slot === current;
          const done = level >= target && (slot === 2 || held.rolled[slot].kind !== null);
          return (
            <li
              key={slot}
              aria-current={isNow ? "step" : undefined}
              className={`flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 ${isNow ? "bg-amber-400/15 ring-1 ring-amber-300/60" : ""}`}
            >
              <span
                className={`shrink-0 text-xs font-bold sm:text-sm ${isNow ? "text-amber-200" : done ? "text-emerald-300" : "text-stone-400"}`}
              >
                ช่อง {slot}
              </span>
              <OptionIcon src={heldIcon(slot, held)} className="h-5 w-5 text-stone-400" />
              <span className="min-w-0 flex-1 truncate text-xs text-stone-300">{heldName(slot, held)}</span>
              <span className="flex shrink-0 gap-0.5" aria-label={`Lv${level} จากเป้า Lv${target}`}>
                {levels(1, MAX_OPTION_LEVEL).map((l) => (
                  <span
                    key={l}
                    aria-hidden
                    className={`h-3 w-2.5 rounded-sm sm:w-3 ${
                      l <= level
                        ? done
                          ? "bg-emerald-400"
                          : "bg-amber-400"
                        : l <= target
                          ? "ring-1 ring-inset ring-amber-300/50"
                          : "ring-1 ring-inset ring-white/10"
                    }`}
                  />
                ))}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** What the options part of this run has spent. */
export function OptionSpent({ opt }: { opt: OptionPhase }) {
  const { run, money, ore } = opt;
  const misses = missesPossible(opt);
  const rows = [
    { name: ore.name, icon: itemPicture(ore.item), n: run.stones * STONE_TRADE, each: money.oreZeny, note: `Stone ${count(run.stones)}` },
    { name: MEDAL_NAME, icon: itemPicture(MEDAL_ID), n: run.medals, each: money.medalZeny, note: null },
  ];
  return (
    <>
      <ul className="divide-y divide-base-200">
        {rows.map((p) => (
          <li key={p.name} className="flex items-center gap-3 py-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon */}
            <img src={p.icon} alt="" className="h-6 w-6 shrink-0 [image-rendering:pixelated]" />
            <span className="min-w-0 flex-1 truncate text-sm">
              {p.name}
              {p.note && <span className="ml-1.5 text-xs text-base-content/50">({p.note})</span>}
            </span>
            <span className="tabular-nums">
              <b className="text-lg">{count(p.n)}</b> <span className="text-xs text-base-content/60">ชิ้น</span>
            </span>
            <span className="w-24 text-right text-sm tabular-nums text-base-content/70">
              {Number.isNaN(p.each) ? (
                <span className="text-xs text-warning">ไม่มีเรท</span>
              ) : p.each === 0 ? (
                <span className="text-xs text-base-content/40">ไม่ใส่ราคา</span>
              ) : (
                `${millions(p.n * p.each)} M`
              )}
            </span>
          </li>
        ))}
        <li className="flex items-center gap-3 py-2.5 text-sm">
          <span className="w-6 shrink-0" />
          <span className="min-w-0 flex-1">Zeny ตามตาราง{run.resets > 0 && ` + Reset ${count(run.resets)} ครั้ง`}</span>
          <span className="w-24 text-right tabular-nums">
            <b className="text-lg">{millions(run.zeny + run.resetZeny)}</b> <span className="text-xs text-base-content/60">M</span>
          </span>
        </li>
      </ul>
      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums text-base-content/70">
        <span>
          สุ่ม <b className="text-base-content">{count(run.rolls)}</b>
        </span>
        {misses && (
          <span>
            ไม่ตรง <b className="text-info">{count(run.misses)}</b>
          </span>
        )}
        <span>
          อัปผ่าน <b className="text-success">{count(run.successes - (run.rolls - run.misses))}</b>
        </span>
        <span>
          ลด Lv <b className="text-warning">{count(run.downgrades)}</b>
        </span>
      </p>
    </>
  );
}

/** The system's estimate for the options part: the ore and Medals to prepare, and the averages. */
export function OptionEstimate({ opt }: { opt: OptionPhase }) {
  const { stock, avg, ore } = opt;
  const rows = [
    {
      key: "ore",
      name: ore.name,
      picture: itemPicture(ore.item, true),
      q: stock.stones.map((v) => (v === null ? null : v * STONE_TRADE)),
      note: (v: number | null) => (v === null ? "" : ` · Stone ${count(v / STONE_TRADE)}`),
    },
    { key: "medals", name: MEDAL_NAME, picture: itemPicture(MEDAL_ID, true), q: stock.medals, note: () => "" },
  ];
  return (
    <>
      <ul className="space-y-2">
        {rows.map((s) => (
          <li key={s.key} className="flex items-center gap-3">
            <ItemFrame src={s.picture} alt="" small />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">
                {s.name}
                <span className="text-xs text-base-content/50">{s.note(s.q[1])}</span>
              </p>
              <p className="text-xs text-base-content/60">
                โอกาส 90% ที่พอครบแผน · ครึ่งต่อครึ่งใช้ <Approx />
                {s.q[0] === null ? "-" : count(s.q[0])}
              </p>
            </div>
            <span className="whitespace-nowrap tabular-nums text-base-content/80">
              <span className="text-2xl font-semibold">
                <Approx />
                {s.q[1] === null ? "-" : count(s.q[1])}
              </span>{" "}
              <span className="text-xs">ชิ้น</span>
            </span>
          </li>
        ))}
      </ul>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm tabular-nums sm:grid-cols-4">
        <div>
          <dt className="text-xs text-base-content/60">เฉลี่ยทำ</dt>
          <dd>
            <Approx />
            {average(avg.attempts)} ครั้ง
          </dd>
        </div>
        {missesPossible(opt) && (
          <div>
            <dt className="text-xs text-base-content/60">เฉลี่ย Reset</dt>
            <dd>
              <Approx />
              {average(avg.resets)} ครั้ง
            </dd>
          </div>
        )}
        <div>
          <dt className="text-xs text-base-content/60">เฉลี่ยลด Lv</dt>
          <dd>
            <Approx />
            {average(avg.downgrades)} ครั้ง
          </dd>
        </div>
        <div>
          <dt className="text-xs text-base-content/60">เฉลี่ย Options</dt>
          <dd>
            <Approx />
            {millions(optionZeny(avg, opt.money))} M
          </dd>
        </div>
      </dl>
    </>
  );
}
