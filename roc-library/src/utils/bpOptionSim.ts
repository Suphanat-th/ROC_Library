/* The maths of BP options (GLOSSARY: BP option, Option set, Option roll, Option upgrade, Special option, Option
   reset). The whole plan is one ladder of steps, slot by slot in the set's order: in a rolled slot an Option roll
   (where the player chooses the option, as Infinity Boots' slot 4, the roll is putting it on and never misses it;
   otherwise until it gives the wanted option; a roll can also give nothing, and each roll into a slot that holds an unwanted
   option pays an Option reset first), then one step per level; in the Zodiac slot 2 one step per level of the Special
   option. A failed upgrade drops one level, never under level 1. */

import { type OptionCost, type OptionKind, type OptionSet, type OptionSlot, type RolledSlot } from "@/data/bpOptions";
import { ladderStock, ladderVisits, type Ladder } from "@/utils/refineSim";

/** What the player wants in slot 4 or 3: one option, or whichever the roll gives. */
export interface SlotGoal {
  kind: OptionKind | "any";
  level: number;
}

export interface OptionPlan {
  /** The last slot to fill: 4, 3 or 2. Every slot before it is taken to its highest level. */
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
  /** Zeny of the Option reset paid before a roll into a slot that holds an unwanted option (0 for upgrades). */
  reset: number;
  /** The options a roll draws from (only the wanted one when the player chooses it; empty for upgrades). */
  kinds: readonly OptionKind[];
}

export interface OptionLadder extends Ladder {
  steps: OptionStep[];
  /** The step the plan starts from, given what the shoes hold now. */
  start: number;
  /** Slots in the plan, in order, with their wanted level and where their steps are. */
  slots: { slot: OptionSlot; target: number; from: number; to: number }[];
}

/** The wanted level of each slot in the plan (slots before the last one go to their highest level). */
export function targetsOf(plan: OptionPlan, set: OptionSet): { slot: OptionSlot; target: number }[] {
  const out: { slot: OptionSlot; target: number }[] = [];
  for (const rule of set.slots) {
    const last = rule.slot === plan.through;
    const wanted = rule.act === "special" ? plan.special : plan.goals[rule.slot].level;
    out.push({ slot: rule.slot, target: last ? Math.min(Math.max(wanted, 1), rule.maxLevel) : rule.maxLevel });
    if (last) break;
  }
  return out;
}

const fits = (now: SlotNow, wanted: OptionKind | "any") => now.kind !== null && (wanted === "any" || now.kind === wanted);

export function optionLadder(plan: OptionPlan, now: OptionNow, set: OptionSet): OptionLadder {
  const steps: OptionStep[] = [];
  const p: number[] = [];
  const failTo: number[] = [];
  const slots: OptionLadder["slots"] = [];
  let start = -1;

  for (const { slot, target } of targetsOf(plan, set)) {
    const rule = set.slots.find((r) => r.slot === slot)!;
    const from = steps.length;
    if (rule.act === "special") {
      // Level 0 -> 1 always succeeds; after that a failure drops one level, never under 1.
      for (let level = 0; level < target; level++) {
        steps.push({ slot, act: "up", level, cost: rule.steps[level], wanted: null, reset: 0, kinds: [] });
        p.push(rule.steps[level].rate);
        failTo.push(from + Math.max(1, level - 1));
      }
      if (start < 0 && now.special < target) start = from + now.special;
    } else {
      const wanted = plan.goals[rule.slot].kind;
      // A chosen option is put on as itself: the step draws only from it.
      const kinds = rule.chosen && wanted !== "any" ? [wanted] : rule.kinds;
      steps.push({ slot, act: "roll", level: 0, cost: rule.roll, wanted, reset: rule.resetZeny, kinds });
      p.push(rule.roll.rate * (wanted === "any" || rule.chosen ? 1 : 1 / rule.kinds.length));
      failTo.push(from); // nothing, or a wrong option: (reset and) roll again
      for (let level = 1; level < target; level++) {
        steps.push({ slot, act: "up", level, cost: rule.upgrades[level - 1], wanted: null, reset: 0, kinds: [] });
        p.push(rule.upgrades[level - 1].rate);
        failTo.push(from + Math.max(1, level - 1));
      }
      const held = now.rolled[rule.slot];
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
  /** The option a roll gave (null when the roll gave nothing). */
  rolled: OptionKind | null;
  /** Option material spent. */
  material: number;
  medals: number;
  zeny: number;
  /** Zeny of the Option reset paid before this roll (0 when the slot was empty). */
  reset: number;
}

/** One step of the plan from step `index`; `holds` says whether the step's slot holds an option now. */
export function optionAttempt(ladder: OptionLadder, index: number, holds: boolean, random = Math.random): OptionAttempt {
  const step = ladder.steps[index];
  const base = { from: index, step, material: step.cost.material, medals: step.cost.medals, zeny: step.cost.zeny };
  if (step.act === "roll") {
    const reset = holds ? step.reset : 0;
    if (random() >= step.cost.rate) return { ...base, to: index, success: false, rolled: null, reset };
    const rolled = step.kinds[Math.floor(random() * step.kinds.length)];
    const success = step.wanted === "any" || rolled === step.wanted;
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
  material: number;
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
    material: 0,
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
    result.material += v * step.cost.material;
    result.medals += v * step.cost.medals;
    result.zeny += v * step.cost.zeny;
    if (step.act === "roll") {
      result.rolls += v;
      result.misses += v * (1 - ladder.p[i]);
      // Each roll that gives an unwanted option is followed by a reset (and one more first when the slot already holds one).
      const kindP = ladder.p[i] / step.cost.rate;
      const resets = v === 0 ? 0 : v * step.cost.rate * (1 - kindP) + (i === ladder.start && startHolds ? 1 : 0);
      result.resets += resets;
      result.resetZeny += resets * step.reset;
    } else {
      result.upgrades += v;
      result.downgrades += v * (1 - ladder.p[i]);
      result.misses += v * (1 - ladder.p[i]);
    }
  });
  return result;
}

/** How much Option material or how many Mysterious Medals the plan needs with chance `q`. */
export const optionStock = (ladder: OptionLadder, what: "material" | "medals", q: number) =>
  ladderStock(
    ladder,
    ladder.start,
    ladder.steps.map((s) => s.cost[what]),
    q,
  );
