/* The maths of the Refine simulator (see GLOSSARY: Material plan, Refine attempt, Break, Downgrade, Blacksmith
   Blessing, Protected, Average cost, Stock to prepare). A Break does not end anything here: the simulator carries on
   from the same Refine level, as if the player had another piece at that level. A Downgrade drops one level (never
   below +0). A Fail under a Blessing is Protected: the level stays. BP equipment has its own table: a Fail is a Downgrade
   that never goes under a Refine floor, or Protected under a God Furnace; a God Hammer raises the chance. */

import {
  BLESSING_MAX,
  FAIL_OF,
  MATERIAL_KINDS,
  blessingCost,
  bpFailTo,
  successRate,
  type BpTable,
  type Equipment,
  type MaterialKind,
} from "@/data/refineRates";

export interface PlanRow {
  /** The Refine level this row starts at. */
  from: number;
  kind: MaterialKind;
}

export interface RefineSetup {
  equipment: Equipment;
  /** Sorted by `from`; the first row starts at the current Refine level. */
  plan: PlanRow[];
  start: number;
  target: number;
  event: boolean;
  /** The level from which Blacksmith Blessings are used (up to +13), or null for none. */
  blessingFrom: number | null;
}

export type FailKind = "break" | "downgrade" | "protected";

/** Blessings one attempt from +`level` spends under this setup (0 when none is used there). */
export const blessingsAt = (setup: RefineSetup, level: number) =>
  setup.blessingFrom !== null && level >= setup.blessingFrom && level <= BLESSING_MAX ? blessingCost(level) : 0;

export type Tally = Record<MaterialKind, number>;

export const emptyTally = (): Tally => ({ ore: 0, hi: 0, enriched: 0, hd: 0 });

/** The material the Material plan uses for an attempt made from +`level` (below the first row: the first row's). */
export function kindAt(plan: PlanRow[], level: number): MaterialKind {
  let kind = plan[0].kind;
  for (const row of plan) if (row.from <= level) kind = row.kind;
  return kind;
}

export interface AttemptResult {
  from: number;
  to: number;
  /** The Refine material used; null for BP equipment. */
  kind: MaterialKind | null;
  /** Mysterious Medals spent (BP equipment only). */
  medals: number;
  /** Zeny the event smith took (BP equipment only; an ordinary Refine fee is the player's own setting). */
  fee: number;
  /** Blacksmith Blessings spent on it. */
  blessings: number;
  /** God Furnaces and God Hammers spent on it (BP equipment only). */
  furnaces: number;
  hammers: number;
  success: boolean;
  /** What the Fail did; null on a Success. */
  fail: FailKind | null;
}

/** One Refine attempt from +`level`. */
export function attempt(setup: RefineSetup, level: number, random = Math.random): AttemptResult {
  const kind = kindAt(setup.plan, level);
  const blessings = blessingsAt(setup, level);
  const success = random() < successRate(setup.equipment, kind, level, setup.event);
  const spent = { kind, medals: 0, fee: 0, blessings, furnaces: 0, hammers: 0 };
  if (success) return { from: level, to: level + 1, ...spent, success, fail: null };
  const fail: FailKind = blessings > 0 ? "protected" : FAIL_OF[kind];
  return { from: level, to: fail === "downgrade" ? Math.max(0, level - 1) : level, ...spent, success, fail };
}

/* The refining as a chain over the levels +0 .. +target-1; reaching the target ends it. */
interface Chain {
  n: number;
  kind: (MaterialKind | null)[];
  p: number[];
  /** What a Fail from each level is, and where it goes. */
  fail: FailKind[];
  failTo: number[];
  /** Blessings one attempt from each level spends. */
  cost: number[];
}

function chainOf(setup: RefineSetup): Chain {
  const n = setup.target;
  const kind: MaterialKind[] = [];
  const p: number[] = [];
  const fail: FailKind[] = [];
  const failTo: number[] = [];
  const cost: number[] = [];
  for (let i = 0; i < n; i++) {
    kind.push(kindAt(setup.plan, i));
    p.push(successRate(setup.equipment, kind[i], i, setup.event));
    cost.push(blessingsAt(setup, i));
    fail.push(cost[i] > 0 ? "protected" : FAIL_OF[kind[i]]);
    failTo.push(fail[i] === "downgrade" ? Math.max(0, i - 1) : i);
  }
  return { n, kind, p, fail, failTo, cost };
}

