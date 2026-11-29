"use client";

import { useState } from "react";
import { Check, ChevronRight, Lock, Minus, Plus, RotateCcw, ScrollText, Sparkles, TriangleAlert } from "lucide-react";
import { SimJob, SkillStage, TAB_LABEL } from "@/data/simJobs";
import type { SkillInfo, SkillTreeFile } from "@/types/skillTree";
import { SkillLevels, canLower, maxLevelFor, needsFor, needsMet, planRaise, skillPointsSpent, slotsOf } from "@/utils/statusSim";
import { useSkillDescriptions } from "./useSkillTree";

const COLUMNS = 7;
/* A cell is wider than its two buttons side by side, so the buttons of neighbouring skills never touch. */
const CELL_W = 96;
const CELL_H = 142;
const ICON = 36;
/** Where the middle of an icon sits below the top of its cell. */
const ICON_MIDDLE = 32;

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

  const spent = skillPointsSpent(tree, levels);
  const left = total - spent;
  const here = Math.min(stageIndex, stages.length - 1);
  const shown = stages[here]?.tabs ?? [];
  const place = (slot: number) => ({ left: (slot % COLUMNS) * CELL_W, top: Math.floor(slot / COLUMNS) * CELL_H });

  /** The skills the job has, in every tab of its line. */
  const available = new Set(job.tabs.flatMap((jt) => slotsOf(tree, jt).map(([, id]) => id)));

  const change = (id: number, delta: 1 | -1) => {
    if (delta < 0) {
      const now = levels[id] ?? 0;
      const next = { ...levels };
      if (now <= 1) delete next[id];
      else next[id] = now - 1;
      setNotice(null);
      onChange(next);
      return;
    }
    // A click on a skill whose needs are not met raises those first, with the points the whole chain takes.
    const plan = planRaise(tree, id, job.jt, levels, available);
    if ("error" in plan) {
      setNotice({ tone: "error", text: plan.error });
      return;
    }
    if (plan.cost > left) {
      setNotice({ tone: "error", text: `ต้องใช้ ${plan.cost} แต้ม (รวมสกิลที่ต้องมีก่อน) แต่เหลือ ${left}` });
      return;
    }
    onChange(plan.levels);
    const extra = plan.steps.filter((step) => step.id !== id);
    setNotice(
      extra.length
        ? { tone: "info", text: `เพิ่มสกิลที่ต้องมีก่อนให้: ${extra.map((step) => `${tree.skills[step.id]?.n} Lv ${step.from}→${step.to}`).join(", ")} (ใช้ ${plan.cost} แต้ม)` }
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
  const stageSpent = (stage: SkillStage) => stage.tabs.reduce((sum, jt) => sum + tabPoints(jt), 0);
  /** Classes before the one on screen that have points left over: in the game they must be used up before changing job. */
  const unfinished = stages.slice(0, Math.max(here, 0)).filter((stage) => stageSpent(stage) < stage.budget);


  /** The controls of one skill: a +/− pair, or one switch for a skill the game gives for a quest. */
  const stepper = (id: number, skill: SkillInfo, compact: boolean) => {
    const level = levels[id] ?? 0;
    const max = maxLevelFor(skill, job.jt);
    const size = compact ? "min-h-9 min-w-9" : "min-h-11 min-w-11";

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
          className={`btn btn-sm gap-1 ${compact ? "min-h-9 px-2 text-[11px]" : "min-h-11"} ${on ? "btn-success" : "btn-outline"}`}
        >
          <ScrollText aria-hidden="true" className="h-3.5 w-3.5" />
          {on ? "เรียนแล้ว" : "เควส"}
        </button>
      );
    }

    return (
      <div className="flex items-center gap-1.5">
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
      </div>
    );
  };

  const detail = (id: number) => {
    const skill = tree.skills[id];
    return skill ? <SkillDetail tree={tree} id={id} skill={skill} job={job} levels={levels} lines={descriptions?.[id]} loading={descriptions === null} /> : null;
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

        {/* A phone gets a list, which is easier to read and to tap than a seven-column grid. */}
        <ul className="grid gap-2 sm:hidden">
          {slots.map(([, id]) => {
            const skill = tree.skills[id];
            if (!skill) return null;
            const level = levels[id] ?? 0;
            const max = maxLevelFor(skill, job.jt);
            const open = needsMet(tree, skill, job.jt, levels);
            const state = stateOf(level, max, open);
            return (
              <li key={id} className={`rounded-box border-2 p-2 ${FRAME[state]}`}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPicked(picked === id ? null : id)}
                    aria-expanded={picked === id}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-field bg-base-100">
                      <SkillIcon tree={tree} skill={skill} dim={state === "locked"} />
                      {state === "locked" && <Lock aria-hidden="true" className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-base-100 p-0.5 text-base-content/70" />}
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className="flex items-center gap-1.5 truncate text-sm font-bold">
                        {merged && <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${dot(id)}`} />}
                        {skill.n}
                      </span>
                      <span className="block truncate text-[11px] text-base-content/60">
                        {state === "locked" ? `ต้องมี ${missing(tree, skill, job.jt, levels)}` : skill.q ? "ได้จากเควส ไม่ใช้แต้ม" : skill.aw && skill.aw > max ? `สูงสุด ${max} · Awakened ได้ถึง ${skill.aw}` : `เลเวลสูงสุด ${max}`}
                      </span>
                    </span>
                  </button>
                  {stepper(id, skill, false)}
                </div>
                {picked === id && <div className="mt-2 border-t border-base-300 pt-2">{detail(id)}</div>}
              </li>
            );
          })}
        </ul>

        <div className="hidden min-w-0 sm:block">
          <div className="overflow-x-auto rounded-box border border-base-300 bg-base-200/50 p-2">
            <div className="relative mx-auto" style={{ width: COLUMNS * CELL_W, height: rows * CELL_H }}>
              {/* Lines from a skill to the skills in this tab that need it. */}
              <svg aria-hidden="true" className="absolute inset-0" width={COLUMNS * CELL_W} height={rows * CELL_H}>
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
                        x1={a.left + CELL_W / 2}
                        y1={a.top + ICON_MIDDLE}
                        x2={b.left + CELL_W / 2}
                        y2={b.top + ICON_MIDDLE}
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
                  <div key={id} className="absolute flex flex-col items-center" style={{ left: x, top: y, width: CELL_W, height: CELL_H }}>
                    {merged && <span aria-hidden="true" className={`absolute left-1/2 top-0 h-1 w-8 -translate-x-1/2 rounded-full ${dot(id)}`} />}
                    <button
                      type="button"
                      onClick={() => setPicked(id)}
                      aria-label={`${skill.n} ดูรายละเอียด`}
                      aria-pressed={picked === id}
                      title={state === "locked" ? `ต้องมี ${missing(tree, skill, job.jt, levels)}` : skill.aw && skill.aw > max ? `${skill.n} · สูงสุด ${max} (Awakened ได้ถึง ${skill.aw})` : skill.n}
                      className={`relative mt-1.5 flex h-[3.2rem] w-[3.2rem] items-center justify-center rounded-field border-2 transition-[border-color,box-shadow] ${FRAME[state]} ${
                        picked === id ? "ring-2 ring-primary ring-offset-2 ring-offset-base-200" : related.has(id) ? "ring-2 ring-accent ring-offset-2 ring-offset-base-200" : ""
                      } ${state === "started" || state === "maxed" ? "shadow-[0_0_14px_color-mix(in_oklab,var(--color-primary)_35%,transparent)]" : ""}`}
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
                    <span className="mt-3.5 line-clamp-2 w-full px-1 text-center text-[11px] leading-tight">{skill.n}</span>
                    <div className="mt-auto pb-1">{stepper(id, skill, true)}</div>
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

  return (
    <section aria-label="Skill tree" className="sim-hud p-3 sm:p-5">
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
          const done = used >= stage.budget;
          const on = index === here;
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
                <span className="text-sm font-bold leading-tight">{stage.label}</span>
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
          <TriangleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>
            ยังใช้แต้มของ{" "}
            {unfinished.map((stage, index) => (
              <span key={stage.label}>
                {index > 0 && ", "}
                <b>{stage.label}</b> (เหลือ {stage.budget - stageSpent(stage)})
              </span>
            ))}{" "}
            ไม่ครบ ในเกมต้องใช้แต้มของคลาสเดิมให้หมดก่อนเปลี่ยนอาชีพ แต่ใส่แต้มที่คลาสนี้ไว้ก่อนได้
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

      <div className="mt-3 grid gap-4 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div className="min-w-0">{renderBoard(shown)}</div>

        <aside aria-live="polite" className="hidden min-w-0 self-start rounded-box border border-base-300 bg-base-100/80 p-3 sm:block lg:sticky lg:top-20">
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
}: {
  tree: SkillTreeFile;
  id: number;
  skill: SkillInfo;
  job: SimJob;
  levels: SkillLevels;
  lines?: string[];
  loading: boolean;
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
