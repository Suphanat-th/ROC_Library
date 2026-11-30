"use client";

import { useRef, useState } from "react";
import { ChevronRight, ChevronsUpDown, X } from "lucide-react";
import { BodyNames, CostumeGender } from "@/types/costume";
import SpriteThumb from "./SpriteThumb";

/** The main jobs (the first job of each line), in the order the game lists them. Each job of the index names its own. */
export const MAIN_JOBS = ["Novice", "Swordman", "Acolyte", "Magician", "Merchant", "Archer", "Thief", "Taekwon", "Ninja", "Gunslinger"];

/** What the chooser needs of a job; the Costume simulator's own jobs fit it, and so do the Status & Skill simulator's. */
export interface PickerJob {
  id: string;
  label: string;
  tier: string;
  family?: string;
  genders: CostumeGender[];
  body: BodyNames;
}

const TIER_LABEL: Record<string, string> = {
  class12: "Class 1-2",
  high: "High / Awakened",
  extended: "Extended",
};

/** The edge of a job's card by tier when the jobs are drawn as paths, so an Awakened job stands out from the High Class job of the same name. */
const TIER_EDGE: Record<string, string> = {
  awakened: "border-accent/70",
};

/** A job and the jobs it grows into (Swordman → Knight → Lord Knight). */
export interface LineageNode {
  id: string;
  children: LineageNode[];
}

const leavesOf = (node: LineageNode): number => (node.children.length ? node.children.reduce((sum, child) => sum + leavesOf(child), 0) : 1);
const depthOf = (node: LineageNode): number => 1 + Math.max(0, ...node.children.map(depthOf));

/** Where each job of a tree sits on the grid: its column (depth), first row and how many rows it spans. */
function placeTree(node: LineageNode, depth = 0, row = 0, out: { id: string; depth: number; row: number; span: number }[] = []) {
  out.push({ id: node.id, depth, row, span: leavesOf(node) });
  let at = row;
  for (const child of node.children) {
    placeTree(child, depth + 1, at, out);
    at += leavesOf(child);
  }
  return out;
}

const bodyOf = (job: PickerJob, gender: CostumeGender) => job.body[gender] ?? job.body[gender === "m" ? "f" : "m"];

/**
 * Chooses a job: a button showing the job now chosen opens a window with the main jobs on the left (each with a
 * picture) and, for the main job picked there, the jobs of its line on the right. Written apart from the Costume
 * simulator so a stat simulator can use the same chooser.
 */
