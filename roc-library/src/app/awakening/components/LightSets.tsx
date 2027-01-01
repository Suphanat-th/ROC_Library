"use client";

import { useEffect, useState } from "react";
import { Check, RotateCcw, Undo2 } from "lucide-react";
import { AWAKENING_LIGHTS_KEY, AWAKENING_LIGHT_SET_KEY, CHURCH_WARPS, LIGHT_SETS, MAPS, NPCS } from "@/data/awakening";
import QuestMap, { type MapPin } from "./QuestMap";

const teamColor = (tone: "red" | "blue") => (tone === "red" ? "#e5484d" : "#3e63dd");

const store = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
};

/** The Stone of Light part. The team (Light set) is not known at first: the map shows the first light of both teams,
    the player talks to one and the game says which team they are in; then only that team's lights are shown, one at a
    time, the next appearing once the last is ticked off. */
export default function LightSets() {
  /** the team the game gave, or null while the player has not found out yet */
  const [setId, setSetId] = useState<1 | 2 | null>(null);
  /** lights collected, from the first */
  const [got, setGot] = useState(0);

  useEffect(() => {
    const saved = localStorage.getItem(AWAKENING_LIGHT_SET_KEY);
    const n = Number(localStorage.getItem(AWAKENING_LIGHTS_KEY) ?? "0");
    const count = Number.isInteger(n) ? Math.min(Math.max(n, 0), 5) : 0;
    // an older page kept no team for the first one while lights were ticked: that was the red team
    const team = saved === "2" ? 2 : saved === "1" || count > 0 ? 1 : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is read only after hydration
    setSetId(team);
    setGot(team ? count : 0);
  }, []);

  const set = LIGHT_SETS.find((s) => s.id === setId) ?? null;
  const total = LIGHT_SETS[0].lights.length;

  const saveGot = (n: number) => {
    setGot(n);
    store(AWAKENING_LIGHTS_KEY, String(n));
  };
  const chooseTeam = (id: 1 | 2 | null) => {
    if (id === setId) return;
    setSetId(id);
    store(AWAKENING_LIGHT_SET_KEY, id === null ? null : String(id));
    // the lights of the other team do not count
    saveGot(0);
  };
  const back = () => (got > 0 ? saveGot(got - 1) : chooseTeam(null));

  // only the light to go to now is on the map (before the team is known, the first light of each team): the others
  // would only send a hurried player the wrong way
  const next = set ? set.lights[got] : undefined;
  const pins: MapPin[] = [
    ...CHURCH_WARPS.map((w) => ({ ...w, title: "Warp" })),
    { x: NPCS.altar.x, y: NPCS.altar.y, label: "A", tone: "gold", title: NPCS.altar.name },
    ...(set
      ? next
        ? [{ ...next, label: String(got + 1), tone: set.tone, state: "next" as const, title: `แสงจุดที่ ${got + 1}` }]
        : []
      : LIGHT_SETS.map((s) => ({ ...s.lights[0], label: "1", tone: s.tone, state: "next" as const, title: `${s.name} จุดที่ 1` }))),
  ];

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <QuestMap map={MAPS.church} pins={pins} />
      <div className="space-y-4">
        {!set && (
          <div className="rounded-xl border-2 border-dashed border-base-content/25 bg-base-100 p-3" aria-live="polite">
            <p className="text-sm font-bold text-base-content">1. ไปจุดที่ 1 แล้วคุยกับแสง เกมจะบอกว่าคุณอยู่ทีมไหน</p>
            <ul className="mt-2 grid grid-cols-2 gap-2">
              {LIGHT_SETS.map((s) => (
                <li key={s.id} className="rounded-lg bg-base-200 px-2.5 py-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-base-content/70">
                    <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: teamColor(s.tone) }} />
                    {s.name} · จุด 1
                  </span>
                  <span className="font-mono text-xl font-black tabular-nums text-base-content">
                    {s.lights[0].x}, {s.lights[0].y}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-base-content/60">บนแผนที่มีเลข 1 สองวง สีแดงกับสีน้ำเงิน ไปวงไหนก่อนก็ได้</p>
          </div>
        )}

        <div>
          <p className="mb-1.5 text-sm font-bold text-base-content">
            {set ? "ทีมของคุณ" : "2. รู้แล้วว่าอยู่ทีมไหน กดเลือกทีม"}
          </p>
          <div role="radiogroup" aria-label="ทีมที่ได้" className="grid grid-cols-2 gap-2">
            {LIGHT_SETS.map((s) => {
              const on = s.id === setId;
              const color = teamColor(s.tone);
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => chooseTeam(s.id)}
                  style={
                    on
                      ? { backgroundColor: color, borderColor: color, boxShadow: `0 10px 30px -12px ${color}` }
                      : { borderColor: `color-mix(in oklab, ${color} 55%, transparent)` }
                  }
                  className={`group relative flex min-h-26 items-center gap-2 overflow-hidden rounded-xl border-2 py-1 pl-1 pr-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-base-content ${
                    on ? "text-white" : "bg-base-100 text-base-content hover:bg-base-200"
                  }`}
                >
                  {/* the team's mascot stands on a soft glow of its colour */}
                  <span
                    aria-hidden
                    className="relative -my-1 flex h-28 w-28 shrink-0 items-end justify-center"
                    style={{ backgroundImage: `radial-gradient(closest-side, color-mix(in oklab, ${on ? "#fff" : color} 35%, transparent), transparent)` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/assets/images/monsterDb/${s.mascot.id}.gif`}
                      alt=""
                      loading="lazy"
                      className={`h-full w-full scale-125 object-contain [image-rendering:pixelated] transition-[filter,opacity] ${
                        on ? "drop-shadow-[0_2px_4px_rgb(0_0_0/0.45)]" : "opacity-70 grayscale-[60%] group-hover:opacity-100 group-hover:grayscale-0"
                      }`}
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-lg font-black leading-tight">
                      <span
                        aria-hidden
                        className="h-3 w-3 shrink-0 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgb(0_0_0/0.35)]"
                        style={{ backgroundColor: color }}
                      />
                      {s.name}
                    </span>
                    <span className={`block text-xs ${on ? "text-white/85" : "text-base-content/60"}`}>
                      {on ? "ทีมของคุณ" : "เลือกทีมนี้"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {set && (
        <div>
          <p className="mb-1.5 text-sm font-bold text-base-content">เก็บแสงทีละจุด</p>
          {/* the five steps at a glance: done, now, still to come (their places stay hidden until their turn) */}
          <ol className="mb-2 flex items-center gap-1.5" aria-label={`เก็บแล้ว ${got} จาก ${total} จุด`}>
            {set.lights.map((_, i) => (
              <li key={i} className="flex flex-1 items-center">
                <span
                  className={`flex h-8 w-full items-center justify-center rounded-lg text-sm font-black ${
                    i < got ? "bg-success/20 text-success" : i === got ? "text-white" : "bg-base-200 text-base-content/40"
                  }`}
                  style={i === got ? { backgroundColor: teamColor(set.tone) } : undefined}
                >
                  {i < got ? <Check aria-label={`จุดที่ ${i + 1} เก็บแล้ว`} className="h-4 w-4" strokeWidth={3} /> : i + 1}
                </span>
              </li>
            ))}
          </ol>

          {next ? (
            <div
              className="rounded-xl border-2 bg-base-100 p-3"
              style={{ borderColor: teamColor(set.tone) }}
              aria-live="polite"
            >
              <p className="text-xs font-bold text-base-content/60">
                {set.name} · จุดที่ {got + 1} จาก {total}
              </p>
              <p className="mt-0.5 text-2xl font-black text-base-content">
                ไปที่ <span className="font-mono tabular-nums">{next.x}, {next.y}</span>
              </p>
              <p className="text-xs text-base-content/60">ดูวงกลมเลข {got + 1} บนแผนที่ · เก็บแล้วจุดถัดไปจะขึ้นแทน</p>
            </div>
          ) : (
            <p className="flex min-h-20 items-center justify-center rounded-xl bg-success/15 p-3 text-center font-bold text-base-content">
              เก็บครบ {total} จุดแล้ว กลับไปคุยกับ The Forgotten Sage
            </p>
          )}
        </div>
        )}

        <div className={`grid grid-cols-[1fr_auto_auto] gap-2 ${set ? "" : "hidden"}`}>
          {next ? (
            <button type="button" className="btn btn-primary h-auto min-h-14 gap-2 text-base" onClick={() => saveGot(got + 1)}>
              <Check aria-hidden className="h-5 w-5" /> เก็บจุดที่ {got + 1} แล้ว
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="btn btn-outline h-auto min-h-14 gap-1 border-base-300" onClick={back} title={got === 0 ? "ยังไม่รู้ทีม กลับไปดูจุดที่ 1 ของทั้งสองทีม" : undefined}>
            <Undo2 aria-hidden className="h-4 w-4" /> ย้อน
          </button>
          <button type="button" className="btn btn-outline h-auto min-h-14 gap-1 border-base-300" onClick={() => chooseTeam(null)}>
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