/** Solves a x = b (small dense systems; a is changed). */
function solve(a: number[][], b: number[]): number[] {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[pivot][c])) pivot = r;
    [a[c], a[pivot]] = [a[pivot], a[c]];
    [b[c], b[pivot]] = [b[pivot], b[c]];
    for (let r = 0; r < n; r++) {
      if (r === c || a[r][c] === 0) continue;
      const f = a[r][c] / a[c][c];
      for (let k = c; k < n; k++) a[r][k] -= f * a[c][k];
      b[r] -= f * b[c];
    }
  }
  return b.map((v, i) => v / a[i][i]);
}

export interface AverageCost {
  attempts: number;
  byKind: Tally;
  blessings: number;
  medals: number;
  /** Zeny paid to the event smith (BP equipment). */
  fees: number;
  furnaces: number;
  hammers: number;
  breaks: number;
  downgrades: number;
  protected: number;
  /** Attempts made from each level. */
  visits: number[];
}

const noCost = (): AverageCost => ({
  attempts: 0,
  byKind: emptyTally(),
  blessings: 0,
  medals: 0,
  fees: 0,
  furnaces: 0,
  hammers: 0,
  breaks: 0,
  downgrades: 0,
  protected: 0,
  visits: [],
});

/** Expected attempts from each level of the chain, starting at `start`: v solves v = e_start + v Q, i.e. (I - Q)^T v = e_start. */
function visitsOf({ n, p, failTo }: Chain, start: number): number[] {
  const a = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r === c ? 1 : 0)));
  for (let i = 0; i < n; i++) {
    if (i + 1 < n) a[i + 1][i] -= p[i];
    a[failTo[i]][i] -= 1 - p[i];
  }
  const b = Array.from({ length: n }, (_, i) => (i === start ? 1 : 0));
  return solve(a, b).map((v) => Math.max(0, v));
}

/** What reaching the target takes on average (expected attempts from each level of the chain). */
export function averageCost(setup: RefineSetup): AverageCost {
  const result = noCost();
  if (setup.start >= setup.target) return result;
  const chain = chainOf(setup);
  const { kind, p, fail, cost } = chain;
  const visits = visitsOf(chain, setup.start);
  result.visits = visits;
  visits.forEach((v, i) => {
    result.attempts += v;
    if (kind[i]) result.byKind[kind[i]] += v;
    result.blessings += v * cost[i];
    if (fail[i] === "break") result.breaks += v * (1 - p[i]);
    else if (fail[i] === "downgrade") result.downgrades += v * (1 - p[i]);
    else result.protected += v * (1 - p[i]);
  });
  return result;
}

type Matrix = number[][];

const multiply = (x: Matrix, y: Matrix): Matrix => x.map((row) => y[0].map((_, c) => row.reduce((sum, v, k) => sum + v * y[k][c], 0)));

const apply = (d: number[], m: Matrix): number[] => m[0].map((_, c) => d.reduce((sum, v, k) => sum + v * m[k][c], 0));

const sum = (d: number[]) => d.reduce((s, v) => s + v, 0);

/**
 * How many of `kind` are needed to reach the target with chance `q`: the smallest count n such that the refining is
 * over having spent at most n of that kind. Null when the plan never uses it; Infinity past 2^50.
 */
export function stockToPrepare(setup: RefineSetup, kind: MaterialKind, q: number): number | null {
  if (setup.start >= setup.target) return null;
  const chain = chainOf(setup);
  return quantile(
    chain,
    setup.start,
    chain.kind.map((k) => (k === kind ? 1 : 0)),
    q,
  );
}

