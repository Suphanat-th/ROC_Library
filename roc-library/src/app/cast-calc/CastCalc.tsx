"use client";

import { Hourglass } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import NoviceSwing from "./components/NoviceSwing";
import { calcCast, MAX_ASPD, VCT_STAT_CAP, type CastInput, type CastResult } from "@/utils/castCalc";

/** The damage every use of the skill does on this page: a fixed example, not any skill's real damage. */
const SAMPLE_DAMAGE = 999_999;

const fmt = (value: number, digits = 2) =>
  new Intl.NumberFormat("th-TH", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);

type FieldDef = {
  key: keyof CastInput;
  label: string;
  hint: string;
  /** What the number is counted in, written after the box: "วิ", "%", "แต้ม" (or the top of its range). */
  unit: string;
  step: string;
  max?: number;
  /** DEX and INT: the number in front and the number behind sit side by side; every other reduction has a line of its own. */
  pair?: boolean;
};

type GroupId = "fix" | "vct" | "wait" | "cd";
/** A part on the Cast bar: the groups' parts, plus the ASPD delay (its field sits in the Global CD group). */
type PartId = GroupId | "aspd";

/* Each part of a skill has one colour, on the Cast bar and on its group of fields, so a player can see
   which numbers feed which part. */
const TONE: Record<PartId, { bar: string; text: string; border: string }> = {
  fix: { bar: "bg-warning", text: "text-warning", border: "border-warning" },
  vct: { bar: "bg-primary", text: "text-primary", border: "border-primary" },
  wait: { bar: "bg-success", text: "text-success", border: "border-success" },
  aspd: { bar: "bg-info", text: "text-info", border: "border-info" },
  cd: { bar: "bg-error", text: "text-error", border: "border-error" },
};

type GroupDef = {
  id: GroupId;
  title: string;
  note: string;
  /** The skill's own number, before anything reduces it. */
  base: FieldDef;
  /** What reduces it: the character's stats, gear and buffs. */
  fields: FieldDef[];
};

const GROUPS: GroupDef[] = [
  {
    id: "fix",
    title: "FCT",
    note: "สเตตัสลดไม่ได้ ลดได้แค่วินาทีกับ %",
    base: { key: "fixedCast", label: "FCT", hint: "Fixed cast ของสกิล", unit: "วิ", step: "0.1" },
    fields: [
      { key: "fixedReductionSeconds", label: "ลด FCT แบบวินาที", hint: "หลายชิ้นรวมกัน หักก่อน %", unit: "วิ", step: "0.1" },
      { key: "fixedReduction", label: "ลด FCT แบบ %", hint: "ใช้ชิ้นที่สูงสุดชิ้นเดียว ไม่รวมกัน", unit: "%", step: "1", max: 100 },
    ],
  },
  {
    id: "vct",
    title: "VCT",
    note: "DEX/INT ตามหน้าสเตตัส · DEX×2 + INT ถึง 530 แล้ว VCT หมด",
    base: { key: "baseVct", label: "VCT", hint: "VCT ของสกิล ก่อนลด", unit: "วิ", step: "0.1" },
    fields: [
      { key: "dex", pair: true, label: "DEX", hint: "เลขก่อน +", unit: "แต้ม", step: "1" },
      { key: "dexBonus", pair: true, label: "DEX โบนัส", hint: "เลขหลัง +", unit: "แต้ม", step: "1" },
      { key: "int", pair: true, label: "INT", hint: "เลขก่อน +", unit: "แต้ม", step: "1" },
      { key: "intBonus", pair: true, label: "INT โบนัส", hint: "เลขหลัง +", unit: "แต้ม", step: "1" },
      { key: "vctReductionSeconds", label: "ลด VCT แบบวินาที", hint: "หลายชิ้นรวมกัน หักก่อนอย่างอื่น", unit: "วิ", step: "0.1" },
      { key: "gearVctReduction", label: "ลด VCT จากเกียร์", hint: "รวม % ของเกียร์และการ์ดทุกชิ้น", unit: "%", step: "1", max: 100 },
      { key: "skillVctReduction", label: "ลด VCT จากสกิล", hint: "รวม % ของสกิลและบัฟทุกตัว", unit: "%", step: "1", max: 100 },
    ],
  },
  {
    id: "wait",
    title: "Global CD / ASPD",
    note: "นับพร้อมกันหลังร่าย ตัวที่นานกว่าคือเวลารอ",
    base: { key: "globalCd", label: "Global CD", hint: "Global CD ของสกิล", unit: "วิ", step: "0.1" },
    fields: [
      { key: "globalCdReduction", label: "ลด Global CD แบบ %", hint: "รวมทุกชิ้น เช่น การ์ด Kiel-D-01", unit: "%", step: "1", max: 100 },
      { key: "aspd", label: "ASPD", hint: `ตามหน้าสเตตัส สูงสุด ${MAX_ASPD}`, unit: `/ ${MAX_ASPD}`, step: "1", max: MAX_ASPD },
    ],
  },
  {
    id: "cd",
    title: "Skill CD",
    note: "รอเฉพาะสกิลเดิม สกิลอื่นใช้ได้",
    base: { key: "skillCd", label: "Skill CD", hint: "Skill CD ของสกิล", unit: "วิ", step: "0.1" },
    fields: [
      { key: "skillCdReductionSeconds", label: "ลด Skill CD แบบวินาที", hint: "หักก่อน %", unit: "วิ", step: "0.1" },
      { key: "skillCdReduction", label: "ลด Skill CD แบบ %", hint: "คิดหลังหักวินาที", unit: "%", step: "1", max: 100 },
    ],
  },
];

