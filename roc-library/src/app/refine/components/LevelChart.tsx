"use client";

/* "ตีแต่ละขั้นกี่ครั้ง": for each level, how many Refine attempts this run made from it, split by outcome, with a tick
   at the average the maths expects there. Outcome colours are stacked success, Downgrade, Protected, Break (bottom to
   top), the order that keeps green away from red for colour-blind readers (checked with the dataviz validator, light
   and dark); Downgrade also carries a hatch, the legend names every colour, and a table view holds the same numbers. */

export interface LevelRow {
  /** The level the attempts were made from (they aim at from + 1). */
  from: number;
  /** Attempts the maths expects from this level on the way to the target. */
  average: number;
  success: number;
  downgrade: number;
  protected: number;
  break: number;
}

type Outcome = "success" | "downgrade" | "protected" | "break";

const OUTCOMES: { id: Outcome; name: string; fill: string }[] = [
  { id: "success", name: "สำเร็จ", fill: "bg-[#16a34a]" },
  {
    id: "downgrade",
    name: "Downgrade",
    fill: "bg-[#f59e0b] dark:bg-[#d97706] bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.45)_0_2px,transparent_2px_6px)]",
  },
  { id: "protected", name: "Protected (BSB)", fill: "bg-[#0ea5e9]" },
  { id: "break", name: "Break", fill: "bg-[#dc2626] dark:bg-[#ef4444]" },
];

const whole = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 });
const tenth = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 1 });
const fmtAvg = (n: number) => (Number.isFinite(n) ? tenth.format(n) : "มาก");

const totalOf = (r: LevelRow) => r.success + r.downgrade + r.protected + r.break;

