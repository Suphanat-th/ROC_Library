"use client";

import { useEffect, useState } from "react";
import { Check, ChevronRight, ImageDown, LoaderCircle, Network, RotateCcw, SlidersHorizontal } from "lucide-react";
import { SIM_AWAKEN_NOTE, SIM_JOBS, SIM_JOB_BY_ID, SIM_TIER_LABEL, jobLine, lineageOf, stagesOf } from "@/data/simJobs";
import { STAT_NAMES } from "@/data/statusSimData";
import type { CostumeIndex } from "@/types/costume";
import { SkillLevels, fitSkillLevels, fitStats, maxLevelFor, overBudget, skillPoints, skillPointsSpent, slotsOf, stageSpent, statCapAt, statusPointsAt, totalSpent } from "@/utils/statusSim";
import JobPicker, { PickerJob } from "../costume/JobPicker";
import NumberBox from "./NumberBox";
import SkillTreePanel from "./SkillTreePanel";
import StatusPanel from "./StatusPanel";
import { renderBuildImage } from "./buildImage";
import { useSkillTree } from "./useSkillTree";

export type SimPart = "status" | "skill";

const DEFAULT_JOB = "knight";
const ONES = [1, 1, 1, 1, 1, 1];

/** The pictures of the jobs come from the Costume simulator's index; without it the chooser still works, only without pictures. */
function usePickerData(): { jobs: PickerJob[]; index: CostumeIndex | null } {
  const [index, setIndex] = useState<CostumeIndex | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/assets/json/CostumeIndex.json")
      .then((res) => (res.ok ? (res.json() as Promise<CostumeIndex>) : null))
      .then((file) => !cancelled && setIndex(file))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const jobs = SIM_JOBS.map((job): PickerJob => {
    const bodyName = index?.jobs.find((entry) => entry.id === job.costume)?.body[job.gender];
    // Every job is offered to both genders of the chooser; the one body it has stands for it.
    return { id: job.id, label: job.label, tier: job.tier, family: job.family, genders: ["m", "f"], body: bodyName ? { [job.gender]: bodyName } : {} };
  });
  return { jobs, index };
}

/** The colour of each stat in the Build image: the dark-mode tokens of globals.css (the picture is always dark). */
const STAT_IMAGE_COLOUR = ["#f87171", "#38bdf8", "#facc15", "#a78bfa", "#4ade80", "#fb923c"];

/**
 * One of the two buttons under the job bar, each a glowing screen with the points still free in a part. It is the tab that
 * opens that part, so it looks like a button (an icon, the part's name, a cue that says "open" or "now showing") and the
 * budget of both parts is always in view.
 */
function Readout({
  part,
  active,
  title,
  caption,
  left,
  spent,
  total,
  onPick,
}: {
  part: SimPart;
  active: boolean;
  title: string;
  caption: string;
  left: number;
  spent: number;
  total: number;
  onPick: () => void;
}) {
  const Icon = part === "status" ? SlidersHorizontal : Network;
  return (
    <button
      type="button"
      role="tab"
      id={`tab-${part}`}
      aria-selected={active}
      aria-controls={`panel-${part}`}
      onClick={onPick}
      className={`sim-screen group flex min-w-0 cursor-pointer items-center gap-3 p-3 text-left transition-[opacity,box-shadow,transform] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.99] sm:p-4 ${
        active ? "ring-2 ring-primary ring-offset-2 ring-offset-base-200" : "opacity-80 hover:-translate-y-0.5 hover:opacity-100"
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-field border text-sky-100 ${active ? "border-sky-300 bg-sky-400/30" : "border-sky-300/40 bg-sky-400/10"}`}
      >
        <Icon className="h-6 w-6" />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-base font-black text-sky-50 sm:text-lg">{title}</span>
        <span className="hud-mono block text-[11px] text-sky-200/75">
          {caption} · ใช้แล้ว {spent.toLocaleString()} / {total.toLocaleString()}
        </span>
        <span
          className={`hud-mono mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
            active ? "bg-primary text-primary-content" : "bg-sky-400/20 text-sky-100 group-hover:bg-sky-400/35"
          }`}
        >
          {active ? (
            <>
              <Check aria-hidden="true" className="h-3 w-3" /> กำลังดูอยู่
            </>
          ) : (
            <>
              แตะเพื่อเปิด <ChevronRight aria-hidden="true" className="h-3 w-3" />
            </>
          )}
        </span>
      </span>
      <span className="shrink-0 text-right leading-none">
        <span className="sim-digits hud-mono block text-3xl font-bold tabular-nums sm:text-4xl" aria-label={`แต้มที่เหลือ ${left}`}>
          {left.toLocaleString()}
        </span>
        <span className="hud-mono mt-1 block text-[10px] text-sky-200/70">แต้มที่เหลือ</span>
      </span>
    </button>
  );
}

