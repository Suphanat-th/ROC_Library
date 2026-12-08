"use client";

/* "ตีแต่ละขั้นกี่ครั้ง" as a Forge HUD: the forge's dark panel with a faint grid, a column per level (or per step of
   the BP options) of how many attempts this run made from it, split by outcome, each lit like a neon tube, with a
   glowing tick at the average the maths expects there and the step being worked framed in gold. Outcome colours are
   stacked success, Downgrade, Protected, Break (bottom to top); checked with the dataviz validator on the dark panel
   (all checks pass); Downgrade also carries a hatch, the legend names every colour, and a table view holds the numbers.
   Bars grow in 0.3 s; the gold frame breathes only when motion is welcome. */

export interface LevelRow {
  /** The level the attempts were made from (they aim at from + 1), or the step's number. */
  from: number;
  /** Attempts the maths expects from this level on the way to the target. */
  average: number;
  success: number;
  downgrade: number;
  protected: number;
  break: number;
}

export type ChartOutcome = "success" | "downgrade" | "protected" | "break";
type Outcome = ChartOutcome;

/** How a row is named: short under a column, long in the table and the tip. */
export interface RowLabel {
  short: string;
  long: string;
}

const levelLabel = (from: number): RowLabel => ({ short: `+${from + 1}`, long: `+${from} → +${from + 1}` });

const HATCH = "bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.4)_0_2px,transparent_2px_6px)]";

const OUTCOMES: { id: Outcome; name: string; fill: string; glow: string }[] = [
  { id: "success", name: "สำเร็จ", fill: "bg-[#10b981]", glow: "shadow-[0_0_14px_-2px_#10b981]" },
  { id: "downgrade", name: "Downgrade", fill: `bg-[#d97706] ${HATCH}`, glow: "shadow-[0_0_14px_-2px_#d97706]" },
  { id: "protected", name: "Protected (BSB)", fill: "bg-[#0ea5e9]", glow: "shadow-[0_0_14px_-2px_#0ea5e9]" },
  { id: "break", name: "Break", fill: "bg-[#ef4444]", glow: "shadow-[0_0_14px_-2px_#ef4444]" },
];

interface Look {
  outcomes: typeof OUTCOMES;
  labelOf: (from: number) => RowLabel;
}

const whole = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 });
const tenth = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 1 });
const fmtAvg = (n: number) => (Number.isFinite(n) ? tenth.format(n) : "มาก");

const totalOf = (r: LevelRow) => r.success + r.downgrade + r.protected + r.break;

/** A round step for about four grid lines under `top`. */
const gridStep = (top: number) => {
  const raw = top / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
};

