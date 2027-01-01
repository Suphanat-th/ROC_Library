"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, Flag, RotateCcw, SkipForward } from "lucide-react";
import { useRevealOnScroll } from "@/utils/useEffects";
import Image from "next/image";
import MonstersDb from "@/services/mosters/mostersDb";
import type { ElementMonster, Monster } from "@/types/monster";
import { floorData1to100, type BossFloor } from "@/data/endlessTower";

const monsterDbMap: Record<number, Monster> = MonstersDb().reduce(
  (acc, monster) => {
    acc[monster.id] = monster;
    return acc;
  },
  {} as Record<number, Monster>,
);

/** The boss floor the player has reached (cleared the floors before it), kept in this browser. */
const REACHED_KEY = "roc-endless-tower-floor";

const specialMVPs = [
  { name: "Naght Sieger", monsterId: 1956 },
  { name: "Wounded Morocc", monsterId: 1917 },
  { name: "Beelzebub", monsterId: 1874 },
  { name: "Kathryne Keyron", monsterId: 1639 },
];

function MonsterImage({
  monsterId,
  name,
  size = 56,
}: {
  monsterId: number;
  name: string;
  size?: number;
}) {
  const [imgError, setImgError] = useState(false);
  if (imgError) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-full bg-base-200 flex items-center justify-center text-xs text-base-content/40 border border-base-300"
      >
        ?
      </div>
    );
  }
  return (
    <Image
      src={`/assets/images/monsterDb/${monsterId}.gif`}
      alt={name}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="object-contain"
      onError={() => setImgError(true)}
      unoptimized
    />
  );
}

const ELEMENT_COLOR: Record<string, string> = {
  fire: "text-red-500",
  water: "text-blue-400",
  wind: "text-yellow-400",
  earth: "text-orange-500",
  holy: "text-yellow-100",
  shadow: "text-purple-400",
  ghost: "text-cyan-300",
  undead: "text-emerald-500",
  neutral: "text-gray-400",
  poison: "text-purple-300",
};

// Sort from highest damage taken (weakness) to lowest (resistance), dropping the neutral 100% entries
function getElementList(element?: ElementMonster) {
  if (!element) return [] as [string, number][];
  return (Object.entries(element) as [string, number][])
    .filter(([, val]) => val !== 100)
    .sort((a, b) => b[1] - a[1]);
}

function getElementBorderClass(val: number) {
  if (val > 100) return "border-green-500/50";
  if (val === 100) return "border-gray-700/50";
  if (val < 0) return "border-red-500/50";
  return "border-gray-200/50";
}

function getElementBgClass(val: number) {
  if (val > 100) return "bg-green-950/40";
  if (val === 100) return "bg-gray-800/40";
  if (val < 0) return "bg-red-950/40";
  return "bg-gray-200/10";
}

function ElementBadge({ el, val }: { el: string; val: number }) {
  const isWeak = val > 100;
  return (
    <div
      className={`flex flex-col items-center rounded-lg px-3 py-2 min-w-16 border ${getElementBorderClass(val)} ${getElementBgClass(val)}`}
      title={`Takes ${val}% damage from ${el}`}
    >
      <span
        className={`text-xs font-black uppercase ${ELEMENT_COLOR[el] ?? "text-gray-400"}`}
      >
        {el}
      </span>
      <span
        className={`text-base font-black ${isWeak ? "text-red-400" : "text-green-400"}`}
      >
        {val}%
      </span>
    </div>
  );
}

function MonsterCard({
  monsterId,
  fallbackName,
  danger,
}: {
  monsterId: number;
  fallbackName: string;
  danger?: boolean;
}) {
  const monster = monsterDbMap[monsterId];
  const name = monster?.name ?? fallbackName;
  const elements = getElementList(monster?.element);

  return (
    <div
      className={`shrink-0 w-lg rounded-2xl border p-4 grid grid-cols-2 gap-4 transition-all
        ${
          danger
            ? "border-red-700/40 bg-red-950/20 hover:border-red-500/60"
            : "border-white/10 bg-black/20 hover:border-primary/50"
        }`}
    >
      {/* Col 1: Image, Name, Details */}
      <div className="flex flex-col items-center text-center gap-3">
        <div className="w-36 h-36 shrink-0 rounded-xl bg-black/30 flex items-center justify-center border border-white/10">
          <MonsterImage monsterId={monsterId} name={name} size={132} />
        </div>
        <p className="text-lg font-bold text-white leading-tight">{name}</p>
        {monster ? (
          <div className="w-full text-sm text-white/60 space-y-1">
            <p>Lv. {monster.lv}</p>
            <p>{monster.race}</p>
            <p className="text-red-400 font-black text-base">
              HP {monster.hp.toLocaleString()}
            </p>
            <div className="flex items-center justify-center gap-3 pt-1 text-xs">
              <span className="text-green-400 font-bold">
                HIT {monster.hit}
              </span>
              <span className="text-sky-400 font-bold">
                DEF {monster.def}
              </span>
              <span className="text-indigo-400 font-bold">
                MDEF {monster.mdef}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-white/30">ID {monsterId}</p>
        )}
      </div>

      {/* Col 2: Element Table */}
      <div className="border-l border-white/10 pl-4 flex flex-col justify-center">
        {elements.length > 0 ? (
          <div className="grid grid-cols-2 gap-2">
            {elements.map(([el, val]) => (
              <ElementBadge key={el} el={el} val={val} />
            ))}
          </div>
        ) : (
          <p className="text-xs text-white/30 italic">
            No element data
          </p>
        )}
      </div>
    </div>
  );
}

