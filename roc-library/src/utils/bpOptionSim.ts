/* The maths of BP options (GLOSSARY: BP option, Option roll, Option upgrade, Special option, Option reset). The whole
   plan is one ladder of steps, slot by slot: in slot 4 and 3 an Option roll (until it gives the wanted option; each
   roll into a slot that already holds an option pays an Option reset first), then one step per level; slot 2 one step
   per level of the Special option. A failed upgrade drops one level, never under level 1. */

import {
  OPTION_KINDS,
  RESET_ZENY,
  ROLL,
  SPECIAL,
  UPGRADES,
  type OptionCost,
  type OptionKind,
  type OptionSlot,
  type RolledSlot,
} from "@/data/bpOptions";
import { ladderStock, ladderVisits, type Ladder } from "@/utils/refineSim";

/** What the player wants in slot 4 or 3: one option, or whichever the roll gives. */
export interface SlotGoal {
  kind: OptionKind | "any";
  level: number;
}

export interface OptionPlan {
  /** The last slot to fill: 4, 3 or 2. Every slot before it is taken to level 5. */
  through: OptionSlot;
  goals: Record<RolledSlot, SlotGoal>;
  /** The Special option's wanted level (slot 2). */
  special: number;
}

/** What a slot holds: an option (or none) and its level (0: empty). */
export interface SlotNow {
  kind: OptionKind | null;
  level: number;
}

export interface OptionNow {
  rolled: Record<RolledSlot, SlotNow>;
  special: number;
}

export const emptyNow = (): OptionNow => ({ rolled: { 4: { kind: null, level: 0 }, 3: { kind: null, level: 0 } }, special: 0 });

export interface OptionStep {
  slot: OptionSlot;
  act: "roll" | "up";
  /** The level the slot is at when this step is taken (0 for a roll). */
  level: number;
  cost: OptionCost;
  /** The option a roll must give (slot 4 and 3). */
  wanted: OptionKind | "any" | null;
}

export interface OptionLadder extends Ladder {
  steps: OptionStep[];
  /** The step the plan starts from, given what the shoes hold now. */
  start: number;
  /** Slots in the plan, in order, with their wanted level and where their steps are. */
  slots: { slot: OptionSlot; target: number; from: number; to: number }[];
}

/** The wanted level of each slot in the plan (slots before the last one go to level 5). */
export function targetsOf(plan: OptionPlan): { slot: OptionSlot; target: number }[] {
  const out: { slot: OptionSlot; target: number }[] = [{ slot: 4, target: plan.through === 4 ? plan.goals[4].level : 5 }];
  if (plan.through !== 4) out.push({ slot: 3, target: plan.through === 3 ? plan.goals[3].level : 5 });
  if (plan.through === 2) out.push({ slot: 2, target: plan.special });
  return out;
}

const fits = (now: SlotNow, wanted: OptionKind | "any") => now.kind !== null && (wanted === "any" || now.kind === wanted);

export function optionLadder(plan: OptionPlan, now: OptionNow): OptionLadder {
  const steps: OptionStep[] = [];
  const p: number[] = [];
  const failTo: number[] = [];
  const slots: OptionLadder["slots"] = [];
  let start = -1;

  for (const { slot, target } of targetsOf(plan)) {
    const from = steps.length;
    if (slot === 2) {
      // Level 0 -> 1 always succeeds; after that a failure drops one level, never under 1.
      for (let level = 0; level < target; level++) {
        steps.push({ slot, act: "up", level, cost: SPECIAL[level], wanted: null });
        p.push(SPECIAL[level].rate);
        failTo.push(from + Math.max(1, level - 1));
      }
      if (start < 0 && now.special < target) start = from + now.special;
    } else {
      const wanted = plan.goals[slot].kind;
      steps.push({ slot, act: "roll", level: 0, cost: ROLL, wanted });
      p.push(wanted === "any" ? 1 : 1 / OPTION_KINDS.length);
      failTo.push(from); // a wrong option: reset and roll again
      for (let level = 1; level < target; level++) {
        steps.push({ slot, act: "up", level, cost: UPGRADES[level - 1], wanted: null });
        p.push(UPGRADES[level - 1].rate);
        failTo.push(from + Math.max(1, level - 1));
      }
      const held = now.rolled[slot];
      if (start < 0 && !(fits(held, wanted) && held.level >= target)) start = fits(held, wanted) ? from + held.level : from;
    }
    slots.push({ slot, target, from, to: steps.length });
  }
  return { steps, p, failTo, slots, start: start < 0 ? steps.length : start };
}