/** How many Blacksmith Blessings are needed to reach the target with chance `q`; null when none are used. */
export function blessingStock(setup: RefineSetup, q: number): number | null {
  if (setup.start >= setup.target) return null;
  const chain = chainOf(setup);
  return quantile(chain, setup.start, chain.cost, q);
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** The largest count the weighted search below will reach before it gives up (shown as "too many"). */
const COUNT_LIMIT = 2_000_000;

/**
 * The smallest total T such that the refining is over, having spent at most T, with chance `q`, where an attempt from
 * level i spends `weight[i]` (0 for levels that spend none). Infinity past the search's limit.
 */
function quantile(chain: Chain, start: number, weight: number[], q: number): number | null {
  const { n, p, failTo } = chain;
  // Totals only move in steps of the weights' greatest common divisor: walk in those steps.
  const g = weight.filter((w) => w > 0).reduce((a, b) => gcd(a, b), 0) || 1;
  if (g > 1) {
    const found = quantile(
      chain,
      start,
      weight.map((w) => w / g),
      q,
    );
    return found === null ? null : found * g;
  }
  const inK = weight.map((w) => w > 0);
  const K = weight.map((_, i) => i).filter((i) => inK[i]);
  if (K.length === 0) return null;
  const others = weight.map((_, i) => i).filter((i) => !inK[i]);

  // From a level that spends nothing, where the refining next stands at a level that spends (columns K), or done.
  const hit = new Map<number, number[]>(); // level -> distribution over K (the rest is "done")
  if (others.length) {
    const posO = new Map(others.map((s, j) => [s, j]));
    // For each target column (each K level, then "done"), solve (I - Q_OO) h = P_O,col.
    const cols: number[][] = [];
    for (const col of [...K, n]) {
      const a = others.map((_, r) => others.map((_, c) => (r === c ? 1 : 0)));
      const b = others.map(() => 0);
      others.forEach((s, r) => {
        const moves: [number, number][] = [
          [s + 1, p[s]],
          [failTo[s], 1 - p[s]],
        ];
        for (const [to, w] of moves) {
          if (to === col) b[r] += w;
          else if (to < n && !inK[to]) a[r][posO.get(to)!] -= w;
        }
      });
      cols.push(solve(a, b));
    }
    others.forEach((s, r) =>
      hit.set(
        s,
        K.map((_, j) => cols[j][r]),
      ),
    );
  }
  const landOn = (level: number): number[] => {
    if (level >= n) return K.map(() => 0);
    if (inK[level]) return K.map((s) => (s === level ? 1 : 0));
    return hit.get(level)!;
  };

  // One attempt that spends, then on to the next level that spends (or done).
  const m: Matrix = K.map((s) => {
    const up = landOn(s + 1);
    const down = landOn(failTo[s]);
    return K.map((_, j) => p[s] * up[j] + (1 - p[s]) * down[j]);
  });

  let d = landOn(start);
  if (1 - sum(d) >= q) return 0;

  // Every attempt spends the same: count attempts by binary lifting over powers M^(2^j).
  const weights = new Set(K.map((s) => weight[s]));
  if (weights.size === 1) {
    const each = K.length ? weight[K[0]] : 1;
    const powers: Matrix[] = [m];
    while (1 - sum(apply(d, powers[powers.length - 1])) < q) {
      if (powers.length > 50) return Infinity;
      const last = powers[powers.length - 1];
      powers.push(multiply(last, last));
    }
    let count = 0;
    for (let j = powers.length - 1; j >= 0; j--) {
      const next = apply(d, powers[j]);
      if (1 - sum(next) < q) {
        d = next;
        count += 2 ** j;
      }
    }
    return (count + 1) * each;
  }

  // Attempts spend different amounts (Blessings): walk the total spent upwards. waiting[t][j] is the chance of being
  // about to make an attempt from K[j] having spent t so far; what ends at a total is final once every smaller total
  // has been walked, since every attempt spends at least one.
  const waiting = new Map<number, number[]>([[0, d]]);
  const ended = new Map<number, number>([[0, 1 - sum(d)]]);
  let done = 0;
  for (let t = 0; t <= COUNT_LIMIT; t++) {
    done += ended.get(t) ?? 0;
    ended.delete(t);
    if (done >= q - 1e-12) return t;
    const here = waiting.get(t);
    if (!here) continue;
    waiting.delete(t);
    here.forEach((mass, j) => {
      if (mass === 0) return;
      const to = t + weight[K[j]];
      const row = m[j];
      const into = waiting.get(to) ?? K.map(() => 0);
      let kept = 0;
      row.forEach((w, k) => {
        into[k] += mass * w;
        kept += w;
      });
      waiting.set(to, into);
      ended.set(to, (ended.get(to) ?? 0) + mass * (1 - kept));
    });
  }
  return Infinity;
}

// BP equipment -------------------------------------------------------------------------------------------------------

export interface BpSetup {
  table: BpTable;
  start: number;
  target: number;
  /** The steps (by the level they start at) on which God Furnaces and God Hammers are used. */
  furnaceSteps: number[];
  hammerSteps: number[];
}

/** God Furnaces one attempt from +`level` spends under this setup (0 where none is used or none is needed). */
export const bpFurnacesAt = ({ table, furnaceSteps }: BpSetup, level: number) =>
  furnaceSteps.includes(level) ? (table.steps[level]?.furnaces ?? 0) : 0;

/** God Hammers one attempt from +`level` spends (one on each chosen step). */
export const bpHammersAt = ({ hammerSteps }: BpSetup, level: number) => (hammerSteps.includes(level) ? 1 : 0);

/** The chance of the attempt from +`level` under this setup. */
export const bpRateAt = (setup: BpSetup, level: number) => {
  const step = setup.table.steps[level];
  return bpHammersAt(setup, level) > 0 ? step.hammerRate : step.rate;
};

/** One Refine attempt on BP equipment from +`level`. */
export function bpAttempt(setup: BpSetup, level: number, random = Math.random): AttemptResult {
  const { medals, zeny } = setup.table.steps[level];
  const furnaces = bpFurnacesAt(setup, level);
  const spent = { kind: null, medals, fee: zeny, blessings: 0, furnaces, hammers: bpHammersAt(setup, level) };
  if (random() < bpRateAt(setup, level)) return { from: level, to: level + 1, ...spent, success: true, fail: null };
  if (furnaces > 0) return { from: level, to: level, ...spent, success: false, fail: "protected" };
  return { from: level, to: bpFailTo(setup.table, level), ...spent, success: false, fail: "downgrade" };
}

function bpChainOf(setup: BpSetup): Chain {
  const n = setup.target;
  const levels = Array.from({ length: n }, (_, i) => i);
  const kept = levels.map((i) => bpFurnacesAt(setup, i) > 0);
  return {
    n,
    kind: levels.map(() => null),
    p: levels.map((i) => bpRateAt(setup, i)),
    fail: levels.map((i) => (kept[i] ? "protected" : "downgrade")),
    failTo: levels.map((i) => (kept[i] ? i : bpFailTo(setup.table, i))),
    cost: levels.map(() => 0),
  };
}

/** What reaching the target takes on average with BP equipment. */
export function bpAverageCost(setup: BpSetup): AverageCost {
  const result = noCost();
  if (setup.start >= setup.target) return result;
  const chain = bpChainOf(setup);
  result.visits = visitsOf(chain, setup.start);
  result.visits.forEach((v, i) => {
    const { medals, zeny } = setup.table.steps[i];
    result.attempts += v;
    result.medals += v * medals;
    result.fees += v * zeny;
    result.furnaces += v * bpFurnacesAt(setup, i);
    result.hammers += v * bpHammersAt(setup, i);
    if (chain.fail[i] === "protected") result.protected += v * (1 - chain.p[i]);
    else result.downgrades += v * (1 - chain.p[i]);
  });
  return result;
}

/** What a BP item stock counts per attempt from each level. */
const BP_SPENDS = {
  medals: (setup: BpSetup, i: number) => setup.table.steps[i].medals,
  furnaces: bpFurnacesAt,
  hammers: bpHammersAt,
};

/** How many Mysterious Medals, God Furnaces or God Hammers are needed to reach the target with chance `q` (null: none used). */
export function bpStock(setup: BpSetup, what: keyof typeof BP_SPENDS, q: number): number | null {
  if (setup.start >= setup.target) return null;
  const chain = bpChainOf(setup);
  return quantile(
    chain,
    setup.start,
    Array.from({ length: chain.n }, (_, i) => BP_SPENDS[what](setup, i)),
    q,
  );
}

/** The kinds the Material plan uses on the way to the target (a level below the start uses the first row's). */
export function kindsUsed(setup: RefineSetup): MaterialKind[] {
  const used = new Set<MaterialKind>();
  for (let i = setup.start; i < setup.target; i++) used.add(kindAt(setup.plan, i));
  return MATERIAL_KINDS.filter((k) => used.has(k));
}

// Any ladder of steps ---------------------------------------------------------------------------------------------------

/** A ladder of steps: from step i a success goes to i + 1 (past the last: done), a failure to `failTo[i]` (at most i). */
export interface Ladder {
  p: number[];
  failTo: number[];
}

const ladderChain = ({ p, failTo }: Ladder): Chain => ({
  n: p.length,
  kind: p.map(() => null),
  p,
  fail: p.map(() => "downgrade" as const),
  failTo,
  cost: p.map(() => 0),
});

/** Expected attempts made from each step of the ladder, starting at `start`. */
export const ladderVisits = (ladder: Ladder, start: number): number[] =>
  start >= ladder.p.length ? ladder.p.map(() => 0) : visitsOf(ladderChain(ladder), start);

/** The smallest total of `weight` (per attempt from each step) that is enough to finish the ladder with chance `q`. */
export const ladderStock = (ladder: Ladder, start: number, weight: number[], q: number): number | null =>
  start >= ladder.p.length ? null : quantile(ladderChain(ladder), start, weight, q);
