"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, ChevronRight, ChevronsUp, Lock, Minus, Plus, RotateCcw, ScrollText, Sparkles } from "lucide-react";
import { SimJob, SkillStage, TAB_LABEL } from "@/data/simJobs";
import type { SkillInfo, SkillTreeFile } from "@/types/skillTree";
import { SkillLevels, canLower, checkStages, maxLevelFor, needsFor, needsMet, planRaise, skillPointsSpent, slotsOf, stageNeed, stageSpent as spentIn } from "@/utils/statusSim";
import { useSkillDescriptions } from "./useSkillTree";
import { useSkillMarks } from "./useSkillMarks";

const COLUMNS = 7;
/* A cell is wider than its two buttons side by side, so the buttons of neighbouring skills never touch. */
const CELL_W = 108;
const CELL_H = 196;
/* On a phone the same board is drawn with a narrower cell, and the columns no skill uses are left out, so most boards
   fit across the screen and the rest scroll sideways. */
const NARROW_W = 96;
const NARROW_H = 188;
/* Each skill is a card (icon, name, its buttons) set in its cell with this much room around it: the space between two
   cards is the gap, so a skill's buttons never touch the next skill's icon or buttons. */
const GAP = 16;
const NARROW_GAP = 12;

const NARROW_QUERY = "(max-width: 639px)";
const watchNarrow = (notify: () => void) => {
  const query = window.matchMedia(NARROW_QUERY);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
/** Whether the screen is a phone's width. */
const useNarrow = () => useSyncExternalStore(watchNarrow, () => window.matchMedia(NARROW_QUERY).matches, () => false);
const ICON = 36;

function SkillIcon({ tree, skill, size = ICON, dim = false }: { tree: SkillTreeFile; skill: SkillInfo; size?: number; dim?: boolean }) {
  const { url, size: source, columns } = tree.icons;
  const scale = size / source;
  return (
    <span
      role="img"
      aria-label={skill.n}
      className={`inline-block shrink-0 ${dim ? "opacity-40 grayscale" : ""}`}
      style={{
        width: size,
        height: size,
        backgroundImage: skill.i === undefined ? undefined : `url(${url})`,
        backgroundSize: `${columns * source * scale}px auto`,
        backgroundPosition: skill.i === undefined ? undefined : `-${(skill.i % columns) * size}px -${Math.floor(skill.i / columns) * size}px`,
        imageRendering: "pixelated",
      }}
    />
  );
}

/** The mark of the job a skill comes from when several jobs' skills share one board (first job, second, third). */
const SOURCE_TONE = ["bg-info", "bg-primary", "bg-accent"];

/** A skill's state in the tree: how it is drawn and what it says. */
type State = "locked" | "open" | "started" | "maxed";

function stateOf(level: number, max: number, open: boolean): State {
  if (level >= max) return "maxed";
  if (level > 0) return "started";
  return open ? "open" : "locked";
}

const FRAME: Record<State, string> = {
  locked: "border-base-300 bg-base-200/70",
  open: "border-base-300 bg-base-100 hover:border-primary/60",
  started: "border-primary/70 bg-primary/10",
  maxed: "border-success bg-success/10",
};

/** The card a skill sits in, by state (the icon inside keeps its own frame). */
const CARD: Record<State, string> = {
  locked: "border-base-300/60 bg-base-100/60",
  open: "border-base-300 bg-base-100/90",
  started: "border-primary/50 bg-base-100/95",
  maxed: "border-success/60 bg-base-100/95",
};

/** What stops a locked skill: its needs that are not met yet, in words. */
function missing(tree: SkillTreeFile, skill: SkillInfo, jt: number, levels: SkillLevels) {
  return needsFor(skill, jt)
    .filter(([id, level]) => (levels[id] ?? 0) < level)
    .map(([id, level]) => `${tree.skills[id]?.n ?? id} Lv${level}`)
    .join(", ");
}

/** The Skill tree part: one panel for each class stage of the line (all its jobs' skills together), as a grid (a list on a phone), and the chosen skill's details. */
export default function SkillTreePanel({
  tree,
  job,
  levels,
  total,
  stages,
  onChange,
}: {
  tree: SkillTreeFile;
  job: SimJob;
  levels: SkillLevels;
  /** Skill points the job has at its Job level. */
  total: number;
  /** The classes of the line and the points each gives, in the order the game hands them out. */
  stages: SkillStage[];
  onChange: (levels: SkillLevels) => void;
}) {
  // A stage is one panel: all the skills of its tabs together (a Sniper's is Hunter + Sniper, an Awakened Sniper's adds
  // the Awakened skills). It starts at the first class of the line, as a character does.
  const [stageIndex, setStageIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  /** What the last click did beyond the skill itself, or why it did nothing. */
  const [notice, setNotice] = useState<{ tone: "info" | "error"; text: string } | null>(null);
  const descriptions = useSkillDescriptions(picked !== null);
  const narrow = useNarrow();
  const detailsRef = useRef<HTMLElement>(null);

  // On a phone the details sit under a tall board: bring them into view when a skill is picked.
  useEffect(() => {
    if (narrow && picked !== null) detailsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [narrow, picked]);

  const spent = skillPointsSpent(tree, levels);
  const left = total - spent;
  const here = Math.min(stageIndex, stages.length - 1);
  const shown = stages[here]?.tabs ?? [];

  /** The skills the job has, in every tab of its line. */
  const available = new Set(job.tabs.flatMap((jt) => slotsOf(tree, jt).map(([, id]) => id)));

  /** What raising a skill to `target` (one more level when none is given) would take, or why it cannot be done. */
  const attempt = (id: number, target?: number) => {
    // The needs of the skill are raised first, with the points the whole chain takes.
    const plan = planRaise(tree, id, job.jt, levels, available, target);
    if ("error" in plan) return { error: plan.error };
    if (plan.cost > left) return { error: `ต้องใช้ ${plan.cost} แต้ม (รวมสกิลที่ต้องมีก่อน) แต่เหลือ ${left}` };
    // The classes come in order: a class's points are used up before the next one's skills can take any.
    const blocked = checkStages(tree, job.jt, stages, levels, plan.levels);
    if (blocked) return { error: blocked };
    return { plan };
  };

  const change = (id: number, delta: 1 | -1 | "max") => {
    if (delta === -1) {
      const now = levels[id] ?? 0;
      const next = { ...levels };
      if (now <= 1) delete next[id];
      else next[id] = now - 1;
      const blocked = checkStages(tree, job.jt, stages, levels, next);
      if (blocked) {
        setNotice({ tone: "error", text: blocked });
        return;
      }
      setNotice(null);
      onChange(next);
      return;
    }

    const skill = tree.skills[id];
    const top = skill ? maxLevelFor(skill, job.jt) : (levels[id] ?? 0) + 1;
    // "+" is one level more; "max" goes as high as it can: the highest level that the points left (and the points of the
    // class) cover, the skills it needs included, down to one level more when that is all they cover.
    let result: ReturnType<typeof attempt> = { error: "" };
    let reached = (levels[id] ?? 0) + 1;
    if (delta === "max") {
      for (let target = top; target > (levels[id] ?? 0); target--) {
        result = attempt(id, target);
        if (result.plan) {
          reached = target;
          break;
        }
      }
    } else {
      result = attempt(id);
    }
    const plan = result.plan;
    if (!plan) {
      setNotice({ tone: "error", text: result.error ?? "" });
      return;
    }

    onChange(plan.levels);
    const extra = plan.steps.filter((step) => step.id !== id);
    const short = delta === "max" && reached < top ? ` (ใช้แต้มที่เหลือได้เท่านี้ จากสูงสุด Lv ${top})` : "";
    setNotice(
      extra.length
        ? { tone: "info", text: `เพิ่มสกิลที่ต้องมีก่อนให้: ${extra.map((step) => `${tree.skills[step.id]?.n} Lv ${step.from}→${step.to}`).join(", ")} (ใช้ ${plan.cost} แต้ม)${short}` }
        : delta === "max"
          ? { tone: "info", text: `${skill?.n} ขึ้นเป็น Lv ${reached} (ใช้ ${plan.cost} แต้ม)${short}` }
          : null,
    );
  };

  const tabPoints = (jt: number) => slotsOf(tree, jt).reduce((sum, [, id]) => sum + (levels[id] ?? 0), 0);

  /** What a tab can hold for this job: the skills (a quest skill costs no point) and the levels they add up to. */
  const tabCapacity = (jt: number) => {
    const own = slotsOf(tree, jt).map(([, id]) => tree.skills[id]).filter((skill): skill is SkillInfo => !!skill && !skill.q);
    return { skills: own.length, levels: own.reduce((sum, skill) => sum + maxLevelFor(skill, job.jt), 0) };
  };

  /** Points put into a stage's tabs (a skill from a quest costs none). */
  const stageSpent = (stage: SkillStage) => spentIn(tree, stage, levels);
  /** How many points each class must use before the next one opens. */
  const need = stages.map((stage) => stageNeed(tree, stage, job.jt));
  /** Classes before the one on screen that are not used up: its skills stay locked until they are. */
  const unfinished = stages.map((stage, index) => ({ stage, index })).slice(0, Math.max(here, 0)).filter(({ stage, index }) => stageSpent(stage) < need[index]);
  /** Whether a class is locked: some class before it is not used up. */
  const lockedStage = (index: number) => stages.slice(0, index).some((stage, i) => stageSpent(stage) < need[i]);


  /** The controls of one skill: a +/− pair, or one switch for a skill the game gives for a quest. */
  const stepper = (id: number, skill: SkillInfo, compact: boolean) => {
    // In a card the two buttons (32px each, 4px apart) sit on one row and Max on a row of its own under them.
    const maxOnOwnRow = compact;
    const level = levels[id] ?? 0;
    const max = maxLevelFor(skill, job.jt);
    const size = compact ? "min-h-8 min-w-8" : "min-h-11 min-w-11";

    if (skill.q) {
      const on = level > 0;
      const can = on ? canLower(tree, id, job.jt, levels) : true;
      return (
        <button
          type="button"
          aria-pressed={on}
          aria-label={`${skill.n} เรียนจากเควส`}
          disabled={!can}
          onClick={() => change(id, on ? -1 : 1)}
          title="สกิลนี้ได้จากการทำเควส ไม่ใช้แต้มสกิล"
          className={`btn btn-sm gap-1 ${compact ? "min-h-8 px-2 text-[11px]" : "min-h-11"} ${on ? "btn-success" : "btn-outline"}`}
        >
          <ScrollText aria-hidden="true" className="h-3.5 w-3.5" />
          {compact ? (on ? "✓ เควส" : "เควส") : on ? "เรียนแล้ว" : "เควส"}
        </button>
      );
    }

    const maxButton = (
      <button
        type="button"
        aria-label={`${skill.n} ขึ้นเลเวลสูงสุด`}
        title="ขึ้น Lv สูงสุด (รวมสกิลที่ต้องมีก่อน) ถ้าแต้มไม่พอ จะขึ้นเท่าที่แต้มที่เหลือไหว"
        disabled={level >= max}
        onClick={() => change(id, "max")}
        className={maxOnOwnRow ? "btn btn-outline btn-xs min-h-7 w-16 gap-0.5 px-1 text-[10px]" : `btn btn-square btn-sm btn-outline ${size}`}
      >
        <ChevronsUp aria-hidden="true" className={maxOnOwnRow ? "h-3 w-3" : "h-3.5 w-3.5"} />
        {maxOnOwnRow && "MAX"}
      </button>
    );

    return (
      <div className={maxOnOwnRow ? "flex flex-col items-center gap-1" : "flex items-center gap-1"}>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`ลด ${skill.n}`}
            disabled={!canLower(tree, id, job.jt, levels)}
            onClick={() => change(id, -1)}
            className={`btn btn-square btn-sm ${size}`}
          >
            <Minus aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
          {!compact && (
            <span className={`hud-mono w-11 text-center text-sm font-bold tabular-nums ${level >= max ? "text-success" : level > 0 ? "text-primary" : "text-base-content/60"}`}>
              {level}/{max}
            </span>
          )}
          <button
            type="button"
            aria-label={`เพิ่ม ${skill.n}`}
            disabled={level >= max}
            onClick={() => change(id, 1)}
            className={`btn btn-square btn-sm btn-primary ${size}`}
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
          {!maxOnOwnRow && maxButton}
        </div>
        {maxOnOwnRow && maxButton}
      </div>
    );
  };

  const detail = (id: number) => {
    const skill = tree.skills[id];
    return skill ? (
      <SkillDetail tree={tree} id={id} skill={skill} job={job} levels={levels} lines={descriptions?.[id]} loading={descriptions === null} controls={stepper(id, skill, false)} />
    ) : null;
  };

  /**
   * The board of one stage: a single grid holding every skill of its tabs, each at the place the game gives it. The
   * game puts a trans or awakened job's skills in the empty cells of the Class 2 job's grid (no two share a cell, in
   * any line), so Hunter + Sniper + Awakened lie on one board; each skill is marked with the job it comes from.
   */
  const renderBoard = (jts: number[]) => {
    const merged = jts.length > 1;
    const slots: [number, number][] = jts.flatMap((jt) => slotsOf(tree, jt));
    const source = new Map(jts.flatMap((jt, index) => slotsOf(tree, jt).map(([, id]) => [id, index] as const)));
    const rows = Math.max(...slots.map(([slot]) => Math.floor(slot / COLUMNS)), 0) + 1;
    const cellW = narrow ? NARROW_W : CELL_W;
    const cellH = narrow ? NARROW_H : CELL_H;
    const gap = narrow ? NARROW_GAP : GAP;
    /** Where the middle of an icon sits below the top of its cell: half the gap, the card's padding, the icon's margin and half the icon. */
    const iconMiddle = gap / 2 + 6 + 8 + 26;
    const usedColumns = [...new Set(slots.map(([slot]) => slot % COLUMNS))].sort((a, b) => a - b);
    const columns = narrow ? Math.max(usedColumns.length, 1) : COLUMNS;
    const place = (slot: number) => ({
      left: (narrow ? usedColumns.indexOf(slot % COLUMNS) : slot % COLUMNS) * cellW,
      top: Math.floor(slot / COLUMNS) * cellH,
    });
    const slotOfSkill = new Map(slots.map(([slot, id]) => [id, slot]));
    const pickedSkill = picked === null ? undefined : tree.skills[picked];
    /** The picked skill, what it needs and what needs it: lit in the grid so the links can be followed without lines. */
    const related = new Set<number>();
    if (picked !== null && pickedSkill) {
      for (const [needId] of needsFor(pickedSkill, job.jt)) related.add(needId);
      for (const [, id] of slots) {
        const other = tree.skills[id];
        if (other && needsFor(other, job.jt).some(([needId]) => needId === picked)) related.add(id);
      }
    }
    const dot = (id: number) => SOURCE_TONE[Math.min(source.get(id) ?? 0, SOURCE_TONE.length - 1)];

    return (
      <section aria-label={merged ? "สกิลรวม" : (TAB_LABEL[jts[0]] ?? String(jts[0]))} className="min-w-0">
        {merged && (
          <ul className="mb-3 flex flex-wrap gap-2" aria-label="สกิลมาจากอาชีพไหน">
            {jts.map((jt, index) => {
              const capacity = tabCapacity(jt);
              return (
                <li key={jt} className="flex items-center gap-2 rounded-full border border-base-300 bg-base-100 px-3 py-1 text-xs">
                  <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${SOURCE_TONE[Math.min(index, SOURCE_TONE.length - 1)]}`} />
                  <b>{TAB_LABEL[jt] ?? jt}</b>
                  <span className="hud-mono text-base-content/70">
                    ใส่แล้ว <b className="text-primary">{tabPoints(jt)}</b> · มีให้อัพ {capacity.skills} สกิล / {capacity.levels} เลเวล
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <div className="min-w-0">
          <div className="overflow-x-auto rounded-box border border-base-300 bg-base-200/50 p-2">
            <div className="relative mx-auto" style={{ width: columns * cellW, height: rows * cellH }}>
              {/* Lines from a skill to the skills in this tab that need it. */}
              <svg aria-hidden="true" className="absolute inset-0" width={columns * cellW} height={rows * cellH}>
                {slots.flatMap(([slot, id]) => {
                  const skill = tree.skills[id];
                  if (!skill) return [];
                  return needsFor(skill, job.jt).flatMap(([needId, need]) => {
                    const from = slotOfSkill.get(needId);
                    if (from === undefined) return [];
                    const a = place(from);
                    const b = place(slot);
                    const met = (levels[needId] ?? 0) >= need;
                    return (
                      <line
                        key={`${needId}-${id}`}
                        x1={a.left + cellW / 2}
                        y1={a.top + iconMiddle}
                        x2={b.left + cellW / 2}
                        y2={b.top + iconMiddle}
                        stroke="currentColor"
                        strokeWidth={met ? 3 : 2}
                        strokeDasharray={met ? undefined : "4 4"}
                        className={met ? "text-primary" : "text-base-content/30"}
                      />
                    );
                  });
                })}
              </svg>

              {slots.map(([slot, id]) => {
                const skill = tree.skills[id];
                if (!skill) return null;
                const level = levels[id] ?? 0;
                const max = maxLevelFor(skill, job.jt);
                const open = needsMet(tree, skill, job.jt, levels);
                const state = stateOf(level, max, open);
                const { left: x, top: y } = place(slot);
                return (
                  <div key={id} data-skill={id} data-level={level} data-state={state} className="absolute" style={{ left: x, top: y, width: cellW, height: cellH }}>
                    <div
                      className={`absolute flex flex-col items-center rounded-box border p-1.5 backdrop-blur-[1px] ${CARD[state]} ${
                        picked === id ? "ring-2 ring-primary" : related.has(id) ? "ring-2 ring-accent" : ""
                      }`}
                      style={{ inset: gap / 2 }}
                    >
                      {merged && <span aria-hidden="true" className={`absolute left-1/2 top-0 h-1 w-8 -translate-x-1/2 rounded-b-full ${dot(id)}`} />}
                      <button
                        type="button"
                        onClick={() => setPicked(id)}
                        aria-label={`${skill.n} ดูรายละเอียด`}
                        aria-pressed={picked === id}
                        title={state === "locked" ? `ต้องมี ${missing(tree, skill, job.jt, levels)}` : skill.aw && skill.aw > max ? `${skill.n} · สูงสุด ${max} (Awakened ได้ถึง ${skill.aw})` : skill.n}
                        className={`relative mt-2 flex h-[3.2rem] w-[3.2rem] shrink-0 items-center justify-center rounded-field border-2 transition-[border-color,box-shadow] ${FRAME[state]} ${
                          state === "started" || state === "maxed" ? "shadow-[0_0_14px_color-mix(in_oklab,var(--color-primary)_35%,transparent)]" : ""
                        }`}
                      >
                        <SkillIcon tree={tree} skill={skill} dim={state === "locked"} />
                        {state === "locked" && <Lock aria-hidden="true" className="absolute -right-1.5 -top-1.5 h-4 w-4 rounded-full bg-base-100 p-0.5 text-base-content/70" />}
                        {skill.aw && skill.aw > max && (
                          <Sparkles aria-hidden="true" className="absolute -left-1.5 -top-1.5 h-4 w-4 rounded-full bg-accent p-0.5 text-accent-content" />
                        )}
                        <span
                          className={`hud-mono absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-1.5 text-[10px] font-bold leading-4 ${
                            state === "maxed" ? "border-success bg-success text-success-content" : level > 0 ? "border-primary bg-primary text-primary-content" : "border-base-300 bg-base-100 text-base-content/60"
                          }`}
                        >
                          {skill.q ? (level > 0 ? "Q ✓" : "Q") : `${level}/${max}`}
                        </span>
                      </button>
                      <span className="mt-4 line-clamp-2 w-full px-0.5 text-center text-[10px] leading-tight sm:text-[11px]">{skill.n}</span>
                      <div className="mt-auto">{stepper(id, skill, true)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {slots.length === 0 && <p className="mt-3 text-sm text-base-content/60">อาชีพนี้ไม่มีสกิลของตัวเองในแท็บนี้</p>}
        </div>
      </section>
    );
  };

  const board = useSkillMarks();

  return (
    <section ref={board} aria-label="Skill tree" className="sim-hud min-w-0 p-3 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">แจกสกิล</h2>
          <p className="text-xs text-base-content/60">กดไอคอนเพื่อดูรายละเอียด ใช้ + และ − เพื่อใส่หรือเอาแต้มออก · กด + ที่สกิลไหนก็ได้ ระบบอัพสกิลที่ต้องมีก่อนให้เอง · เส้นประคือสกิลที่ต้องมีก่อน</p>
        </div>
        <button type="button" className="btn btn-sm btn-ghost min-h-11" onClick={() => onChange({})}>
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
          รีเซ็ตสกิล
        </button>
      </div>

      <div role="tablist" aria-label="คลาสของสายอาชีพ" className="-mx-1 mt-3 flex items-stretch gap-1 overflow-x-auto px-1 pb-1">
        {stages.map((stage, index) => {
          const used = stageSpent(stage);
          const done = used >= need[index];
          const on = index === here;
          const locked = lockedStage(index);
          return (
            <div key={`${stage.label}-${index}`} className="flex shrink-0 items-stretch gap-1">
              {index > 0 && <ChevronRight aria-hidden="true" className="my-auto h-4 w-4 shrink-0 text-base-content/40" />}
              <button
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => {
                  setStageIndex(index);
                  setPicked(null);
                }}
                className={`flex min-h-14 flex-col items-start justify-center rounded-field border-2 px-3 py-1 text-left transition-colors ${
                  on ? "border-primary bg-primary text-primary-content" : "border-base-300 bg-base-100 hover:border-primary/50"
                }`}
              >
                <span className="flex items-center gap-1 text-sm font-bold leading-tight">
                  {locked && <Lock aria-label="ล็อก ใช้แต้มคลาสก่อนหน้าให้ครบก่อน" className="h-3.5 w-3.5 shrink-0" />}
                  {stage.label}
                </span>
                <span className={`hud-mono flex items-center gap-1 text-[11px] tabular-nums ${on ? "text-primary-content/90" : used > stage.budget ? "text-error" : done ? "text-success" : "text-base-content/60"}`}>
                  {used}/{stage.budget} แต้ม
                  {done && used <= stage.budget && <Check aria-hidden="true" className="h-3 w-3" />}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {unfinished.length > 0 && (
        <p role="status" className="mt-2 flex items-start gap-2 rounded-field border border-warning/60 bg-warning/10 px-3 py-2 text-sm">
          <Lock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>
            <b>{stages[here]?.label}</b> ยังล็อกอยู่ ต้องใช้แต้มของ{" "}
            {unfinished.map(({ stage, index }, position) => (
              <span key={stage.label}>
                {position > 0 && ", "}
                <b>{stage.label}</b> ให้ครบก่อน (เหลือ {need[index] - stageSpent(stage)})
              </span>
            ))}{" "}
            จึงจะใส่แต้มที่คลาสนี้ได้ ตามที่เกมกำหนด
          </span>
        </p>
      )}

      {notice && (
        <p
          role="status"
          className={`mt-2 flex items-start justify-between gap-2 rounded-field border px-3 py-2 text-sm ${notice.tone === "error" ? "border-error/60 bg-error/10" : "border-info/60 bg-info/10"}`}
        >
          <span>{notice.text}</span>
          <button type="button" aria-label="ปิดข้อความ" className="btn btn-ghost btn-xs min-h-8 min-w-8" onClick={() => setNotice(null)}>
            ✕
          </button>
        </p>
      )}

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[auto_minmax(0,1fr)]">
        <div className="min-w-0">{renderBoard(shown)}</div>

        <aside ref={detailsRef} aria-live="polite" className="min-w-0 scroll-mt-16 self-start rounded-box border border-base-300 bg-base-100/80 p-3 xl:sticky xl:top-20">
          {picked !== null && tree.skills[picked] ? detail(picked) : <p className="text-sm text-base-content/60">เลือกสกิลจากแผนผังเพื่อดูคำอธิบาย เลเวลสูงสุด SP และสกิลที่ต้องมีก่อน</p>}
        </aside>
      </div>
    </section>
  );
}

/** Splits the game's description lines into the level table, "label : text" rows and plain paragraphs. */
function DescriptionLines({ lines, level }: { lines: string[]; level: number }) {
  return (
    <div className="grid gap-1 text-sm">
      {lines.map((line, index) => {
        if (/^Requirement\s*:/i.test(line)) return null;
        const levelRow = /^\[Lv\s*(\d+)\]\s*:\s*(.*)$/.exec(line);
        if (levelRow) {
          const here = Number(levelRow[1]) === level;
          return (
            <div key={index} className={`grid grid-cols-[3.25rem_1fr] gap-2 rounded-field px-1.5 py-0.5 ${here ? "bg-primary/15 font-semibold" : ""}`}>
              <span className="hud-mono text-xs tabular-nums text-base-content/60">Lv {levelRow[1]}</span>
              <span>{levelRow[2]}</span>
            </div>
          );
        }
        const labelled = /^([^:]{1,24}?)\s*:\s*(.+)$/.exec(line);
        if (labelled) {
          return (
            <p key={index} className="whitespace-pre-wrap">
              <span className="text-base-content/60">{labelled[1]}</span> {labelled[2]}
            </p>
          );
        }
        return (
          <p key={index} className="whitespace-pre-wrap">
            {line}
          </p>
        );
      })}
    </div>
  );
}

function SkillDetail({
  tree,
  id,
  skill,
  job,
  levels,
  lines,
  loading,
  controls,
}: {
  tree: SkillTreeFile;
  id: number;
  skill: SkillInfo;
  job: SimJob;
  levels: SkillLevels;
  lines?: string[];
  loading: boolean;
  /** The +/− (and Max) of the skill, so it can be raised from its own details. */
  controls: React.ReactNode;
}) {
  const max = maxLevelFor(skill, job.jt);
  const level = levels[id] ?? 0;
  const needs = needsFor(skill, job.jt);
  const sp = skill.sp?.slice(0, max);

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-3">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-field border border-base-300 bg-base-200">
          <SkillIcon tree={tree} skill={skill} size={48} />
        </span>
        <div className="min-w-0 leading-tight">
          <h3 className="text-lg font-bold">{skill.n}</h3>
          <p className="hud-mono text-[11px] text-base-content/60">
            {skill.q ? "ได้จากเควส ไม่ใช้แต้ม" : `Lv ${level}/${max}`} · {skill.k}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-field bg-base-200/60 p-2">
        <span className="hud-mono text-[11px] font-semibold uppercase tracking-wider text-base-content/60">ใส่แต้ม</span>
        {controls}
      </div>

      {!skill.q && skill.aw && (
        <div>
          <h4 className="hud-mono text-[11px] font-semibold uppercase tracking-wider text-base-content/60">เลเวลสูงสุด</h4>
          <ul className="mt-1 flex flex-wrap gap-1.5 text-xs">
            {[
              { label: "ไม่ Awakened", value: skill.max, on: job.tier !== "awakened" },
              { label: "Awakened", value: job.tier === "awakened" ? max : skill.aw, on: job.tier === "awakened" },
            ].map((row) => (
              <li key={row.label} className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${row.on ? "border-primary bg-primary/15 font-bold" : "border-base-300 text-base-content/70"}`}>
                {row.label === "Awakened" && <Sparkles aria-hidden="true" className="h-3 w-3" />}
                {row.label} <span className="hud-mono tabular-nums">Lv {row.value}</span>
                {row.on && <span className="text-[10px] font-normal">(อาชีพที่เลือก)</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {needs.length > 0 && (
        <div>
          <h4 className="hud-mono text-[11px] font-semibold uppercase tracking-wider text-base-content/60">ต้องมีก่อน</h4>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {needs.map(([needId, need]) => {
              const ok = (levels[needId] ?? 0) >= need;
              return (
                <li key={needId} className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${ok ? "border-success/60 bg-success/10 text-success" : "border-base-300"}`}>
                  {ok && <Check aria-hidden="true" className="h-3 w-3" />}
                  {tree.skills[needId]?.n ?? needId} Lv {need}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {sp && (
        <div>
          <h4 className="hud-mono text-[11px] font-semibold uppercase tracking-wider text-base-content/60">SP ที่ใช้</h4>
          <ol className="mt-1 flex flex-wrap gap-1">
            {sp.map((value, index) => (
              <li key={index} className={`hud-mono rounded-field border px-1.5 py-0.5 text-[11px] tabular-nums ${index + 1 === level ? "border-primary bg-primary/15 font-bold" : "border-base-300 text-base-content/70"}`}>
                {index + 1}: {value}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div>
        <h4 className="hud-mono text-[11px] font-semibold uppercase tracking-wider text-base-content/60">คำอธิบายจากเกม</h4>
        {loading ? (
          <p className="mt-1 text-sm text-base-content/60">กำลังโหลด…</p>
        ) : lines && lines.length ? (
          <div className="mt-1">
            <DescriptionLines lines={lines} level={level} />
          </div>
        ) : (
          <p className="mt-1 text-sm text-base-content/60">ไม่มีคำอธิบาย</p>
        )}
      </div>
    </div>
  );
}
