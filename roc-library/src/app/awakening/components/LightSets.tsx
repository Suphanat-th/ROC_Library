"use client";

import { useEffect, useState } from "react";
import { Check, RotateCcw, Undo2 } from "lucide-react";
import { AWAKENING_LIGHTS_KEY, AWAKENING_LIGHT_SET_KEY, CHURCH_WARPS, LIGHT_SETS, MAPS, NPCS } from "@/data/awakening";
import QuestMap, { type MapPin } from "./QuestMap";

const store = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
};

/** The Stone of Light part: the player picks the Light set the game gave them, then ticks its five lights off in
    order while the map points at the next one. */
export default function LightSets() {
  const [setId, setSetId] = useState<1 | 2>(1);
  /** lights collected, from the first */
  const [got, setGot] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is read only after hydration
    if (localStorage.getItem(AWAKENING_LIGHT_SET_KEY) === "2") setSetId(2);
    const n = Number(localStorage.getItem(AWAKENING_LIGHTS_KEY) ?? "0");
    if (Number.isInteger(n)) setGot(Math.min(Math.max(n, 0), 5));
  }, []);

  const set = LIGHT_SETS.find((s) => s.id === setId) ?? LIGHT_SETS[0];
  const total = set.lights.length;

  const saveGot = (n: number) => {
    setGot(n);
    store(AWAKENING_LIGHTS_KEY, String(n));
  };
  const choose = (id: 1 | 2) => {
    if (id === setId) return;
    setSetId(id);
    store(AWAKENING_LIGHT_SET_KEY, String(id));
    // the lights of the other set do not count
    saveGot(0);
  };

  const pins: MapPin[] = [
    ...CHURCH_WARPS.map((w) => ({ ...w, title: "Warp" })),
    { x: NPCS.altar.x, y: NPCS.altar.y, label: "A", tone: "gold", title: NPCS.altar.name },
    ...set.lights.map((l, i) => ({
      ...l,
      label: String(i + 1),
      tone: set.tone,
      state: i < got ? ("done" as const) : i === got ? ("next" as const) : undefined,
      title: `แสงจุดที่ ${i + 1}`,
    })),
  ];
  const next = set.lights[got];

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <QuestMap map={MAPS.church} pins={pins} />
      <div className="space-y-3">
        <div>
          <p className="mb-1.5 text-sm font-bold text-base-content">1. ได้ชุดไหน (ดูจากแสงแรกที่ขึ้น)</p>
          <div role="radiogroup" aria-label="Light set ที่ได้" className="grid grid-cols-2 gap-2">
            {LIGHT_SETS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={s.id === setId}
                onClick={() => choose(s.id)}
                className={`btn min-h-12 ${s.id === setId ? (s.tone === "red" ? "btn-error" : "btn-info") : "btn-outline"}`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-bold text-base-content">
            2. เก็บตามลำดับ <span className="font-normal text-base-content/70">({got}/{total})</span>
          </p>
          <ol className="space-y-1">
            {set.lights.map((l, i) => (
              <li
                key={i}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
                  i === got ? "bg-primary/15 font-bold text-base-content" : i < got ? "text-base-content/50" : "text-base-content"
                }`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                  {i < got ? <Check aria-label="เก็บแล้ว" className="h-4 w-4 text-success" /> : <span className="font-black">{i + 1}</span>}
                </span>
                <span className="font-mono">
                  {l.x}, {l.y}
                </span>
                {i === got && <span className="ml-auto text-xs font-normal text-primary">จุดถัดไป</span>}
              </li>
            ))}
          </ol>
        </div>

        <div className="flex flex-wrap gap-2">
          {next ? (
            <button type="button" className="btn btn-primary min-h-12 flex-1 gap-2" onClick={() => saveGot(got + 1)}>
              <Check aria-hidden className="h-5 w-5" /> เก็บจุดที่ {got + 1} แล้ว
            </button>
          ) : (
            <p className="flex min-h-12 flex-1 items-center justify-center rounded-lg bg-success/15 font-bold text-base-content">
              เก็บครบ {total} จุด กลับไปคุยกับ The Forgotten Sage
            </p>
          )}
          <button type="button" className="btn btn-ghost min-h-12 gap-1" onClick={() => saveGot(got - 1)} disabled={got === 0}>
            <Undo2 aria-hidden className="h-4 w-4" /> ย้อน
          </button>
          <button type="button" className="btn btn-ghost min-h-12 gap-1" onClick={() => saveGot(0)} disabled={got === 0}>
            <RotateCcw aria-hidden className="h-4 w-4" /> เริ่มใหม่
          </button>
        </div>

        <p className="text-xs text-base-content/60">
          พิกัด (x, y) ใน gl_church อ่านจากแผนที่ จึงเป็นค่าโดยประมาณ · A = {NPCS.altar.name} · จุดแดงเล็ก = ทางเข้าออก
        </p>
      </div>
    </div>
  );
}