export default function LevelChart({
  rows,
  shown,
  title = "ตีแต่ละขั้นกี่ครั้ง",
  names = {},
  labelOf = levelLabel,
  current = null,
  embedded = false,
}: {
  rows: LevelRow[];
  shown: Outcome[];
  title?: string;
  /** Outcome names in place of the usual ones (BP options name their own outcomes). */
  names?: Partial<Record<Outcome, string>>;
  labelOf?: (from: number) => RowLabel;
  /** The row being worked now, framed in gold. */
  current?: number | null;
  /** Drawn inside a `ChartPanel` with other charts, without a panel of its own. */
  embedded?: boolean;
}) {
  const outcomes = OUTCOMES.filter((o) => shown.includes(o.id)).map((o) => ({ ...o, name: names[o.id] ?? o.name }));
  const look: Look = { outcomes, labelOf };
  const top = Math.max(1, ...rows.map((r) => Math.max(totalOf(r), Number.isFinite(r.average) ? r.average : 0))) * 1.15;
  const step = gridStep(top);
  const ticks = Array.from({ length: Math.floor(top / step) }, (_, i) => (i + 1) * step);
  const empty = rows.every((r) => totalOf(r) === 0);
  const attempts = rows.reduce((sum, r) => sum + totalOf(r), 0);

  const Heading = embedded ? "h3" : "h2";
  const content = (
    <>
      <div className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <Heading className={embedded ? "text-lg font-bold" : "text-xl font-bold"}>{title}</Heading>
          <p className="mt-0.5 text-sm text-stone-400">
            {empty ? "ยังไม่ได้ตี เส้นแสงคือจำนวนครั้งเฉลี่ยของแต่ละขั้น" : `รอบนี้ ${whole.format(attempts)} ครั้ง · แท่งคือรอบนี้ เส้นแสงคือค่าเฉลี่ย`}
          </p>
        </div>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-300" aria-label="คำอธิบายสี">
          {outcomes.map((o) => (
            <li key={o.id} className="flex items-center gap-1.5">
              <span aria-hidden className={`h-3 w-3 rounded-[3px] ${o.fill} ${o.glow}`} />
              {o.name}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="w-4 border-t-2 border-dashed border-white/90 drop-shadow-[0_0_4px_rgba(255,255,255,0.8)]" />
            เฉลี่ย
          </li>
        </ul>
      </div>

      {/* Columns on a wide screen, over the grid lines and their numbers */}
      <div className="relative mt-6 hidden sm:block">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64">
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-dashed border-white/10" style={{ bottom: `${(t / top) * 100}%` }}>
              <span className="absolute -top-2.5 left-0 font-mono text-[0.65rem] text-stone-500">{whole.format(t)}</span>
            </div>
          ))}
        </div>
        <div className="relative ml-9 flex h-64 items-end gap-2 border-b border-amber-200/20" role="list">
          {rows.map((r) => (
            <Column key={r.from} row={r} top={top} look={look} now={r.from === current} />
          ))}
        </div>
        <div className="ml-9 mt-2 flex gap-2" aria-hidden>
          {rows.map((r) => (
            <span
              key={r.from}
              className={`flex-1 text-center font-mono text-xs font-semibold tabular-nums ${r.from === current ? "text-amber-300" : "text-stone-400"}`}
            >
              {labelOf(r.from).short}
            </span>
          ))}
        </div>
      </div>

      {/* Rows on a phone */}
      <ol className="relative mt-5 space-y-2 sm:hidden">
        {rows.map((r) => (
          <BarRow key={r.from} row={r} top={top} look={look} now={r.from === current} />
        ))}
      </ol>

      <details className="relative mt-5 text-sm">
        <summary className="cursor-pointer select-none text-stone-400 hover:text-stone-200">ดูเป็นตาราง</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full font-mono tabular-nums">
            <thead>
              <tr className="text-xs text-stone-400">
                <th className="py-1 text-left font-normal">ขั้น</th>
                <th className="py-1 text-right font-normal">ครั้ง</th>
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
                <tr key={r.from} className={`border-t border-white/10 ${r.from === current ? "text-amber-200" : ""}`}>
                  <td className="py-1.5">{labelOf(r.from).long}</td>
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
    </>
  );
  if (embedded)
    return (
      <div role="group" aria-label={title} className="relative">
        {content}
      </div>
    );
  return <ChartPanel label={title}>{content}</ChartPanel>;
}

