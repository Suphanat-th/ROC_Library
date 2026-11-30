import { JOB_BONUS, STATUS_POINTS } from "@/data/statusSimData";
import { SIM_JOB_BY_ID, SimJob, SkillStage } from "@/data/simJobs";
import type { SkillInfo, SkillTreeFile } from "@/types/skillTree";

export const STAT_COUNT = 6;

/** The most a stat can be raised to at a Base level: 99, or 130 from Base level 100 (see GLOSSARY, Status point). */
export const statCapAt = (baseLevel: number) => (baseLevel >= 100 ? 130 : 99);

/** The stats after the Base level changed: each held to the new most, and all of them cleared if the points no longer cover them. */
export function fitStats(stats: readonly number[], baseLevel: number) {
  const cap = statCapAt(baseLevel);
  const held = stats.map((value) => Math.min(value, cap));
  return totalSpent(held) > statusPointsAt(baseLevel) ? stats.map(() => 1) : held;
}

/** Status points a character has at a Base level. */
export const statusPointsAt = (baseLevel: number) => STATUS_POINTS[Math.min(Math.max(baseLevel, 1), STATUS_POINTS.length) - 1];

/** What raising a stat from `from` to `from + 1` costs. */
export const statCost = (from: number) => (from < 100 ? 2 + Math.floor((from - 1) / 10) : 16 + 4 * Math.floor((from - 100) / 5));

/** Points spent to take one stat from 1 to `value`. */
export function costOfStat(value: number) {
  let total = 0;
  for (let at = 1; at < value; at++) total += statCost(at);
  return total;
}

export const totalSpent = (stats: readonly number[]) => stats.reduce((sum, value) => sum + costOfStat(value), 0);

/** Free +1s a job gives at its Job level, in the order STR, AGI, VIT, INT, DEX, LUK. */
export function jobBonus(job: SimJob, jobLevel: number) {
  const bonus = new Array<number>(STAT_COUNT).fill(0);
  for (const [level, stat] of JOB_BONUS[job.bonus] ?? []) if (level <= jobLevel) bonus[stat]++;
  return bonus;
}

/** Skill points of a job at its Job level: one for each Job level above 1, on top of the points carried from the job before. */
export function skillPoints(job: SimJob, jobLevel: number): number {
  const carried = job.carry ? skillPoints(SIM_JOB_BY_ID.get(job.carry)!, SIM_JOB_BY_ID.get(job.carry)!.jobCap) : 0;
  return carried + Math.max(jobLevel - 1, 0);
}

/** The highest level of a skill for a job (an Awakened job may have more). */
export const maxLevelFor = (skill: SkillInfo, jt: number) => skill.by?.[jt] ?? skill.max;

/** The skills (and levels) a skill needs first, for a job. */
export const needsFor = (skill: SkillInfo, jt: number): [number, number][] => skill.needBy?.[jt] ?? skill.need ?? [];

/** Skill levels the player has put in, by skill number. */
export type SkillLevels = Record<number, number>;

/** Skill points put in: a skill the game gives for a quest costs none, however it is switched on. */
export const skillPointsSpent = (tree: SkillTreeFile, levels: SkillLevels) =>
  Object.entries(levels).reduce((sum, [id, level]) => sum + (tree.skills[id]?.q ? 0 : level), 0);

/** Whether every skill a skill needs has reached the level it asks for. */
export function needsMet(tree: SkillTreeFile, skill: SkillInfo, jt: number, levels: SkillLevels) {
  return needsFor(skill, jt).every(([id, level]) => (levels[id] ?? 0) >= level);
}

/**
 * Whether a point can be taken out of a skill: no skill that has points would lose a skill it needs (or the level of
 * it) by it.
 */
export function canLower(tree: SkillTreeFile, id: number, jt: number, levels: SkillLevels) {
  const now = levels[id] ?? 0;
  if (now <= 0) return false;
  const after = { ...levels, [id]: now - 1 };
  return Object.entries(levels).every(([otherId, level]) => {
    if (level <= 0 || Number(otherId) === id) return true;
    const other = tree.skills[otherId];
    return !other || needsMet(tree, other, jt, after);
  });
}

/** What putting one more level into a skill takes: the skills it needs raised first, in the order to raise them. */
export type RaisePlan =
  | { levels: SkillLevels; steps: { id: number; from: number; to: number }[]; cost: number }
  | { error: string };

/**
 * Plans one more level for a skill (or `target`, such as its highest level) and raises every skill it needs (and what those need) to the level asked for, so a
 * click on a skill whose needs are not met takes the points to get there. `available` holds the skills the job has.
 * `cost` is the skill points it takes, a skill from a quest costing none; nothing is changed when there is an `error`.
 */