const FIELDS = GROUPS.flatMap((g) => [g.base, ...g.fields]);

const INITIAL: CastInput = {
  // A starting example, not a real skill: FCT 0.5, VCT 0.8, Global CD 1.
  fixedCast: 0.5,
  fixedReductionSeconds: 0,
  fixedReduction: 0,
  baseVct: 0.8,
  vctReductionSeconds: 0,
  dex: 0,
  dexBonus: 0,
  int: 0,
  intBonus: 0,
  gearVctReduction: 0,
  skillVctReduction: 0,
  globalCd: 1,
  globalCdReduction: 0,
  aspd: 190,
  skillCd: 0,
  skillCdReductionSeconds: 0,
  skillCdReduction: 0,
};

/* What a field's text means for the calculation: empty or invalid is 0, never below 0, never above its max. */
const parse = (field: FieldDef, text: string) => {
  const n = Number(text);
  const value = Number.isFinite(n) ? Math.max(0, n) : 0;
  return field.max !== undefined ? Math.min(value, field.max) : value;
};

type Seg = { id: PartId; name: string; /** The name on a phone, where the label column is narrow. */ short?: string; value: number; start: number; faint?: boolean };

/** One row of the Cast bar: its name (and seconds) at the left, its parts placed on the shared time axis. */
type Lane = { key: string; label: Seg[]; segs: Seg[]; height: string };

/* The Cast bar: lanes on one time axis that ends when the same skill can be used again.
   The large one: the cast lane (Fixed cast → VCT), then three lanes that all start where the cast ends: Global CD,
   ASPD delay and Skill CD. Of Global CD and ASPD delay the longer is strong and the shorter faint, with a tick on the
   longer at the Balance point. The slim one keeps a single lane (Fixed cast → VCT → the longer of the two) and a thin
   Skill CD line. A dashed line marks when any other skill can be used. */