export default function LevelChart({ rows, shown }: { rows: LevelRow[]; shown: Outcome[] }) {
  const outcomes = OUTCOMES.filter((o) => shown.includes(o.id));
  const top = Math.max(1, ...rows.map((r) => Math.max(totalOf(r), Number.isFinite(r.average) ? r.average : 0))) * 1.15;
  const empty = rows.every((r) => totalOf(r) === 0);

  return (
    <section aria-label="ตีแต่ละขั้นกี่ครั้ง" className="mt-6 rounded-box border border-base-300 bg-base-100 p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <div>
          <h2 className="text-xl font-bold">ตีแต่ละขั้นกี่ครั้ง</h2>
          <p className="mt-0.5 text-sm text-base-content/60">
            {empty ? "ยังไม่ได้ตี ขีดประคือจำนวนครั้งเฉลี่ยของแต่ละขั้น" : "แท่งคือรอบนี้ ขีดประคือค่าเฉลี่ย"}
          </p>
        </div>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" aria-label="คำอธิบายสี">
          {outcomes.map((o) => (
            <li key={o.id} className="flex items-center gap-1.5">
              <span aria-hidden className={`h-3 w-3 rounded-[3px] ${o.fill}`} />
              {o.name}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="w-4 border-t-2 border-dashed border-base-content/70" />
            เฉลี่ย
          </li>
        </ul>
      </div>

      {/* Columns on a wide screen */}
      <div className="mt-5 hidden h-60 items-end gap-2 border-b border-base-300 sm:flex" role="list">
        {rows.map((r) => (
          <Column key={r.from} row={r} top={top} outcomes={outcomes} />
        ))}
      </div>
      <div className="mt-1.5 hidden gap-2 sm:flex" aria-hidden>
        {rows.map((r) => (
          <span key={r.from} className="flex-1 text-center text-sm font-semibold tabular-nums">
            +{r.from + 1}
          </span>
        ))}
      </div>

      {/* Rows on a phone */}
      <ol className="mt-4 space-y-2 sm:hidden">
        {rows.map((r) => (
          <BarRow key={r.from} row={r} top={top} outcomes={outcomes} />
        ))}
      </ol>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer select-none text-base-content/70">ดูเป็นตาราง</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full tabular-nums">
            <thead>
              <tr className="text-xs text-base-content/60">
                <th className="py-1 text-left font-normal">ขั้น</th>
                <th className="py-1 text-right font-normal">ตี</th>
                {outcomes.map((o) => (
                  <th key={o.id} className="py-1 text-right font-normal">
                    {o.name}
                  </th>
                ))}
                <th className="py-1 text-right font-normal">เฉลี่ย</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.from} className="border-t border-base-200">
                  <td className="py-1.5">
                    +{r.from} → +{r.from + 1}
                  </td>
                  <td className="py-1.5 text-right font-semibold">{whole.format(totalOf(r))}</td>
                  {outcomes.map((o) => (
                    <td key={o.id} className="py-1.5 text-right">
                      {whole.format(r[o.id])}
                    </td>
                  ))}
                  <td className="py-1.5 text-right">{fmtAvg(r.average)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

/** What a column or row tells on hover, focus or tap. */
function Tip({ row, outcomes, className }: { row: LevelRow; outcomes: typeof OUTCOMES; className: string }) {
  return (
    <div
      role="tooltip"
      className={`pointer-events-none absolute z-10 hidden w-44 rounded-lg border border-base-300 bg-base-100 p-2.5 text-xs shadow-lg group-hover:block group-focus-visible:block ${className}`}
    >
      <p className="font-semibold">
        +{row.from} → +{row.from + 1} · ตี {whole.format(totalOf(row))} ครั้ง
      </p>
      <ul className="mt-1 space-y-0.5 tabular-nums">
        {outcomes.map((o) => (
          <li key={o.id} className="flex items-center gap-1.5">
            <span aria-hidden className={`h-2.5 w-2.5 rounded-[2px] ${o.fill}`} />
            <span className="flex-1">{o.name}</span>
            {whole.format(row[o.id])}
          </li>
        ))}
        <li className="flex justify-between text-base-content/70">
          <span>เฉลี่ย</span>
          {fmtAvg(row.average)}
        </li>
      </ul>
    </div>
  );
}

const describe = (row: LevelRow, outcomes: typeof OUTCOMES) =>
  `ขึ้น +${row.from + 1}: ตี ${whole.format(totalOf(row))} ครั้ง, ` +
  outcomes.map((o) => `${o.name} ${whole.format(row[o.id])}`).join(", ") +
  `, เฉลี่ย ${fmtAvg(row.average)}`;

function Column({ row, top, outcomes }: { row: LevelRow; top: number; outcomes: typeof OUTCOMES }) {
  const total = totalOf(row);
  const parts = outcomes.filter((o) => row[o.id] > 0);
  return (
    <div
      role="listitem"
      tabIndex={0}
      aria-label={describe(row, outcomes)}
      className="group relative flex h-full flex-1 items-end justify-center outline-none"
    >
      {/* hover target wider than the bar */}
      <div className="relative flex h-full w-full max-w-16 flex-col justify-end">
        {total > 0 && (
          <span className="relative z-[1] mx-auto mb-1 rounded bg-base-100 px-1 text-center text-xs font-semibold tabular-nums" aria-hidden>
            {whole.format(total)}
          </span>
        )}
        <div
          className="flex flex-col-reverse gap-[2px] overflow-hidden rounded-t-[4px] group-hover:brightness-110"
          style={{ height: `${(total / top) * 100}%` }}
        >
          {parts.map((o) => (
            <div key={o.id} className={`min-h-[2px] ${o.fill}`} style={{ flexGrow: row[o.id], flexBasis: 0 }} />
          ))}
        </div>
        {Number.isFinite(row.average) && (
          <span
            aria-hidden
            className="absolute -inset-x-1 border-t-2 border-dashed border-base-content/70"
            style={{ bottom: `${Math.min(row.average / top, 1) * 100}%` }}
          />
        )}
      </div>
      <Tip row={row} outcomes={outcomes} className="bottom-full left-1/2 mb-2 -translate-x-1/2" />
    </div>
  );
}

function BarRow({ row, top, outcomes }: { row: LevelRow; top: number; outcomes: typeof OUTCOMES }) {
  const total = totalOf(row);
  const parts = outcomes.filter((o) => row[o.id] > 0);
  return (
    <li
      tabIndex={0}
      aria-label={describe(row, outcomes)}
      className="group relative grid grid-cols-[2.5rem_minmax(0,1fr)_3rem] items-center gap-2 outline-none"
    >
      <span className="text-sm font-semibold tabular-nums">+{row.from + 1}</span>
      <div className="relative h-6">
        <div className="flex h-full gap-[2px] overflow-hidden rounded-r-[4px]" style={{ width: `${(total / top) * 100}%` }}>
          {parts.map((o) => (
            <div key={o.id} className={`min-w-[2px] ${o.fill}`} style={{ flexGrow: row[o.id], flexBasis: 0 }} />
          ))}
        </div>
        {Number.isFinite(row.average) && (
          <span
            aria-hidden
            className="absolute -inset-y-1 border-l-2 border-dashed border-base-content/70"
            style={{ left: `${Math.min(row.average / top, 1) * 100}%` }}
          />
        )}
      </div>
      <span className="text-right text-sm font-semibold tabular-nums">{whole.format(total)}</span>
      <Tip row={row} outcomes={outcomes} className="left-10 top-full mt-1" />
    </li>
  );
}