export function planRaise(tree: SkillTreeFile, id: number, jt: number, levels: SkillLevels, available: ReadonlySet<number>, target?: number): RaisePlan {
  const next: SkillLevels = { ...levels };
  const steps = new Map<number, { from: number; to: number }>();
  let cost = 0;
  let error: string | undefined;

  const visit = (target: number, want: number, trail: number[]) => {
    if (error) return;
    const skill = tree.skills[target];
    if (!skill || !available.has(target)) {
      error = `สายนี้ไม่มีสกิล ${skill?.n ?? target}`;
      return;
    }
    const max = maxLevelFor(skill, jt);
    if (want > max) {
      error = `${skill.n} ขึ้นได้สูงสุด Lv ${max}`;
      return;
    }
    if (trail.includes(target)) {
      error = `${skill.n} ต้องการสกิลที่วนกลับมาหาตัวเอง`;
      return;
    }
    for (const [needId, needLevel] of needsFor(skill, jt)) visit(needId, needLevel, [...trail, target]);
    const have = next[target] ?? 0;
    if (error || have >= want) return;
    next[target] = want;
    if (!skill.q) cost += want - have;
    steps.set(target, { from: steps.get(target)?.from ?? have, to: want });
  };

  visit(id, target ?? (levels[id] ?? 0) + 1, []);
  if (error) return { error };
  return { levels: next, steps: [...steps].map(([stepId, step]) => ({ id: stepId, ...step })), cost };
}

/** The skills in a job's own tree, which a job by number shows as one tab. */
export function slotsOf(tree: SkillTreeFile, jobNumber: number) {
  return tree.jobs[jobNumber]?.slots ?? [];
}

/** Takes away points from skills the new job does not have, or can have only fewer levels of. */
export function fitSkillLevels(tree: SkillTreeFile, job: SimJob, levels: SkillLevels): SkillLevels {
  const have = new Set(job.tabs.flatMap((tab) => slotsOf(tree, tab).map(([, id]) => id)));
  const next: SkillLevels = {};
  for (const [key, level] of Object.entries(levels)) {
    const id = Number(key);
    const skill = tree.skills[id];
    if (!skill || !have.has(id)) continue;
    next[id] = Math.min(level, maxLevelFor(skill, job.jt));
  }
  return next;
}

/** Skill points put into the tabs of a stage (a skill from a quest costs none). */
export const stageSpent = (tree: SkillTreeFile, stage: SkillStage, levels: SkillLevels) =>
  stage.tabs.reduce((sum, jt) => sum + slotsOf(tree, jt).reduce((inner, [, id]) => inner + (tree.skills[id]?.q ? 0 : (levels[id] ?? 0)), 0), 0);

/**
 * How many points a stage must use before the next one opens: what the class gives, or less when its skills cannot take
 * that many (a class whose skills add up to fewer levels than its points is "full" when it has them all).
 */
export function stageNeed(tree: SkillTreeFile, stage: SkillStage, jt: number) {
  const room = stage.tabs.reduce(
    (sum, tab) => sum + slotsOf(tree, tab).reduce((inner, [, id]) => inner + (tree.skills[id] && !tree.skills[id].q ? maxLevelFor(tree.skills[id], jt) : 0), 0),
    0,
  );
  return Math.min(stage.budget, room);
}

/**
 * The game gives a class's skill points to that class and makes a player use them all before the next class. This checks a
 * change of skill levels against that: a message saying why it must not happen, or `null` when it may.
 * - a stage may not take more than its own points;
 * - a stage that gains points needs every stage before it used up (counted after the change, so one click that fills an
 *   earlier class with the skills it needs first is fine);
 * - a stage that loses points may not fall short while a later stage holds points.
 */
export function checkStages(tree: SkillTreeFile, jt: number, stages: SkillStage[], before: SkillLevels, after: SkillLevels): string | null {
  const need = stages.map((stage) => stageNeed(tree, stage, jt));
  const was = stages.map((stage) => stageSpent(tree, stage, before));
  const now = stages.map((stage) => stageSpent(tree, stage, after));

  for (let j = 0; j < stages.length; j++) {
    if (now[j] > stages[j].budget) return `${stages[j].label} ใช้แต้มได้ไม่เกิน ${stages[j].budget} (แต้มของคลาสนี้)`;
  }
  for (let j = 0; j < stages.length; j++) {
    if (now[j] <= was[j]) continue;
    for (let i = 0; i < j; i++) {
      if (now[i] < need[i]) return `ต้องใช้แต้มของ ${stages[i].label} ให้ครบ ${need[i]} ก่อน (เหลือ ${need[i] - now[i]}) จึงจะใส่แต้ม ${stages[j].label} ได้`;
    }
  }
  for (let j = 0; j < stages.length; j++) {
    if (now[j] >= was[j] || now[j] >= need[j]) continue;
    for (let k = j + 1; k < stages.length; k++) {
      if (now[k] > 0) return `ลดแต้มของ ${stages[j].label} ไม่ได้ เพราะ ${stages[k].label} ใช้แต้มไปแล้ว (เอาแต้มของ ${stages[k].label} ออกก่อน)`;
    }
  }
  return null;
}

/** Whether any stage holds more points than its class gives (after a Job level was lowered, for one). */
export const overBudget = (tree: SkillTreeFile, stages: SkillStage[], levels: SkillLevels) => stages.some((stage) => stageSpent(tree, stage, levels) > stage.budget);
