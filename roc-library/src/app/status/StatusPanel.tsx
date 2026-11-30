"use client";

import { ChevronsUp, Minus, Plus, RotateCcw } from "lucide-react";
import { SimJob } from "@/data/simJobs";
import { STAT_NAMES } from "@/data/statusSimData";
import { jobBonus, statCapAt, statCost, statusPointsAt, totalSpent } from "@/utils/statusSim";
import NumberBox from "./NumberBox";

const STAT_HINT = ["พลังโจมตีระยะใกล้ น้ำหนักที่แบก", "ความเร็วโจมตี การหลบ", "HP และการป้องกัน", "เวทมนตร์ และ SP", "ความแม่นยำ และเวลาร่าย", "คริติคอล และการหลบสมบูรณ์"];

/* One colour for each stat, saying what it is for (STR red, AGI sky, VIT yellow, INT violet, DEX green, LUK orange): the tokens are in globals.css, tuned for both Theme modes. */
const STAT_COLOUR = ["var(--stat-str)", "var(--stat-agi)", "var(--stat-vit)", "var(--stat-int)", "var(--stat-dex)", "var(--stat-luk)"];

/** The Status part: spend the Base level's status points on STR, AGI, VIT, INT, DEX and LUK. */
export default function StatusPanel({
  job,
  baseLevel,
  jobLevel,
  stats,
  onChange,
}: {
  job: SimJob;
  baseLevel: number;
  jobLevel: number;
  stats: number[];
  onChange: (stats: number[]) => void;
}) {
  const total = statusPointsAt(baseLevel);
  const cap = statCapAt(baseLevel);
  const left = total - totalSpent(stats);
  const bonus = jobBonus(job, jobLevel);

  /** Sets a stat as high as the points allow, up to the number asked for. */
  const setStat = (index: number, wanted: number) => {
    const next = [...stats];
    let value = Math.min(Math.max(wanted, 1), cap);
    next[index] = value;
    while (value > stats[index] && totalSpent(next) > total) next[index] = --value;
    onChange(next);
  };

  return (
    <section aria-label="Status" className="sim-hud p-3 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">แจกสเตตัส</h2>
          <p className="text-xs text-base-content/60">
            ค่าที่แจก + Job bonus (ได้ฟรีตาม Job level) = ค่าที่เห็นในเกม · ค่าแต่ละตัวสูงสุด {cap}{cap > 99 ? " (Base Lv 100 ขึ้นไป)" : " (ขึ้นเป็น 130 เมื่อ Base Lv 100)"}
          </p>
        </div>
        <button type="button" className="btn btn-sm btn-ghost min-h-11" onClick={() => onChange(stats.map(() => 1))}>
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
          รีเซ็ตแต้มสเตตัส
        </button>
      </div>

      <ul className="mt-4 grid gap-3 lg:grid-cols-2">
        {STAT_NAMES.map((name, index) => {
          const base = stats[index];
          const cost = base < cap ? statCost(base) : null;
          const room = cost !== null && cost <= left;
          return (
            <li
              key={name}
              className="rounded-box border p-3"
              style={{
                borderColor: `color-mix(in oklab, ${STAT_COLOUR[index]} 45%, transparent)`,
                background: `color-mix(in oklab, ${STAT_COLOUR[index]} 7%, var(--color-base-100))`,
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="leading-tight">
                  <div className="flex items-baseline gap-2">
                    <span className="hud-mono text-2xl font-black" style={{ color: STAT_COLOUR[index] }}>
                      {name}
                    </span>
                    <span className="text-xs text-base-content/60">{STAT_HINT[index]}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-base-content/60">{cost === null ? "ถึงค่าสูงสุดแล้ว" : `เพิ่มอีก 1 ใช้ ${cost} แต้ม`}</div>
                </div>
                <div className="text-right leading-tight">
                  <div className="hud-mono text-3xl font-black tabular-nums">{base + bonus[index]}</div>
                  <div className="text-[11px] tabular-nums text-base-content/60">
                    {base} + <span className={bonus[index] ? "font-bold text-success" : ""}>{bonus[index]}</span> bonus
                  </div>
                </div>
              </div>

              <div className="mt-2 h-2 overflow-hidden rounded-full bg-base-300" aria-hidden="true">
                <div className="flex h-full" style={{ width: "100%" }}>
                  <div className="h-full transition-[width] duration-200" style={{ width: `${(base / (cap + bonus[index])) * 100}%`, background: STAT_COLOUR[index] }} />
                  <div className="h-full bg-success/50 transition-[width] duration-200" style={{ width: `${(bonus[index] / (cap + bonus[index])) * 100}%` }} />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5">
                <div className="flex min-w-[11rem] flex-1 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`ลด ${name}`}
                    disabled={base <= 1}
                    onClick={() => setStat(index, base - 1)}
                    className="btn btn-square min-h-11 min-w-11"
                  >
                    <Minus aria-hidden="true" className="h-4 w-4" />
                  </button>
                  <NumberBox value={base} min={1} max={cap} label={`${name} ที่แจก`} onCommit={(value) => setStat(index, value)} className="min-w-0 flex-1" />
                  <button
                    type="button"
                    aria-label={`เพิ่ม ${name}`}
                    disabled={!room}
                    onClick={() => setStat(index, base + 1)}
                    className="btn btn-square btn-primary min-h-11 min-w-11"
                  >
                    <Plus aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`ลด ${name} ทีละ 10`}
                    disabled={base <= 1}
                    onClick={() => setStat(index, base - 10)}
                    className="btn btn-sm min-h-11 px-3 text-xs"
                  >
                    −10
                  </button>
                  <button
                    type="button"
                    aria-label={`เพิ่ม ${name} ทีละ 10`}
                    disabled={!room}
                    onClick={() => setStat(index, base + 10)}
                    className="btn btn-sm min-h-11 px-3 text-xs"
                  >
                    +10
                  </button>
                  <button
                    type="button"
                    aria-label={`ดัน ${name} สูงสุดเท่าที่แต้มพอ`}
                    title="สูงสุดเท่าที่แต้มพอ"
                    disabled={!room}
                    onClick={() => setStat(index, cap)}
                    className="btn btn-sm btn-outline min-h-11 min-w-11 px-2"
                  >
                    <ChevronsUp aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-[11px] text-base-content/60">ตารางแต้มและ Job bonus ใช้ของเซิร์ฟเวอร์ต้นแบบ (rAthena Renewal) ยังไม่ได้ตรวจกับ ROC ทุกค่า</p>
    </section>
  );
}