export interface OptionAttempt {
  /** The step taken, and the step the plan is at after it. */
  from: number;
  to: number;
  step: OptionStep;
  success: boolean;
  /** The option a roll gave. */
  rolled: OptionKind | null;
  stones: number;
  medals: number;
  zeny: number;
  /** Zeny of the Option reset paid before this roll (0 when the slot was empty). */
  reset: number;
}

/** One step of the plan from step `index`; `holds` says whether the step's slot holds an option now. */
export function optionAttempt(ladder: OptionLadder, index: number, holds: boolean, random = Math.random): OptionAttempt {
  const step = ladder.steps[index];
  const base = { from: index, step, stones: step.cost.stones, medals: step.cost.medals, zeny: step.cost.zeny };
  if (step.act === "roll") {
    const rolled = OPTION_KINDS[Math.floor(random() * OPTION_KINDS.length)].id;
    const success = step.wanted === "any" || rolled === step.wanted;
    const reset = holds ? RESET_ZENY[step.slot as RolledSlot] : 0;
    return { ...base, to: success ? index + 1 : index, success, rolled, reset };
  }
  const success = random() < step.cost.rate;
  return { ...base, to: success ? index + 1 : ladder.failTo[index], success, rolled: null, reset: 0 };
}

export interface OptionAverage {
  attempts: number;
  rolls: number;
  resets: number;
  upgrades: number;
  /** Rolls that gave an option the player did not want, and upgrades that failed. */
  misses: number;
  downgrades: number;
  stones: number;
  medals: number;
  /** Zeny of the steps, and of the Option resets. */
  zeny: number;
  resetZeny: number;
  visits: number[];
}

/** What the plan takes on average; `startHolds`: the slot of the first step already holds an option (a reset first). */
export function optionAverage(ladder: OptionLadder, startHolds: boolean): OptionAverage {
  const result: OptionAverage = {
    attempts: 0,
    rolls: 0,
    resets: 0,
    upgrades: 0,
    misses: 0,
    downgrades: 0,
    stones: 0,
    medals: 0,
    zeny: 0,
    resetZeny: 0,
    visits: [],
  };
  const visits = ladderVisits(ladder, ladder.start);
  result.visits = visits;
  visits.forEach((v, i) => {
    const step = ladder.steps[i];
    result.attempts += v;
    result.stones += v * step.cost.stones;
    result.medals += v * step.cost.medals;
    result.zeny += v * step.cost.zeny;
    if (step.act === "roll") {
      result.rolls += v;
      result.misses += v * (1 - ladder.p[i]);
      // Every roll but the first into an empty slot pays a reset.
      const resets = v === 0 ? 0 : v - (i === ladder.start && startHolds ? 0 : 1);
      result.resets += resets;
      result.resetZeny += resets * RESET_ZENY[step.slot as RolledSlot];
    } else {
      result.upgrades += v;
      result.downgrades += v * (1 - ladder.p[i]);
      result.misses += v * (1 - ladder.p[i]);
    }
  });
  return result;
}

/** How many Enchant Stones or Mysterious Medals the plan needs with chance `q`. */
export const optionStock = (ladder: OptionLadder, what: "stones" | "medals", q: number) =>
  ladderStock(
    ladder,
    ladder.start,
    ladder.steps.map((s) => s.cost[what]),
    q,
  );