/** How much a floor stands out: the one the player is on, the one after it, and the rest further up (kept small, to be
    looked at ahead of time). */
type FloorStage = "current" | "next" | "later";

/** A floor further up, one line high: its number, its bosses' pictures and names, and the button to jump to it. */
function LaterFloorRow({ data, onReach }: { data: BossFloor; onReach: () => void }) {
  const bosses = data.bosses.flatMap((boss) => boss.monsterIds.map((id) => ({ id, name: monsterDbMap[id]?.name ?? boss.name })));
  return (
    <div
      id={`floor-${data.floor}`}
      className="flex scroll-mt-28 items-center gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-4 py-2 opacity-55 transition-opacity hover:opacity-100 focus-within:opacity-100"
    >
      <span className="w-16 shrink-0 rounded-md bg-white/10 py-1 text-center text-xs font-bold text-white/80">ชั้น {data.floor}</span>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1">
        {bosses.map((b) => (
          <span key={b.id} className="flex items-center gap-2 text-sm font-bold text-white/80">
            <MonsterImage monsterId={b.id} name={b.name} size={36} />
            {b.name}
          </span>
        ))}
      </span>
      <button
        type="button"
        className="btn btn-ghost btn-sm min-h-10 shrink-0 gap-1 px-2 text-white/70 hover:bg-primary hover:text-primary-content"
        onClick={onReach}
      >
        <Flag aria-hidden className="h-4 w-4" /> ถึงชั้นนี้
      </button>
    </div>
  );
}

function FloorRow({
  data,
  enhanced,
  stage,
  onReach,
  onNext,
}: {
  data: BossFloor;
  enhanced?: boolean;
  stage?: FloorStage;
  /** marks this floor as reached: the floors before it fold away */
  onReach?: () => void;
  /** this floor is cleared: go on to the next boss floor */
  onNext?: () => void;
}) {
  const isLast = data.floor === 100 || data.floor === 200;
  const current = stage === "current";
  const upNext = stage === "next";
  return (
    <div
      id={`floor-${data.floor}`}
      className={`flex items-stretch gap-3 px-4 py-3 rounded-lg border transition-all scroll-mt-28
        ${
          current
            ? "border-primary bg-primary/15 ring-4 ring-primary/70 shadow-[0_0_40px_-8px_var(--color-primary)] py-5"
            : upNext
              ? "border-dashed border-primary/60 bg-primary/5"
            : isLast
              ? "border-yellow-400 bg-yellow-400/10 shadow-md shadow-yellow-400/20"
              : enhanced
                ? "border-red-700/40 bg-red-950/30"
                : "border-base-content/10 bg-base-100/5 hover:bg-base-content/5"
        }`}
    >
      {/* Floor Badge, and where the player is */}
      <div className="flex w-28 shrink-0 flex-col items-stretch justify-center gap-2">
        <div
          className={`text-center font-bold text-sm rounded-md py-1 px-2
            ${
              isLast
                ? "bg-yellow-400 text-base-content"
                : enhanced
                  ? "bg-red-700 text-white"
                  : "bg-primary text-primary-content"
            }`}
        >
          ชั้น {data.floor}
        </div>
        {current ? (
          <>
            <span className="text-center text-sm font-black text-primary">● อยู่ชั้นนี้</span>
            {onNext && (
              <button type="button" className="btn btn-primary btn-sm h-auto min-h-10 gap-1 px-2" onClick={onNext}>
                <SkipForward aria-hidden className="h-4 w-4 shrink-0" /> ผ่านแล้ว
              </button>
            )}
          </>
        ) : (
          onReach && (
            <>
            {upNext && <span className="text-center text-xs font-bold text-primary/80">ชั้นถัดไป</span>}
            <button
              type="button"
              className="btn btn-outline btn-sm h-auto min-h-10 gap-1 border-white/20 px-2 text-white/80 hover:border-primary hover:bg-primary hover:text-primary-content"
              onClick={onReach}
            >
              <Flag aria-hidden className="h-4 w-4 shrink-0" /> ถึงชั้นนี้
            </button>
            </>
          )
        )}
      </div>

      {/* Monsters — single row, scrollable */}
      <div className="flex items-center gap-3 flex-1 overflow-x-auto pb-1">
        {data.bosses.flatMap((boss) =>
          boss.monsterIds.map((id) => (
            <MonsterCard
              key={id}
              monsterId={id}
              fallbackName={boss.name}
              danger={enhanced}
            />
          )),
        )}
      </div>
    </div>
  );
}

