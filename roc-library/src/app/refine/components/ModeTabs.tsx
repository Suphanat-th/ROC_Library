"use client";

/* The Refine simulator's two tabs, right under the forge: ordinary equipment, or BP equipment (GLOSSARY: BP equipment),
   whose run carries on with the BP options (GLOSSARY: BP option). Each tab keeps its own plan, run and summary. */

import { Check } from "lucide-react";
import { itemPicture } from "@/data/refineRates";
import { ItemFrame } from "./parts";

export type Tool = "normal" | "bp";

const MAIN: { id: Tool; name: string; note: string; picture: number }[] = [
  { id: "normal", name: "อุปกรณ์ทั่วไป", note: "แร่ · BSB · กิจกรรม", picture: 984 },
  { id: "bp", name: "อุปกรณ์ BP", note: "Shadow · Infinity · Zodiac", picture: 805 },
];

export default function ModeTabs({ value, onChange, disabled }: { value: Tool; onChange: (tool: Tool) => void; disabled: boolean }) {
  return (
    <div className="mt-3">
      <div role="radiogroup" aria-label="ชนิดอุปกรณ์" className="grid grid-cols-2 gap-2 sm:gap-3">
        {MAIN.map((m) => {
          const chosen = value === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={chosen}
              disabled={disabled}
              onClick={() => !chosen && onChange(m.id)}
              className={`relative flex min-w-0 items-center gap-2 rounded-box sm:gap-3 border-2 px-3 py-2.5 text-left shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 sm:py-3 ${
                chosen ? "border-primary bg-primary/10 shadow-md" : "border-base-300 bg-base-100 hover:border-primary/50 hover:shadow-md"
              }`}
            >
              <ItemFrame src={itemPicture(m.picture, true)} alt="" small />
              <span className="min-w-0 flex-1 pr-4">
                <span className={`block text-sm font-bold leading-tight sm:text-lg ${chosen ? "text-primary" : ""}`}>{m.name}</span>
                <span className="mt-0.5 block text-xs leading-snug text-base-content/65 sm:text-sm">{m.note}</span>
              </span>
              <span
                aria-hidden
                className={`absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full border-2 ${
                  chosen ? "border-primary bg-primary text-primary-content" : "border-base-content/25 bg-base-100"
                }`}
              >
                {chosen && <Check className="h-3 w-3" strokeWidth={3.5} />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