/**
 * The Status & Skill simulator: pick a job and its Base and Job level, then spend status points (Status part) and skill
 * points (Skill tree part). Nothing is saved: the page starts again when it is opened.
 */
export default function StatusSkillSim({ initialPart }: { initialPart: SimPart }) {
  const [part, setPartState] = useState<SimPart>(initialPart);
  const [jobId, setJobId] = useState(DEFAULT_JOB);
  const job = SIM_JOB_BY_ID.get(jobId) ?? SIM_JOB_BY_ID.get(DEFAULT_JOB)!;
  const [baseLevel, setBaseLevel] = useState(job.baseCap);
  const [jobLevel, setJobLevel] = useState(job.jobCap);
  const [stats, setStats] = useState<number[]>(ONES);
  const [skills, setSkills] = useState<SkillLevels>({});

  const tree = useSkillTree();
  const { jobs: pickerJobs, index: costumeIndex } = usePickerData();
  const [imageState, setImageState] = useState<"idle" | "busy" | "error">("idle");

  /** Both addresses open the same page: moving between the parts changes the address without leaving it. */
  const setPart = (next: SimPart) => {
    setPartState(next);
    window.history.replaceState(null, "", `/${next}`);
  };

  const changeJob = (id: string) => {
    const next = SIM_JOB_BY_ID.get(id);
    if (!next || next.id === jobId) return;
    // A newly chosen job starts at its highest Base and Job level.
    const base = next.baseCap;
    const level = next.jobCap;
    setJobId(id);
    setBaseLevel(base);
    setJobLevel(level);
    setStats(fitStats(stats, base));
    if (tree) {
      const fitted = fitSkillLevels(tree, next, skills);
      setSkills(skillPointsSpent(tree, fitted) > skillPoints(next, level) ? {} : fitted);
    }
  };

  const changeBase = (value: number) => {
    setBaseLevel(value);
    setStats(fitStats(stats, value));
  };

  const changeJobLevel = (value: number) => {
    setJobLevel(value);
    if (tree && (skillPointsSpent(tree, skills) > skillPoints(job, value) || overBudget(tree, stagesOf(job, value), skills))) setSkills({});
  };

  /** Saves the whole simulator, as it stands, as one picture (see GLOSSARY, Build image). */
  const saveImage = async () => {
    if (!tree) return;
    setImageState("busy");
    try {
      const stages = stagesOf(job, jobLevel).map((stage) => ({
        label: stage.label,
        used: stageSpent(tree, stage, skills),
        budget: stage.budget,
        skills: stage.tabs
          .flatMap((jt) => slotsOf(tree, jt))
          .map(([slot, id]) => ({ slot, id, info: tree.skills[id], level: skills[id] ?? 0 }))
          .filter((entry) => entry.info && entry.level > 0)
          .map((entry) => ({ slot: entry.slot, name: entry.info.n, level: entry.level, max: maxLevelFor(entry.info, job.jt), icon: entry.info.i, quest: !!entry.info.q })),
      }));
      const bodyName = costumeIndex?.jobs.find((entry) => entry.id === job.costume)?.body[job.gender];
      const blob = await renderBuildImage({
        jobName: job.label,
        jobLine: jobLine(job),
        baseLevel,
        jobLevel,
        stats: STAT_NAMES.map((name, index) => ({ name, value: stats[index], colour: STAT_IMAGE_COLOUR[index] })),
        statCap: statCapAt(baseLevel),
        statusUsed: statusSpent,
        statusTotal,
        skillUsed: skillSpent,
        skillTotal,
        stages,
        icons: tree.icons,
        portrait: bodyName ? { gender: job.gender, bodyName } : undefined,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = `${job.label.replace(/\s+/g, "_")}_Base${baseLevel}_Job${jobLevel}.png`;
      link.href = url;
      link.rel = "noopener";
      link.style.display = "none";
      // Android Chrome ignores a click on a link that is not in the page.
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setImageState("idle");
    } catch {
      setImageState("error");
    }
  };

  const reset = () => {
    setBaseLevel(job.baseCap);
    setJobLevel(job.jobCap);
    setStats(ONES);
    setSkills({});
  };

  const statusTotal = statusPointsAt(baseLevel);
  const statusSpent = totalSpent(stats);
  const skillTotal = skillPoints(job, jobLevel);
  const skillSpent = tree ? skillPointsSpent(tree, skills) : 0;

  return (
    <main className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-4 p-3 sm:p-5">
      <header className="grid gap-1">
        <p className="hud-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">Ragnarok Online Classic · Simulator</p>
        <h1 className="text-2xl font-black leading-tight sm:text-3xl">Status &amp; Skill ROC</h1>
        <p className="hidden text-sm text-base-content/70 sm:block">
          จำลองการอัพสเตตัสและสกิลของทุกสายอาชีพ · ค่าที่กรอกไม่ถูกบันทึก ปิดหน้าแล้วเริ่มใหม่
        </p>
      </header>

      <section aria-label="อาชีพและเลเวล" className="sim-hud grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-stretch sm:p-4">
        <div className="grid min-w-0 [&>button]:h-full">
          <div className="contents">
            <JobPicker
              featured
              jobs={pickerJobs}
              gender="m"
              value={job.id}
              onChange={changeJob}
              tierLabels={SIM_TIER_LABEL}
              lineage={lineageOf}
              lineageNote={SIM_AWAKEN_NOTE}
              lineOf={(id) => {
                const entry = SIM_JOB_BY_ID.get(id);
                return entry ? jobLine(entry) : undefined;
              }}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid content-between gap-1.5 rounded-box border border-primary/25 bg-base-200/40 p-2.5">
            <span className="hud-mono text-[11px] font-semibold uppercase tracking-wider text-base-content/60">
              Base Lv <span className="font-normal normal-case text-base-content/50">/ {job.baseCap}</span>
            </span>
            <NumberBox large value={baseLevel} min={1} max={job.baseCap} onCommit={changeBase} label="Base level" className="w-full sm:w-24" />
          </label>
          <label className="grid content-between gap-1.5 rounded-box border border-primary/25 bg-base-200/40 p-2.5">
            <span className="hud-mono text-[11px] font-semibold uppercase tracking-wider text-base-content/60">
              Job Lv <span className="font-normal normal-case text-base-content/50">/ {job.jobCap}</span>
            </span>
            <NumberBox large value={jobLevel} min={1} max={job.jobCap} onCommit={changeJobLevel} label="Job level" className="w-full sm:w-24" />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-1 sm:content-stretch">
          <button type="button" className="btn btn-primary min-h-11 sm:flex-1" onClick={saveImage} disabled={!tree || imageState === "busy"} title="บันทึกภาพรวมของ Simulator เป็นรูป PNG">
            {imageState === "busy" ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : <ImageDown aria-hidden="true" className="h-4 w-4" />}
            {imageState === "busy" ? "กำลังสร้างรูป…" : "Export Image"}
          </button>
          <button type="button" className="btn btn-ghost min-h-11 border border-base-content/20 sm:flex-1" onClick={reset} title="คืนเลเวลเป็นค่าสูงสุดและเอาแต้มทั้งหมดออก">
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            เริ่มใหม่
          </button>
        </div>
        {imageState === "error" && (
          <p role="alert" className="text-sm text-error sm:col-span-full">
            สร้างรูปไม่สำเร็จ ลองอีกครั้ง
          </p>
        )}
      </section>

      <div role="tablist" aria-label="เลือกส่วนของ Simulator" className="grid gap-3 sm:grid-cols-2">
        <Readout
          part="status"
          active={part === "status"}
          title="Simulator Status"
          caption="แจกสเตตัส"
          left={statusTotal - statusSpent}
          spent={statusSpent}
          total={statusTotal}
          onPick={() => setPart("status")}
        />
        <Readout
          part="skill"
          active={part === "skill"}
          title="Simulator Skill Tree"
          caption="แจกสกิล"
          left={skillTotal - skillSpent}
          spent={skillSpent}
          total={skillTotal}
          onPick={() => setPart("skill")}
        />
      </div>

      <div role="tabpanel" id={`panel-${part}`} aria-labelledby={`tab-${part}`}>
        {part === "status" && <StatusPanel job={job} baseLevel={baseLevel} jobLevel={jobLevel} stats={stats} onChange={setStats} />}

        {part === "skill" &&
          (tree ? (
            <SkillTreePanel key={job.id} tree={tree} job={job} levels={skills} total={skillTotal} stages={stagesOf(job, jobLevel)} onChange={setSkills} />
          ) : tree === false ? (
            <p className="text-error">โหลดข้อมูลสกิลไม่สำเร็จ (public/assets/json/SkillTree.json) รัน scripts/extract-skill-tree.mjs ก่อน</p>
          ) : (
            <div className="sim-hud min-h-48 animate-pulse" aria-busy="true" />
          ))}
      </div>
    </main>
  );
}