export default function EndlessTowerPage() {
  const floors = useRevealOnScroll<HTMLDivElement>(":scope > div");
  /** the boss floor reached, or null before the first one */
  const [reached, setReached] = useState<number | null>(null);
  const [showPassed, setShowPassed] = useState(false);

  useEffect(() => {
    const saved = Number(localStorage.getItem(REACHED_KEY));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is read only after hydration
    if (floorData1to100.some((f) => f.floor === saved)) setReached(saved);
  }, []);

  const reach = (floor: number | null) => {
    setReached(floor);
    setShowPassed(false);
    try {
      if (floor === null) localStorage.removeItem(REACHED_KEY);
      else localStorage.setItem(REACHED_KEY, String(floor));
    } catch {
      /* private mode */
    }
    // the floor reached sits just under the folded ones: bring it into sight once the list has changed
    if (floor !== null) {
      requestAnimationFrame(() => document.getElementById(`floor-${floor}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  };

  const passed = reached === null ? [] : floorData1to100.filter((f) => f.floor < reached);
  const ahead = reached === null ? floorData1to100 : floorData1to100.filter((f) => f.floor >= reached);
  const nextFloor = (floor: number) => floorData1to100.find((f) => f.floor > floor)?.floor;
  const stageOf = (i: number): FloorStage =>
    reached === null ? (i === 0 ? "next" : "later") : i === 0 ? "current" : i === 1 ? "next" : "later";
  return (
    <div
      className="min-h-screen w-full"
      style={{
        background:
          "linear-gradient(160deg, #0a0a1a 0%, #12082a 40%, #1a0a14 100%)",
      }}
    >
      {/* Header */}
      <div className="relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, #8B0000 0px, #8B0000 1px, transparent 1px, transparent 10px)",
          }}
        />
        <div className="relative z-10 flex flex-col items-center justify-center py-12 px-4 text-center">
          <h1
            className="text-5xl sm:text-6xl font-black tracking-widest uppercase mb-2"
            style={{
              color: "#FFD700",
              textShadow:
                "0 0 20px #FFD700, 0 0 40px #FF8C00, 2px 2px 0 #8B0000",
              letterSpacing: "0.15em",
            }}
          >
            Endless
          </h1>
          <h1
            className="text-5xl sm:text-6xl font-black tracking-widest uppercase"
            style={{
              color: "#FFD700",
              textShadow:
                "0 0 20px #FFD700, 0 0 40px #FF8C00, 2px 2px 0 #8B0000",
              letterSpacing: "0.15em",
            }}
          >
            Tower
          </h1>
          <p className="mt-4 text-gray-400 text-sm tracking-widest uppercase">
            Ragnarok Online Classic
          </p>
          <div className="mt-6 flex gap-2">
            <span className="badge badge-error badge-outline text-xs">
              Instance Dungeon
            </span>
            <span className="badge badge-warning badge-outline text-xs">
              Max Floor 200
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 pb-16 space-y-8">
        {/* Special Floor Section */}
        <div
          className="rounded-2xl border border-yellow-500/40 overflow-hidden shadow-xl shadow-yellow-500/10"
          style={{ background: "rgba(20, 10, 40, 0.85)" }}
        >
          <div className="bg-yellow-500/10 border-b border-yellow-500/30 px-6 py-4">
            <h2 className="text-lg font-bold text-yellow-400 tracking-widest uppercase text-center">
              ⭐ Special Floor — Random MVP ⭐
            </h2>
            <p className="text-center text-xs text-yellow-200/60 mt-1">
              ชั้นพิเศษที่จะสุ่ม MVP เหล่านี้
            </p>
          </div>
          <div className="p-4 flex items-center gap-3 overflow-x-auto">
            {specialMVPs.map(
              (mvp) =>
                mvp.monsterId && (
                  <MonsterCard
                    key={mvp.name}
                    monsterId={mvp.monsterId}
                    fallbackName={mvp.name}
                  />
                ),
            )}
          </div>
        </div>

        {/* Tab Switch — 101-200 disabled for now, only showing floor 1-100 */}
        {/* <div className="flex rounded-xl overflow-hidden border border-white/10">
          <button
            onClick={() => setActiveTab("1-100")}
            className={`flex-1 py-3 text-sm font-bold tracking-widest uppercase transition-all ${
              activeTab === "1-100"
                ? "bg-primary text-primary-content shadow-inner"
                : "bg-white/5 text-white/50 hover:bg-white/10"
            }`}
          >
            ชั้น 1 – 100
          </button>
          <button
            onClick={() => setActiveTab("101-200")}
            className={`flex-1 py-3 text-sm font-bold tracking-widest uppercase transition-all ${
              activeTab === "101-200"
                ? "bg-red-700 text-white shadow-inner"
                : "bg-white/5 text-white/50 hover:bg-white/10"
            }`}
          >
            ชั้น 101 – 200 🔥
          </button>
        </div> */}

        {/* Floor List */}
        <div
          className="rounded-2xl border border-white/10 overflow-hidden shadow-xl"
          style={{ background: "rgba(20, 10, 40, 0.85)" }}
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-4 border-b border-white/10">
            <h2 className="text-base font-bold text-white tracking-widest uppercase">
              👑 List BOSS MVP — ชั้น 1–100
            </h2>
            <p className="text-xs text-white/60">กด “ถึงชั้นนี้” ที่ชั้นที่มาถึง ชั้นก่อนหน้าจะพับเก็บให้</p>
            {reached !== null && (
              <button
                type="button"
                className="btn btn-ghost btn-sm ml-auto min-h-10 gap-1 text-white/80"
                onClick={() => reach(null)}
              >
                <RotateCcw aria-hidden className="h-4 w-4" /> เริ่มใหม่
              </button>
            )}
          </div>
          <div ref={floors} className="p-4 space-y-2">
            {passed.length > 0 && (
              <div className="rounded-lg border border-white/10 bg-white/5">
                <button
                  type="button"
                  aria-expanded={showPassed}
                  onClick={() => setShowPassed((v) => !v)}
                  className="flex min-h-12 w-full items-center gap-2 px-4 py-2 text-left text-sm font-bold text-white/80"
                >
                  <span className="text-success">✓</span>
                  ผ่านมาแล้ว {passed.length} ชั้น (ชั้น {passed[0].floor}–{passed.at(-1)!.floor})
                  <span className="font-normal text-white/50">{showPassed ? "กดเพื่อพับ" : "กดเพื่อดู"}</span>
                  <ChevronDown
                    aria-hidden
                    className={`ml-auto h-4 w-4 transition-transform ${showPassed ? "rotate-180" : ""}`}
                  />
                </button>
                {showPassed && (
                  <div className="space-y-2 px-2 pb-2 opacity-70">
                    {passed.map((row) => (
                      <FloorRow key={row.floor} data={row} enhanced={false} onReach={() => reach(row.floor)} />
                    ))}
                  </div>
                )}
              </div>
            )}
            {ahead.map((row, i) => {
              // with no floor reached yet, the first floor is the one to head for
              const stage = stageOf(i);
              const next = nextFloor(row.floor);
              if (stage === "later") {
                return (
                  <React.Fragment key={row.floor}>
                    {ahead[i - 1] && stageOf(i - 1) !== "later" && (
                      <p className="px-1 pt-3 text-xs font-bold uppercase tracking-widest text-white/40">
                        ชั้นต่อจากนั้น · เลื่อนลงดูล่วงหน้าได้
                      </p>
                    )}
                    <LaterFloorRow data={row} onReach={() => reach(row.floor)} />
                  </React.Fragment>
                );
              }
              return (
                <FloorRow
                  key={row.floor}
                  data={row}
                  enhanced={false}
                  stage={stage}
                  onReach={() => reach(row.floor)}
                  onNext={next === undefined ? undefined : () => reach(next)}
                />
              );
            })}
          </div>
        </div>

        {/* Footer Note */}
        <div className="text-center text-xs text-gray-500 pb-4 space-y-1">
          <p>* BOSS จะ Spawn ทุกๆ 5 ชั้น</p>
          <p>* ชั้น 101-200 เป็น Enhanced Version ของ BOSS ชั้น 1-100</p>
        </div>
      </div>
    </div>
  );
}
