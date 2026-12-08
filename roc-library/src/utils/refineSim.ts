/* The maths of the Refine simulator (see GLOSSARY: Material plan, Refine attempt, Break, Downgrade, Blacksmith
   Blessing, Protected, Average cost, Stock to prepare). A Break does not end anything here: the simulator carries on
   from the same Refine level, as if the player had another piece at that level. A Downgrade drops one level (never
   below +0). A Fail under a Blessing is Protected: the level stays. */

import { BLESSING_MAX, FAIL_OF, MATERIAL_KINDS, blessingCost, successRate, type Equipment, type MaterialKind } from "@/data/refineRates";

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
  kind: MaterialKind;
  /** Blacksmith Blessings spent on it. */
  blessings: number;
  success: boolean;
  /** What the Fail did; null on a Success. */
  fail: FailKind | null;
}

/** One Refine attempt from +`level`. */
export function attempt(setup: RefineSetup, level: number, random = Math.random): AttemptResult {
  const kind = kindAt(setup.plan, level);
  const blessings = blessingsAt(setup, level);
  const success = random() < successRate(setup.equipment, kind, level, setup.event);
  if (success) return { from: level, to: level + 1, kind, blessings, success, fail: null };
  const fail: FailKind = blessings > 0 ? "protected" : FAIL_OF[kind];
  return { from: level, to: fail === "downgrade" ? Math.max(0, level - 1) : level, kind, blessings, success, fail };
}

/* The refining as a chain over the levels +0 .. +target-1; reaching the target ends it. */
interface Chain {
  n: number;
  kind: MaterialKind[];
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
  breaks: number;
  downgrades: number;
  protected: number;
  /** Attempts made from each level. */
  visits: number[];
}

/** What reaching the target takes on average (expected attempts from each level of the chain). */
export function averageCost(setup: RefineSetup): AverageCost {
  const result: AverageCost = { attempts: 0, byKind: emptyTally(), blessings: 0, breaks: 0, downgrades: 0, protected: 0, visits: [] };
  if (setup.start >= setup.target) return result;
  const { n, kind, p, fail, failTo, cost } = chainOf(setup);
  // visits v solve v = e_start + v Q, i.e. (I - Q)^T v = e_start.
  const a = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r === c ? 1 : 0)));
  for (let i = 0; i < n; i++) {
    if (i + 1 < n) a[i + 1][i] -= p[i];
    a[failTo[i]][i] -= 1 - p[i];
  }
  const b = Array.from({ length: n }, (_, i) => (i === setup.start ? 1 : 0));
  const visits = solve(a, b).map((v) => Math.max(0, v));
  result.visits = visits;
  visits.forEach((v, i) => {
    result.attempts += v;
    result.byKind[kind[i]] += v;
    result.blessings += v * cost[i];
    if (fail[i] === "break") result.breaks += v * (1 - p[i]);
    else if (fail[i] === "downgrade") result.downgrades += v * (1 - p[i]);
    else result.protected += v * (1 - p[i]);
  });
  return result;
}

type Matrix = number[][];

const multiply = (x: Matrix, y: Matrix): Matrix =>
  x.map((row) => y[0].map((_, c) => row.reduce((sum, v, k) => sum + v * y[k][c], 0)));

const apply = (d: number[], m: Matrix): number[] => m[0].map((_, c) => d.reduce((sum, v, k) => sum + v * m[k][c], 0));

const sum = (d: number[]) => d.reduce((s, v) => s + v, 0);

/**
 * How many of `kind` are needed to reach the target with chance `q`: the smallest count n such that the refining is
 * over having spent at most n of that kind. Null when the plan never uses it; Infinity past 2^50.
 */
export function stockToPrepare(setup: RefineSetup, kind: MaterialKind, q: number): number | null {
  if (setup.start >= setup.target) return null;
  const chain = chainOf(setup);
  return quantile(chain, setup.start, chain.kind.map((k) => (k === kind ? 1 : 0)), q);
}

/** How many Blacksmith Blessings are needed to reach the target with chance `q`; null when none are used. */
export function blessingStock(setup: RefineSetup, q: number): number | null {
  if (setup.start >= setup.target) return null;
  const chain = chainOf(setup);
  return quantile(chain, setup.start, chain.cost, q);
}

/** The largest count the weighted search below will reach before it gives up (shown as "too many"). */
const COUNT_LIMIT = 2_000_000;

/**
 * The smallest total T such that the refining is over, having spent at most T, with chance `q`, where an attempt from
 * level i spends `weight[i]` (0 for levels that spend none). Infinity past the search's limit.
 */
function quantile(chain: Chain, start: number, weight: number[], q: number): number | null {
  const { n, p, failTo } = chain;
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
    others.forEach((s, r) => hit.set(s, K.map((_, j) => cols[j][r])));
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

/** The kinds the Material plan uses on the way to the target (a level below the start uses the first row's). */
export function kindsUsed(setup: RefineSetup): MaterialKind[] {
  const used = new Set<MaterialKind>();
  for (let i = setup.start; i < setup.target; i++) used.add(kindAt(setup.plan, i));
  return MATERIAL_KINDS.filter((k) => used.has(k));
}