/** The Forge HUD's dark panel; holds one chart, or several divided by a line (a BP run: refining, then the options). */
export function ChartPanel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section
      aria-label={label}
      className="relative mt-6 overflow-hidden rounded-box bg-[#140a07] p-4 text-stone-100 shadow-lg ring-1 ring-black/20 sm:p-6"
    >
      {/* The panel's light: an ember glow from below and a faint scan grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(234,88,12,0.22),transparent_60%),linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[length:100%_100%,24px_24px,24px_24px]"
      />
      <p className="relative font-mono text-[0.65rem] uppercase tracking-[0.25em] text-amber-300/70">Forge log</p>
      <div className="[&>*+*]:mt-8 [&>*+*]:border-t [&>*+*]:border-white/10 [&>*+*]:pt-6">{children}</div>
    </section>
  );
}

/** What a column or row tells on hover, focus or tap. */
function Tip({ row, look: { outcomes, labelOf }, className }: { row: LevelRow; look: Look; className: string }) {
  return (
    <div
      role="tooltip"
      className={`pointer-events-none absolute z-10 hidden w-48 rounded-lg border border-amber-300/30 bg-stone-950/95 p-2.5 text-xs text-stone-100 shadow-[0_0_24px_-6px_rgba(251,191,36,0.5)] group-hover:block group-focus-visible:block ${className}`}
    >
      <p className="font-semibold text-amber-200">
        {labelOf(row.from).long} · {whole.format(totalOf(row))} ครั้ง
      </p>
      <ul className="mt-1 space-y-0.5 font-mono tabular-nums">
        {outcomes.map((o) => (
          <li key={o.id} className="flex items-center gap-1.5">
            <span aria-hidden className={`h-2.5 w-2.5 rounded-[2px] ${o.fill}`} />
            <span className="flex-1 font-sans">{o.name}</span>
            {whole.format(row[o.id])}
          </li>
        ))}
        <li className="flex justify-between text-stone-400">
          <span className="font-sans">เฉลี่ย</span>
          {fmtAvg(row.average)}
        </li>
      </ul>
    </div>
  );
}

const describe = (row: LevelRow, { outcomes, labelOf }: Look) =>
  `${labelOf(row.from).long}: ${whole.format(totalOf(row))} ครั้ง, ` +
  outcomes.map((o) => `${o.name} ${whole.format(row[o.id])}`).join(", ") +
  `, เฉลี่ย ${fmtAvg(row.average)}`;

/** The gold frame of the step being worked; it breathes only when motion is welcome. */
function NowFrame({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute rounded-md bg-amber-400/10 shadow-[0_0_18px_-4px_rgba(251,191,36,0.7)] ring-1 ring-amber-300/70 motion-safe:animate-pulse ${className}`}
    />
  );
}

function Column({ row, top, look, now }: { row: LevelRow; top: number; look: Look; now: boolean }) {
  const total = totalOf(row);
  const parts = look.outcomes.filter((o) => row[o.id] > 0);
  return (
    <div
      role="listitem"
      tabIndex={0}
      aria-label={describe(row, look)}
      aria-current={now ? "step" : undefined}
      className="group relative flex h-full flex-1 items-end justify-center outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-amber-300"
    >
      {now && <NowFrame className="-inset-x-0.5 -bottom-px top-0" />}
      {/* hover target wider than the bar */}
      <div className="relative flex h-full w-full max-w-14 flex-col justify-end">
        {total > 0 && (
          <span className="relative z-[1] mx-auto mb-1 font-mono text-xs font-semibold tabular-nums text-amber-100" aria-hidden>
            {whole.format(total)}
          </span>
        )}
        <div
          className="flex flex-col-reverse gap-[2px] rounded-t-[4px] transition-[height] duration-300 ease-out group-hover:brightness-125"
          style={{ height: `${(total / top) * 100}%` }}
        >
          {parts.map((o, i) => (
            <div
              key={o.id}
              className={`min-h-[2px] ${o.fill} ${o.glow} ${i === parts.length - 1 ? "rounded-t-[4px] border-t border-white/60" : ""}`}
              style={{ flexGrow: row[o.id], flexBasis: 0 }}
            />
          ))}
        </div>
        {Number.isFinite(row.average) && (
          <span
            aria-hidden
            className="absolute -inset-x-1.5 border-t-2 border-dashed border-white/90 drop-shadow-[0_0_4px_rgba(255,255,255,0.9)] transition-[bottom] duration-300"
            style={{ bottom: `${Math.min(row.average / top, 1) * 100}%` }}
          />
        )}
      </div>
      <Tip row={row} look={look} className="bottom-full left-1/2 mb-2 -translate-x-1/2" />
    </div>
  );
}

function BarRow({ row, top, look, now }: { row: LevelRow; top: number; look: Look; now: boolean }) {
  const total = totalOf(row);
  const parts = look.outcomes.filter((o) => row[o.id] > 0);
  return (
    <li
      tabIndex={0}
      aria-label={describe(row, look)}
      aria-current={now ? "step" : undefined}
      className="group relative grid grid-cols-[3.5rem_minmax(0,1fr)_3rem] items-center gap-2 outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-amber-300"
    >
      {now && <NowFrame className="-inset-x-1 -inset-y-0.5" />}
      <span className={`relative font-mono text-sm font-semibold tabular-nums ${now ? "text-amber-300" : "text-stone-300"}`}>
        {look.labelOf(row.from).short}
      </span>
      <div className="relative h-6 rounded-r-[4px] bg-white/[0.03]">
        <div className="flex h-full gap-[2px] transition-[width] duration-300 ease-out" style={{ width: `${(total / top) * 100}%` }}>
          {parts.map((o, i) => (
            <div
              key={o.id}
              className={`min-w-[2px] ${o.fill} ${o.glow} ${i === parts.length - 1 ? "rounded-r-[4px] border-r border-white/60" : ""}`}
              style={{ flexGrow: row[o.id], flexBasis: 0 }}
            />
          ))}
        </div>
        {Number.isFinite(row.average) && (
          <span
            aria-hidden
            className="absolute -inset-y-1 border-l-2 border-dashed border-white/90 drop-shadow-[0_0_4px_rgba(255,255,255,0.9)] transition-[left] duration-300"
            style={{ left: `${Math.min(row.average / top, 1) * 100}%` }}
          />
        )}
      </div>
      <span className="relative text-right font-mono text-sm font-semibold tabular-nums text-amber-100">{whole.format(total)}</span>
      <Tip row={row} look={look} className="left-14 top-full mt-1" />
    </li>
  );
}