function Bar({
  r,
  elapsed,
  size,
}: {
  r: CastResult;
  elapsed: number | null;
  size: "hero" | "slim";
}) {
  const hero = size === "hero";
  const axis = r.reuse;
  const at = (seconds: number) => `${(seconds / axis) * 100}%`;
  const fillOf = (from: number, length: number) =>
    elapsed === null || length <= 0 ? 1 : Math.min(Math.max((elapsed - from) / length, 0), 1);

  if (axis <= 0) {
    return (
      <div
        className={`flex w-full items-center justify-center bg-base-200 text-sm opacity-60 ${
          hero ? "h-24 rounded-box sm:h-32" : "h-6 rounded-lg"
        }`}
      >
        ไม่มีเวลาร่ายหรือ delay
      </div>
    );
  }

  const lanes = laneOf(r, size);
  // The Balance point on the longer of Global CD and ASPD delay: where it would end if it were cut to the shorter.
  const shorter = Math.min(r.globalCd, r.aspdDelay);
  const balanceTick = hero && r.globalCd > 0 && Math.abs(r.globalCd - r.aspdDelay) > 0.005 ? r.castEnd + shorter : null;
  const longerKey = r.waitSource === "global" ? "global" : "aspd";

  return (
    <div className={hero ? "grid grid-cols-[6.75rem_minmax(0,1fr)] gap-x-2 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-x-3" : ""}>
      {hero && (
        <div className="space-y-1.5">
          {lanes.map((lane) => (
            <div key={lane.key} className={`flex flex-col justify-center ${lane.height}`}>
              {lane.label.map((l) => (
                <p
                  key={l.id}
                  className={`flex items-center gap-1.5 whitespace-nowrap text-xs leading-tight sm:text-sm ${l.faint ? "opacity-50" : ""}`}
                  title={`${l.name} ${fmt(l.value)} วิ`}
                >
                  <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${TONE[l.id].bar}`} />
                  <span className="truncate font-semibold">
                    {l.short ? (
                      <>
                        <span className="sm:hidden">{l.short}</span>
                        <span className="hidden sm:inline">{l.name}</span>
                      </>
                    ) : (
                      l.name
                    )}
                  </span>
                  <span className="ml-auto font-mono">{fmt(l.value)}</span>
                </p>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className={`relative w-full ${hero ? "space-y-1.5" : "space-y-1"}`}>
        {lanes.map((lane) => (
          <div key={lane.key} className={`relative w-full overflow-hidden bg-base-200 ${lane.height} ${hero ? "rounded-box" : "rounded-md"}`}>
            {lane.segs.map((s) =>
              s.value > 0 ? (
                <div
                  key={s.id}
                  style={{ left: at(s.start), width: at(s.value) }}
                  className={`absolute inset-y-0 overflow-hidden ${s.faint ? "opacity-45" : ""}`}
                  title={`${s.name} ${fmt(s.value)} วิ`}
                >
                  <div className={`absolute inset-0 opacity-25 ${TONE[s.id].bar}`} />
                  <div className={`absolute inset-y-0 left-0 ${TONE[s.id].bar}`} style={{ width: `${fillOf(s.start, s.value) * 100}%` }} />
                </div>
              ) : null,
            )}
            {balanceTick !== null && lane.key === longerKey && (
              <div
                aria-hidden="true"
                title="จุดสมดุล"
                className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-base-content"
                style={{ left: at(balanceTick) }}
              />
            )}
          </div>
        ))}

        {/* When any other skill can be used, if the same skill has to wait longer */}
        {r.reuse > r.total && (
          <div
            aria-hidden="true"
            className="absolute inset-y-0 border-l-2 border-dashed border-base-content/60"
            style={{ left: at(r.total) }}
          />
        )}

        {/* Playhead across every lane */}
        {elapsed !== null && (
          <div
            className="absolute inset-y-0 w-1 -translate-x-1/2 rounded-full bg-base-content"
            style={{ left: at(elapsed) }}
          />
        )}
      </div>
    </div>
  );
}

/* The lanes of the Cast bar, for the large picture or the slim copy; a lane with no time is left out. */
function laneOf(r: CastResult, size: "hero" | "slim"): Lane[] {
  const fix: Seg = { id: "fix", name: "FCT", value: r.fixed, start: 0 };
  const vct: Seg = { id: "vct", name: "VCT", value: r.vct, start: r.fixed };
  const cd: Seg = { id: "cd", name: "Skill CD", value: r.skillCd, start: r.castEnd };
  const cdLane: Lane[] = cd.value > 0 ? [{ key: "cd", label: [cd], segs: [cd], height: size === "hero" ? "h-6 sm:h-8 lg:h-9" : "h-1.5" }] : [];

  if (size === "slim") {
    const wait: Seg = { id: r.waitSource === "global" ? "wait" : "aspd", name: "", value: r.wait, start: r.castEnd };
    return [{ key: "cast", label: [], segs: [fix, vct, wait], height: "h-4" }, ...cdLane];
  }

  const post = "h-6 sm:h-8 lg:h-9";
  const global: Seg = { id: "wait", name: "Global CD", value: r.globalCd, start: r.castEnd, faint: r.waitSource !== "global" };
  const aspd: Seg = { id: "aspd", name: "ASPD delay", short: "ASPD", value: r.aspdDelay, start: r.castEnd, faint: r.waitSource !== "aspd" };
  const cast = [fix, vct].filter((s) => s.value > 0);
  return [
    ...(cast.length > 0 ? [{ key: "cast", label: cast, segs: cast, height: "h-12 sm:h-14 lg:h-16" }] : []),
    ...(global.value > 0 ? [{ key: "global", label: [global], segs: [global], height: post }] : []),
    { key: "aspd", label: [aspd], segs: [aspd], height: post },
    ...cdLane,
  ];
}

/* One line under the large bar about the Balance point between Global CD and the ASPD delay. */
function balanceNote(r: CastResult) {
  if (r.globalCd <= 0) return null;
  const gap = Math.abs(r.globalCd - r.aspdDelay);
  if (gap <= 0.005) return "Global CD เท่ากับ ASPD delay พอดี: อยู่ที่จุดสมดุล";
  return r.waitSource === "global"
    ? `Global CD นานกว่า ASPD delay ${fmt(gap)} วิ · ขีดในเลนคือจุดสมดุล (ลด Global CD รวม ${fmt(r.globalCdReductionNeeded, 0)}%)`
    : `ASPD delay นานกว่า Global CD ${fmt(gap)} วิ · ขีดในเลนคือจุดสมดุล (ASPD ${fmt(r.aspdBalance, 0)})`;
}

export default function CastCalc() {
  // The text of every field as typed, so a field can be emptied and retyped without jumping to 0.
  const [raw, setRaw] = useState<Record<keyof CastInput, string>>(
    () => Object.fromEntries(FIELDS.map((f) => [f.key, String(INITIAL[f.key])])) as Record<keyof CastInput, string>,
  );
  const input = Object.fromEntries(FIELDS.map((f) => [f.key, parse(f, raw[f.key])])) as CastInput;
  const r = calcCast(input);
  const rMax = calcCast({ ...input, aspd: MAX_ASPD });

  const onChange = (key: keyof CastInput, text: string) => setRaw((prev) => ({ ...prev, [key]: text }));
  const onNormalize = (field: FieldDef) =>
    setRaw((prev) => ({ ...prev, [field.key]: String(parse(field, prev[field.key])) }));

  const animate = r.reuse > 0;
  const [tick, setTick] = useState(0);

  // The bar loops over exactly the seconds until the same skill can be used again: it starts again the moment
  // it is full, with no rest.
  useEffect(() => {
    if (!animate) return;
    const startedAt = performance.now();
    let frame = 0;
    const step = (now: number) => {
      // The first frame can carry a time a hair before startedAt, so the second is never allowed below 0.
      setTick(Math.max(((now - startedAt) / 1000) % r.reuse, 0));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [animate, r.reuse, r.fixed, r.vct, r.wait, r.skillCd]);

  // The big bar is the page's centre; once it has scrolled out of view a slim copy stays pinned under the Navbar.
  const heroRef = useRef<HTMLElement>(null);
  const [heroOut, setHeroOut] = useState(false);
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const watcher = new IntersectionObserver(([entry]) => setHeroOut(!entry.isIntersecting), {
      rootMargin: "-64px 0px 0px 0px",
    });
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);

  // null = static preview (no motion)
  const elapsed = animate ? tick : null;

  const waitName = r.waitSource === "global" ? "Global CD" : "ASPD delay";
  const stage =
    elapsed === null
      ? "ไม่มีเวลาร่าย"
      : elapsed >= r.total
        ? "รอ Skill CD (ใช้สกิลอื่นได้แล้ว)"
        : elapsed < r.fixed
          ? "FCT"
          : elapsed < r.castEnd
            ? "VCT"
            : `รอ ${waitName}`;
  const balance = balanceNote(r);

  return (
    <main className="mx-auto max-w-7xl px-4 pb-10 pt-4 text-base-content sm:px-6 lg:pt-8">
      <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1 pb-4">
        <div className="flex items-center gap-3 text-primary">
          <Hourglass aria-hidden="true" className="size-6" />
          <h1 className="text-2xl font-bold sm:text-3xl">Cast Calculator</h1>
        </div>
        <p className="text-sm opacity-70">1 สกิล = FCT + VCT แล้ว Global CD, ASPD delay กับ Skill CD นับพร้อมกัน กรอกข้างล่าง ดูผลที่หลอด</p>
      </header>

      {/* Once the big bar is out of view, a slim copy stays under the Navbar so the result is never lost. */}
      {heroOut && (
        <div aria-hidden="true" className="fixed inset-x-0 top-16 z-30 border-b border-base-300 bg-base-100/95 backdrop-blur">
          <div className="mx-auto max-w-7xl px-4 py-2 sm:px-6">
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <p className="font-mono text-2xl font-bold text-primary">
                {fmt(r.total)} <span className="text-sm">วิ</span>
                {r.reuse > r.total && (
                  <span className="ml-3 text-base text-error">
                    {fmt(r.reuse)} <span className="text-xs">วิ (สกิลเดิม)</span>
                  </span>
                )}
              </p>
              <p className="truncate text-xs font-semibold opacity-80">{stage}</p>
            </div>
            <Bar r={r} elapsed={elapsed} size="slim" />
          </div>
        </div>
      )}

      {/* The Cast bar: the largest thing on the page */}
      <section ref={heroRef} aria-label="Cast bar" className="rounded-box border border-base-300 bg-base-100 p-4 shadow sm:p-6">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest opacity-70">Cast bar</p>
            <p className="mt-1 truncate text-xl font-bold text-primary sm:text-3xl">{stage}</p>
            {elapsed !== null && (
              <p className="font-mono text-sm opacity-70">
                {fmt(elapsed)} / {fmt(r.reuse)} วิ
              </p>
            )}
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs opacity-70">ใช้สกิลอื่นได้ที่</p>
            <p className="font-mono text-5xl font-bold leading-none text-primary sm:text-6xl lg:text-7xl">
              {fmt(r.total)}
              <span className="ml-1 text-xl sm:text-2xl">วิ</span>
            </p>
            <p className={`mt-1 font-mono text-sm sm:text-base ${r.reuse > r.total ? "font-bold text-error" : "opacity-70"}`}>
              ใช้สกิลเดิมซ้ำได้ที่ {fmt(r.reuse)} วิ
            </p>
          </div>
        </div>
        <div className="mt-4">
          <Bar r={r} elapsed={elapsed} size="hero" />
          {balance && <p className="mt-2 text-xs opacity-75 sm:text-sm">{balance}</p>}
        </div>

        {/* The Novice acts out the bar: casts, then swings at the speed ASPD allows */}
        <NoviceSwing
          elapsed={elapsed}
          fct={r.fixed}
          castEnd={r.castEnd}
          globalCd={r.globalCd}
          skillCd={r.skillCd}
          swing={r.aspdDelay}
          cycle={r.reuse}
          damage={SAMPLE_DAMAGE}
        />

        {/* How many times a second the same skill can be used over and over, and what a maxed ASPD would change */}
        <div className="mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-1 border-t border-base-300 pt-3">
          <p>
            <span className="text-sm opacity-70">ออกสกิลได้ </span>
            <span className="font-mono text-2xl font-bold text-primary sm:text-3xl">{fmt(r.castsPerSecond)}</span>
            <span className="text-sm opacity-70"> ครั้ง/วินาที (ASPD {fmt(input.aspd, 0)})</span>
          </p>
          <p className="text-sm opacity-80">
            ดาเมจต่อวินาที ≈ {SAMPLE_DAMAGE.toLocaleString("en-US")} × {fmt(r.castsPerSecond)} ={" "}
            <span className="font-mono font-bold text-primary">{fmt(SAMPLE_DAMAGE * r.castsPerSecond, 0)}</span>{" "}
            <span className="opacity-70">(ค่าเฉลี่ยจากดาเมจตัวอย่าง)</span>
          </p>
          <p className="text-sm opacity-80">
            {rMax.castsPerSecond - r.castsPerSecond > 0.005
              ? `ที่ ASPD ${MAX_ASPD} ได้ ${fmt(rMax.castsPerSecond)} ครั้ง/วินาที`
              : `ASPD ${MAX_ASPD} ก็ไม่ช่วยเพิ่ม (สกิลเป็นตัวจำกัด)`}
          </p>
        </div>
      </section>

      {/* The skill's own Base numbers, kept apart from what reduces them */}
      <BaseCard raw={raw} onChange={onChange} onNormalize={onNormalize} />

      {/* What reduces them: one group per part of the skill, each ending in its own result */}
      <h2 className="mt-6 text-lg font-bold">สิ่งที่ลดเวลา: สเตตัส เกียร์ และบัฟ</h2>
      <div className="mt-2 grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        {GROUPS.map((g) => (
          <GroupCard key={g.id} group={g} raw={raw} onChange={onChange} onNormalize={onNormalize} r={r} input={input} />
        ))}
      </div>

      <details className="mt-4 rounded-box border border-base-300 bg-base-100 p-4 text-sm">
        <summary className="cursor-pointer font-semibold">สูตรที่ใช้</summary>
        <div className="mt-3 space-y-1 font-mono text-xs leading-6">
          <p>FCT = max(Fixed cast − วินาทีที่ลด, 0) × (1 − %ลด)</p>
          <p>
            VCT = max(BaseVCT − วินาทีที่ลด, 0) × (1 − √((DEX×2 + INT) / {VCT_STAT_CAP})) × (1 − %เกียร์) × (1 − %สกิล)
          </p>
          <p>ASPD delay = (200 − ASPD) / 50</p>
          <p>รอหลังร่าย = max(Global CD × (1 − %ลด), ASPD delay)</p>
          <p>จุดสมดุล: Global CD × (1 − %ลด) = ASPD delay → %ลดที่ต้องมี = 1 − ASPD delay / Global CD</p>
          <p>Skill CD = max(Skill CD − วินาทีที่ลด, 0) × (1 − %ลด)</p>
          <p>ใช้สกิลอื่นได้ = FCT + VCT + รอหลังร่าย</p>
          <p>ใช้สกิลเดิมซ้ำได้ = FCT + VCT + max(รอหลังร่าย, Skill CD)</p>
        </div>
      </details>
    </main>
  );
}

/* The number box with its unit after it, so a player reads "VCT [ 20 ] %" and cannot mistake seconds for per cent.
   Every unit is dressed the same, whatever it counts: the words say which it is, not how loud the box is. */
function UnitInput({
  field,
  raw,
  onChange,
  onNormalize,
}: {
  field: FieldDef;
  raw: Record<keyof CastInput, string>;
  onChange: (key: keyof CastInput, text: string) => void;
  onNormalize: (field: FieldDef) => void;
}) {
  return (
    <span className="input input-bordered h-11 w-full items-stretch gap-0 overflow-hidden pr-0 font-mono text-lg font-semibold tabular-nums">
      <input
        type="number"
        inputMode="decimal"
        min="0"
        max={field.max}
        step={field.step}
        value={raw[field.key]}
        onChange={(e) => onChange(field.key, e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={() => onNormalize(field)}
        aria-label={`${field.label} (${field.unit})`}
        className="min-w-0 grow scroll-mt-40"
      />
      <span
        aria-hidden="true"
        className="flex min-w-14 shrink-0 items-center justify-center border-l border-base-300 bg-base-200 px-3 font-sans text-sm font-semibold text-base-content/75"
      >
        {field.unit}
      </span>
    </span>
  );
}

/* One labelled number field, name over box; the dot, when given, is the colour of the part of the bar it feeds. */
function FieldInput({
  field,
  tone,
  raw,
  onChange,
  onNormalize,
}: {
  field: FieldDef;
  tone?: GroupId;
  raw: Record<keyof CastInput, string>;
  onChange: (key: keyof CastInput, text: string) => void;
  onNormalize: (field: FieldDef) => void;
}) {
  return (
    <label className="flex flex-col justify-end">
      <span className="flex items-center gap-1.5 text-sm font-semibold">
        {tone && <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${TONE[tone].bar}`} />}
        {field.label}
      </span>
      <span className="mb-1.5 block text-[0.8125rem] leading-snug text-base-content/70">{field.hint}</span>
      <UnitInput field={field} raw={raw} onChange={onChange} onNormalize={onNormalize} />
    </label>
  );
}

/* A reduction on a line of its own: its name and what it does, then the box with its unit (beside the name when the row is wide, under it when narrow). */
function FieldRow({
  field,
  raw,
  onChange,
  onNormalize,
}: {
  field: FieldDef;
  raw: Record<keyof CastInput, string>;
  onChange: (key: keyof CastInput, text: string) => void;
  onNormalize: (field: FieldDef) => void;
}) {
  return (
    <label className="@container block py-2.5 first:pt-0 last:pb-0">
      {/* The name stays on one line. Where the row is wide the box sits beside it; in a narrow column (four groups across) the box goes under it and takes the full width. */}
      <span className="grid items-center gap-x-3 gap-y-1.5 @md:grid-cols-[minmax(0,1fr)_13rem]">
        <span className="min-w-0">
          <span className="block text-sm font-semibold sm:text-base">{field.label}</span>
          <span className="block text-[0.8125rem] leading-snug text-base-content/70">{field.hint}</span>
        </span>
        <UnitInput field={field} raw={raw} onChange={onChange} onNormalize={onNormalize} />
      </span>
    </label>
  );
}

/* The skill itself: its four Base numbers, before anything reduces them. */
function BaseCard({
  raw,
  onChange,
  onNormalize,
}: {
  raw: Record<keyof CastInput, string>;
  onChange: (key: keyof CastInput, text: string) => void;
  onNormalize: (field: FieldDef) => void;
}) {
  return (
    <section aria-label="สกิลที่ใช้งาน" className="mt-4 rounded-box border border-base-300 bg-base-100 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-bold">สกิลที่ใช้งาน</h2>
        <p className="text-[0.8125rem] text-base-content/70">ค่าของสกิลก่อนลด ดูจาก patch หรือในเกม</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 sm:gap-x-4 lg:grid-cols-4">
        {GROUPS.map((g) => (
          <FieldInput key={g.base.key} field={g.base} tone={g.id} raw={raw} onChange={onChange} onNormalize={onNormalize} />
        ))}
      </div>
    </section>
  );
}

/* One part of the skill: what reduces it (stats, gear, buffs), then its result: the steps from its base, and how far it
   still is from 0, led by the one number the player has to find (seconds, points, % or ASPD). */
function GroupCard({
  group,
  raw,
  onChange,
  onNormalize,
  r,
  input,
}: {
  group: GroupDef;
  raw: Record<keyof CastInput, string>;
  onChange: (key: keyof CastInput, text: string) => void;
  onNormalize: (field: FieldDef) => void;
  r: CastResult;
  input: CastInput;
}) {
  const tone = TONE[group.id];
  const { value, steps, need, done, detail, excess } = summaryOf(group.id, r, input);
  // Each reduction has a line to itself; the number in front and the number behind of DEX / INT share one.
  const lines: (FieldDef | FieldDef[])[] = [];
  for (const f of group.fields) {
    const last = lines[lines.length - 1];
    if (f.pair && Array.isArray(last)) last.push(f);
    else lines.push(f.pair ? [f] : f);
  }

  return (
    <section className="flex flex-col rounded-box border border-base-300 bg-base-100 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className={`flex items-center gap-2 text-base font-bold leading-tight sm:text-lg ${tone.text}`}>
          <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${tone.bar}`} />
          {group.title}
        </h2>
        <p className="shrink-0 whitespace-nowrap font-mono text-xl font-bold tabular-nums" aria-label={`${group.title} ${fmt(value)} วินาที`}>
          {fmt(value)} <span className="font-sans text-sm font-semibold text-base-content/70">วิ</span>
        </p>
      </div>
      <p className="mt-1 text-[0.8125rem] leading-snug text-base-content/70">{group.note}</p>

      <div className="mt-3 divide-y divide-base-300">
        {lines.map((line) =>
          Array.isArray(line) ? (
            <div key={line[0].key} className="grid grid-cols-2 gap-x-3 gap-y-3 py-2.5 first:pt-0 last:pb-0 sm:gap-x-4">
              {line.map((f) => (
                <FieldInput key={f.key} field={f} raw={raw} onChange={onChange} onNormalize={onNormalize} />
              ))}
            </div>
          ) : (
            <FieldRow key={line.key} field={line} raw={raw} onChange={onChange} onNormalize={onNormalize} />
          ),
        )}
      </div>

      {/* The result sits at the foot of the card, so the four cards line their results up on a wide screen. */}
      <div className="mt-auto pt-4">
        <ol className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 border-t border-base-300 pt-3 text-xs">
          {steps.map((s, i) => (
            <li key={s.label} className="inline-flex items-baseline gap-1.5">
              {i > 0 && <span aria-hidden="true" className="text-base-content/40">→</span>}
              <span className="text-base-content/65">{s.label}</span>
              <span className="font-mono font-semibold tabular-nums">{s.value}</span>
            </li>
          ))}
        </ol>

        <div className={`mt-2.5 rounded-field border-l-4 bg-base-200 px-3 py-2.5 ${need === null ? "border-success" : tone.border}`}>
          {need === null ? (
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <span aria-hidden="true" className="text-success">✓</span> {done ?? "ถึง 0 แล้ว"}
            </p>
          ) : (
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-xs font-semibold text-base-content/70">ยังขาด</span>
              <span className="font-mono text-lg font-bold tabular-nums">{need}</span>
            </p>
          )}
          {detail && <p className="mt-1 text-[0.8125rem] leading-snug text-base-content/80">{detail}</p>}
        </div>
        {excess && (
          <p className="mt-2 text-xs leading-snug text-base-content/65">
            <span className="font-semibold">เกินจุดสมดุล:</span> {excess}
          </p>
        )}
      </div>
    </section>
  );
}

type Summary = {
  value: number;
  steps: { label: string; value: string }[];
  /** The one thing still missing for the part to reach 0, short ("0.50 วิ", "530 แต้ม"); null when it is 0 already. */
  need: string | null;
  /** What to say when `need` is null; "ถึง 0 แล้ว" when not given. */
  done?: string;
  /** One sentence on how to get there, or why it cannot. */
  detail?: string;
  /** What is spent past the Balance point. */
  excess?: string;
};

/* The result of one part, the steps from its base to that result, and what is still missing for it to reach 0. */
function summaryOf(id: GroupId, r: CastResult, input: CastInput): Summary {
  if (id === "fix") {
    return {
      value: r.fixed,
      steps: [
        { label: "Base", value: fmt(input.fixedCast) },
        { label: "หักวินาที", value: fmt(r.fixedAfterSeconds) },
        { label: "ลด %", value: fmt(r.fixed) },
      ],
      need: r.fixed <= 0 ? null : `${fmt(r.fixedAfterSeconds)} วิ`,
      detail: r.fixed <= 0 ? undefined : "ลดแบบวินาทีเพิ่ม หรือใช้ % ลด 100% · DEX/INT ช่วยไม่ได้",
    };
  }

  if (id === "vct") {
    return {
      value: r.vct,
      steps: [
        { label: "Base", value: fmt(input.baseVct) },
        { label: "หักวินาที", value: fmt(r.vctAfterSeconds) },
        { label: `DEX/INT −${fmt((1 - r.statMultiplier) * 100, 1)}%`, value: fmt(r.vctAfterStats) },
        { label: "เกียร์", value: fmt(r.vctAfterGear) },
        { label: "สกิล", value: fmt(r.vct) },
      ],
      need: r.vct <= 0 ? null : `${fmt(r.statPointsMissing, 0)} แต้ม`,
      detail:
        r.vct <= 0
          ? undefined
          : `DEX×2 + INT ตอนนี้ ${fmt(r.statPoints, 0)} / ${VCT_STAT_CAP} (เท่ากับ DEX อีก ${fmt(r.statPointsMissing / 2, 1)}) หรือลดแบบวินาที / % เพิ่ม`,
    };
  }

  if (id === "wait") {
    const longer = r.waitSource === "global" ? "Global CD" : "ASPD delay";
    let need: string | null;
    let detail: string;
    if (r.waitSource === "aspd" && r.aspdMissing <= 0) {
      need = null;
      detail = `ASPD ${MAX_ASPD} สูงสุดแล้ว ASPD delay ต่ำสุดได้ ${fmt(r.aspdDelay)} วิ`;
    } else if (r.waitSource === "aspd") {
      need = `ASPD ${fmt(r.aspdMissing, 0)}`;
      detail = `ต้องถึง ASPD ${fmt(r.aspdNeeded, 0)} จึงถึงจุดสมดุล${r.globalCd > 0 ? ` แล้ว Global CD ${fmt(r.globalCd)} วิ จะเป็นตัวกำหนด` : ""}`;
    } else {
      need = r.globalCdReductionMissing > 0 ? `${fmt(r.globalCdReductionMissing, 0)}%` : null;
      detail = `ลด Global CD รวม ${fmt(r.globalCdReductionNeeded, 0)}% จะเท่ากับ ASPD delay ${fmt(r.aspdDelay)} วิ (ASPD ${fmt(input.aspd, 0)})`;
    }

    const excess =
      r.waitSource === "aspd" && r.globalCdReductionWasted > 0
        ? `ลด Global CD เกินไป ${fmt(r.globalCdReductionWasted, 0)}% (พอที่ ${fmt(r.globalCdReductionNeeded, 0)}%)`
        : r.waitSource === "global" && r.aspdExcess > 0
          ? `ASPD เกินที่สกิลนี้ใช้ ${fmt(r.aspdExcess, 0)} (พอที่ ASPD ${fmt(r.aspdBalance, 0)}) อาจยังช่วยการตีปกติ`
          : undefined;

    return {
      value: r.wait,
      steps: [
        { label: "Global CD", value: fmt(r.globalCd) },
        { label: "ASPD delay", value: fmt(r.aspdDelay) },
        { label: `ใช้ ${longer}`, value: fmt(r.wait) },
      ],
      need,
      // The wait never reaches 0 (the ASPD delay is always there): done here means nothing more can shorten it.
      done: r.waitSource === "aspd" ? "ลดต่อไม่ได้แล้ว" : "ถึงจุดสมดุลแล้ว",
      detail,
      excess,
    };
  }

  return {
    value: r.skillCd,
    steps: [
      { label: "Base", value: fmt(input.skillCd) },
      { label: "หักวินาที", value: fmt(r.skillCdAfterSeconds) },
      { label: "ลด %", value: fmt(r.skillCd) },
    ],
    need: r.skillCd <= 0 ? null : `${fmt(r.skillCdAfterSeconds)} วิ`,
    detail:
      r.skillCd <= 0
        ? undefined
        : r.skillCd > r.wait
          ? `นานกว่าเวลารอ ${fmt(r.skillCd - r.wait)} วิ สกิลเดิมจึงต้องรอเพิ่ม · ลดได้ด้วยของที่ระบุชื่อสกิลเท่านั้น`
          : "ไม่นานกว่าเวลารอ จึงไม่ทำให้ใช้สกิลเดิมช้าลง · ลดได้ด้วยของที่ระบุชื่อสกิลเท่านั้น",
  };
}
