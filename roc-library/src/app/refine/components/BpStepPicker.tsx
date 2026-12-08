"use client";

/* God Furnace and God Hammer chosen step by step (GLOSSARY: God Furnace, God Hammer): one row per step of the plan, each
   with a Furnace chip, a Hammer chip and the step's chance as chosen. */

import { FURNACE_ID, FURNACE_NAME, HAMMER_ID, HAMMER_NAME, itemPicture, type BpTable } from "@/data/refineRates";
import { ItemFrame, percent } from "./parts";

const toggle = (list: number[], level: number) => (list.includes(level) ? list.filter((l) => l !== level) : [...list, level]);

function Icon({ id }: { id: number }) {
  // eslint-disable-next-line @next/next/no-img-element -- the game's 24 px item icon
  return <img src={itemPicture(id)} alt="" className="h-5 w-5 shrink-0 [image-rendering:pixelated]" />;
}

export default function BpStepPicker({
  table,
  steps,
  furnaceSteps,
  hammerSteps,
  onChange,
}: {
  table: BpTable;
  /** The levels the plan's steps start at. */
  steps: number[];
  furnaceSteps: number[];
  hammerSteps: number[];
  onChange: (furnaceSteps: number[], hammerSteps: number[]) => void;
}) {
  const needsFurnace = steps.filter((l) => table.steps[l].furnaces > 0);
  const allFurnace = needsFurnace.length > 0 && needsFurnace.every((l) => furnaceSteps.includes(l));
  const allHammer = steps.length > 0 && steps.every((l) => hammerSteps.includes(l));
  const without = (list: number[]) => list.filter((l) => !steps.includes(l));

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-xl border border-base-300 p-2.5">
          <ItemFrame src={itemPicture(FURNACE_ID, true)} alt={FURNACE_NAME} small />
          <p className="min-w-0 text-xs text-base-content/70">
            <b className="block text-sm text-base-content">{FURNACE_NAME}</b>
            ตีพลาดแล้วไม่ลดขั้น ใช้ตามจำนวนของขั้น
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-base-300 p-2.5">
          <ItemFrame src={itemPicture(HAMMER_ID, true)} alt={HAMMER_NAME} small />
          <p className="min-w-0 text-xs text-base-content/70">
            <b className="block text-sm text-base-content">{HAMMER_NAME}</b>
            ใช้โอกาสของ Hammer ตามตาราง ขั้นละ 1 อัน
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          className="btn btn-xs h-7 gap-1 rounded-lg"
          aria-pressed={allFurnace}
          disabled={needsFurnace.length === 0}
          onClick={() => onChange(allFurnace ? without(furnaceSteps) : [...without(furnaceSteps), ...needsFurnace], hammerSteps)}
        >
          <Icon id={FURNACE_ID} /> {allFurnace ? "เอา Furnace ออกทุกขั้น" : "Furnace ทุกขั้น"}
        </button>
        <button
          type="button"
          className="btn btn-xs h-7 gap-1 rounded-lg"
          aria-pressed={allHammer}
          disabled={steps.length === 0}
          onClick={() => onChange(furnaceSteps, allHammer ? without(hammerSteps) : [...without(hammerSteps), ...steps])}
        >
          <Icon id={HAMMER_ID} /> {allHammer ? "เอา Hammer ออกทุกขั้น" : "Hammer ทุกขั้น"}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-xs h-7 rounded-lg"
          disabled={!steps.some((l) => furnaceSteps.includes(l) || hammerSteps.includes(l))}
          onClick={() => onChange(without(furnaceSteps), without(hammerSteps))}
        >
          ล้าง
        </button>
      </div>

      <ol className="divide-y divide-base-200 rounded-xl border border-base-300" aria-label="ของที่ใช้แต่ละขั้น">
        {steps.map((l) => {
          const step = table.steps[l];
          const furnace = furnaceSteps.includes(l) && step.furnaces > 0;
          const hammer = hammerSteps.includes(l);
          const rate = hammer ? step.hammerRate : step.rate;
          return (
            <li key={l} className="grid grid-cols-[4.75rem_minmax(0,1fr)_minmax(0,1fr)_5.5rem] items-center gap-1.5 px-2.5 py-1.5 sm:gap-2">
              <span className="text-sm font-semibold tabular-nums">
                +{l} <span className="text-base-content/40">→</span> +{l + 1}
              </span>
              {step.furnaces > 0 ? (
                <button
                  type="button"
                  aria-pressed={furnace}
                  aria-label={`${FURNACE_NAME} ×${step.furnaces} ขั้น +${l} ไป +${l + 1}`}
                  onClick={() => onChange(toggle(furnaceSteps, l), hammerSteps)}
                  className={`flex h-8 min-w-0 items-center justify-center gap-1 rounded-lg border-2 px-1.5 text-xs font-semibold tabular-nums transition ${
                    furnace
                      ? "border-info bg-info/15"
                      : "border-base-300 text-base-content/65 grayscale hover:border-info/50 hover:grayscale-0"
                  }`}
                >
                  <Icon id={FURNACE_ID} />×{step.furnaces}
                </button>
              ) : (
                <span className="truncate text-center text-[0.7rem] text-base-content/50" title="ตีพลาดขั้นนี้ไม่ลดอยู่แล้ว">
                  ไม่ลดอยู่แล้ว
                </span>
              )}
              <button
                type="button"
                aria-pressed={hammer}
                aria-label={`${HAMMER_NAME} ขั้น +${l} ไป +${l + 1}`}
                onClick={() => onChange(furnaceSteps, toggle(hammerSteps, l))}
                className={`flex h-8 min-w-0 items-center justify-center gap-1 rounded-lg border-2 px-1.5 text-xs font-semibold transition ${
                  hammer
                    ? "border-success bg-success/15"
                    : "border-base-300 text-base-content/65 grayscale hover:border-success/50 hover:grayscale-0"
                }`}
              >
                <Icon id={HAMMER_ID} />
                Hammer
              </button>
              <span className="text-right text-sm font-semibold tabular-nums">
                {hammer && step.hammerRate !== step.rate && (
                  <span className="mr-1 text-xs font-normal text-base-content/40 line-through">{percent(step.rate)}</span>
                )}
                <span className={hammer ? "text-success" : ""}>{percent(rate)}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