export default function JobPicker({
  jobs,
  gender,
  value,
  onChange,
  tierLabels = TIER_LABEL,
  lineage,
  lineageNote,
  lineOf,
  featured = false,
}: {
  jobs: PickerJob[];
  gender: CostumeGender;
  value: string;
  onChange: (id: string) => void;
  /** The words under a job's name, by tier. */
  tierLabels?: Record<string, string>;
  /** When given, the jobs of a main job are drawn as the paths that lead to them, left to right, instead of one grid. */
  lineage?: (family: string) => LineageNode[];
  /** A note under the paths of a main job. */
  lineageNote?: string;
  /** Draws the button that opens the chooser large, with the job's picture and a "change" cue, for a page whose first act is choosing a job. */
  featured?: boolean;
  /** The path that leads to a job (such as "Swordman → Knight"), shown on its card instead of the tier. */
  lineOf?: (jobId: string) => string | undefined;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const current = jobs.find((job) => job.id === value);
  const [family, setFamily] = useState(current?.family ?? MAIN_JOBS[0]);

  const linesOf = (name: string) => jobs.filter((job) => job.family === name);
  const picture = (job: PickerJob, size: number) => {
    const body = bodyOf(job, gender);
    return body ? <SpriteThumb gender={job.body[gender] ? gender : gender === "m" ? "f" : "m"} bodyName={body} size={size} /> : null;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setFamily(current?.family ?? family);
          setOpen(true);
          dialogRef.current?.showModal();
        }}
        aria-haspopup="dialog"
        className={
          featured
            ? "group flex min-h-20 w-full cursor-pointer items-center gap-3 rounded-box border-2 border-primary/70 bg-gradient-to-r from-primary/15 via-base-100 to-base-100 px-3 py-2 text-left shadow-[0_0_24px_color-mix(in_oklab,var(--color-primary)_28%,transparent)] transition-[border-color,box-shadow] hover:border-primary hover:shadow-[0_0_32px_color-mix(in_oklab,var(--color-primary)_40%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            : "flex min-h-14 w-full items-center gap-3 rounded-field border border-base-300 bg-base-100 px-3 text-left hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-primary"
        }
      >
        <span className={`flex shrink-0 items-center justify-center rounded-field bg-base-200 ${featured ? "h-16 w-16" : "h-12 w-12"}`}>{current && picture(current, featured ? 60 : 48)}</span>
        <span className="min-w-0 flex-1 leading-tight">
          {featured && <span className="hud-mono block text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">อาชีพที่เลือก</span>}
          <span className={`block truncate font-bold ${featured ? "text-lg font-black sm:text-xl" : "text-sm"}`}>{current?.label ?? "เลือกอาชีพ"}</span>
          <span className="block text-xs text-base-content/60">{current ? (lineOf?.(current.id) ?? `${current.family} · ${tierLabels[current.tier]}`) : ""}</span>
        </span>
        {featured ? (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-primary px-3 py-2 text-xs font-bold text-primary-content group-hover:brightness-110">
            <ChevronsUpDown aria-hidden="true" className="h-4 w-4" />
            <span className="hidden min-[400px]:inline">เปลี่ยน</span>
          </span>
        ) : (
          <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-base-content/60" />
        )}
      </button>

      <dialog ref={dialogRef} onClose={() => setOpen(false)} aria-label="เลือกอาชีพ" className="modal">
        <div className="modal-box max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto p-3 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">เลือกอาชีพ</h2>
            <form method="dialog">
              <button aria-label="ปิด" className="btn btn-circle btn-ghost btn-sm min-h-11 min-w-11">
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </form>
          </div>

          {open && (
            <div className="grid gap-4 sm:grid-cols-[11rem_1fr]">
              {/* The main jobs. */}
              <div role="tablist" aria-label="อาชีพหลัก" className="grid grid-cols-5 gap-2 sm:grid-cols-1">
                {MAIN_JOBS.map((name) => {
                  const lines = linesOf(name);
                  const first = lines[0];
                  if (!first) return null;
                  return (
                    <button
                      key={name}
                      type="button"
                      role="tab"
                      aria-selected={family === name}
                      onClick={() => setFamily(name)}
                      className={`flex flex-col items-center gap-1 rounded-box border-2 p-1.5 transition-colors sm:flex-row sm:gap-3 sm:px-2 ${
                        family === name ? "border-primary bg-primary/10" : "border-base-300 hover:border-primary/50"
                      }`}
                    >
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center">{picture(first, 48)}</span>
                      <span className="text-center text-[11px] font-semibold leading-tight sm:text-left sm:text-sm">{name}</span>
                    </button>
                  );
                })}
              </div>

              {/* The jobs of the main job picked: drawn as paths when the page gives them, else one grid. */}
              <div role="tabpanel" className="grid min-w-0 content-start gap-4">
                {lineage ? (
                  <>
                    {lineage(family).map((tree) => {
                      const placed = placeTree(tree);
                      const columns = depthOf(tree);
                      const rows = leavesOf(tree);
                      return (
                        <div key={tree.id} className="overflow-x-auto rounded-box border border-base-300 bg-base-200/40 p-3 pb-4">
                          <div className="grid items-stretch gap-x-8 gap-y-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(6.25rem, 1fr))`, gridTemplateRows: `repeat(${rows}, auto)` }}>
                            {placed.map(({ id, depth, row, span }) => {
                              const job = jobs.find((entry) => entry.id === id);
                              if (!job) return null;
                              return (
                                <div key={id} className="relative flex" style={{ gridColumn: depth + 1, gridRow: `${row + 1} / span ${span}` }}>
                                  {depth > 0 && <ChevronRight aria-hidden="true" className="absolute -left-7 top-1/2 h-5 w-5 -translate-y-1/2 text-primary" />}
                                  <button
                                    type="button"
                                    aria-pressed={job.id === value}
                                    onClick={() => {
                                      onChange(job.id);
                                      dialogRef.current?.close();
                                    }}
                                    className={`my-auto flex w-full flex-col items-center gap-1 rounded-box border-2 p-2 text-center transition-colors ${
                                      job.id === value ? "border-primary bg-primary/10" : `${TIER_EDGE[job.tier] ?? "border-base-300"} bg-base-100 hover:border-primary/50`
                                    }`}
                                  >
                                    <span className="flex h-16 w-16 items-center justify-center rounded-field bg-base-200">{picture(job, 60)}</span>
                                    <span className="text-sm font-bold leading-tight">{job.label}</span>
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                    {lineageNote && <p className="text-[11px] text-base-content/60">{lineageNote}</p>}
                  </>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-[repeat(auto-fill,minmax(8rem,1fr))]">
                    {linesOf(family).map((job) => {
                      const playable = job.genders.includes(gender);
                      return (
                        <button
                          key={job.id}
                          type="button"
                          disabled={!playable}
                          aria-pressed={job.id === value}
                          onClick={() => {
                            onChange(job.id);
                            dialogRef.current?.close();
                          }}
                          className={`flex items-center gap-3 rounded-box border-2 p-2 text-left transition-colors disabled:opacity-40 sm:flex-col sm:text-center ${
                            job.id === value ? "border-primary bg-primary/10" : "border-base-300 hover:border-primary/50"
                          }`}
                        >
                          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-field bg-base-200">{picture(job, 72)}</span>
                          <span className="min-w-0 leading-tight">
                            <span className="block text-sm font-bold">{job.label}</span>
                            <span className="block text-[11px] text-base-content/60">
                              {playable ? tierLabels[job.tier] : job.genders[0] === "m" ? "เฉพาะชาย" : "เฉพาะหญิง"}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        <form method="dialog" className="modal-backdrop">
          <button aria-label="ปิด">ปิด</button>
        </form>
      </dialog>
    </>
  );
}
