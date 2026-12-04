"use client";

import { useLockIn } from "@/components/Arrival/useLockIn";
import { DIRECTIONS, FIRST_SPECIAL_POSE, poseName, type MonsterEntry } from "@/utils/monsterFilter";
import MonsterPicture from "./MonsterPicture";

/** One row of the facts: what it is, then the value. */
function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-base-300 py-2 last:border-b-0">
      <dt className="shrink-0 text-xs font-semibold text-base-content/60">{label}</dt>
      <dd className="min-w-0 break-words text-right text-sm font-semibold">{children}</dd>
    </div>
  );
}

const missing = <span className="font-normal text-base-content/50">ไม่มีในไฟล์เกม</span>;

/** The arrow of each direction, in the order of the sprite's actions (south, facing the viewer, first). */
const ARROWS = ["↓", "↙", "←", "↖", "↑", "↗", "→", "↘"];

interface MonsterDetailProps {
  monster: MonsterEntry;
  /** The Monster pose the whole page plays, and how to change it (here, to one of this monster's special poses). */
  pose: number;
  onPose: (pose: number) => void;
  direction: number;
  onDirection: (direction: number) => void;
}

/** Everything the game's monster table says of one monster, for the panel beside the list (or the full screen on a phone). */
export default function MonsterDetail({ monster, pose, onPose, direction, onDirection }: MonsterDetailProps) {
  // the poses past Idle to Die, which only some sprites hold
  const specials = Array.from({ length: Math.max(0, monster.poses - FIRST_SPECIAL_POSE) }, (_, i) => FIRST_SPECIAL_POSE + i);

  // Signature effect of the Monster database, with the scan line over the picture: the picked name locks in
  const title = useLockIn<HTMLHeadingElement>(monster.id, 300);

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-3">
        {/* keyed by the monster so a sprite of the one picked before never lingers */}
        <div className="relative overflow-hidden rounded-xl bg-base-200 p-2">
          <span key={`scan-${monster.id}`} aria-hidden className="detail-scan" />
          <MonsterPicture
            key={monster.id}
            sprite={monster.sprite}
            size={monster.size}
            gif={monster.gif}
            effects={monster.effectFiles}
            pose={pose}
            direction={direction}
            alt={monster.name}
            box={256}
          />
        </div>
        <div className="text-center">
          <h2 key={monster.id} ref={title} className="text-2xl font-bold leading-tight text-base-content">{monster.name}</h2>
          {monster.job && <p className="mt-1 text-xs tabular-nums text-base-content/60">ID {monster.id}</p>}
        </div>
      </div>

      {monster.sprite && (
        <div className="space-y-3">
          <div role="group" aria-label="ทิศ" className="mx-auto grid w-fit grid-cols-4 gap-1.5">
            {ARROWS.map((arrow, index) => (
              <button
                key={DIRECTIONS[index]}
                type="button"
                aria-pressed={direction === index}
                aria-label={`หันไปทาง${DIRECTIONS[index]}`}
                onClick={() => onDirection(index)}
                className={`btn btn-sm min-h-10 w-11 ${direction === index ? "btn-primary" : "btn-outline border-base-300"}`}
              >
                {arrow}
              </button>
            ))}
          </div>
          {specials.length > 0 && (
            <div role="group" aria-label="ท่าพิเศษ" className="flex flex-wrap items-center justify-center gap-1.5">
              {specials.map((special) => (
                <button
                  key={special}
                  type="button"
                  aria-pressed={pose === special}
                  onClick={() => onPose(special)}
                  className={`btn btn-xs min-h-8 ${pose === special ? "btn-primary" : "btn-outline border-base-300"}`}
                >
                  {poseName(special)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <dl className="rounded-field bg-base-200 px-3">
        <Fact label="รหัส Job">{monster.job ? <span className="font-mono">{monster.job}</span> : missing}</Fact>
        <Fact label="ไฟล์ Sprite">{monster.sprite ? <span className="font-mono">{monster.sprite}</span> : missing}</Fact>
        {monster.size !== null && <Fact label="ขนาดวาด">×{monster.size}</Fact>}
        <Fact label="เอฟเฟกต์">
          {monster.effects.length ? (
            <span className="flex flex-wrap justify-end gap-1">
              {monster.effects.map((effect) => {
                const drawn = monster.drawnEffects.includes(effect);
                return (
                  <span
                    key={effect}
                    title={drawn ? "วาดจากไฟล์ของเกมแล้ว" : "ยังไม่มีภาพของเอฟเฟกต์นี้"}
                    className={`badge badge-sm font-mono ${drawn ? "badge-primary" : "badge-ghost"}`}
                  >
                    {effect}
                  </span>
                );
              })}
            </span>
          ) : (
            <span className="font-normal text-base-content/50">ไม่มี</span>
          )}
        </Fact>
      </dl>

      {!monster.sprite && (
        <p className="text-center text-xs text-base-content/60">เกมไม่มีไฟล์ภาพของมอนสเตอร์ตัวนี้</p>
      )}
    </div>
  );
}
