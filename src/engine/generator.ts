// Puzzle generator: fine unique partition -> greedy merges while unique and logically solvable.
import { NEIGHBORS, rowOf, colOf, bit, shuffle, randInt, type Rng } from './core';
import { solveKiller, randomFullGrid } from './solver';
import { logicSolve, pruneChain, TECHS, type TechId, type Step } from './logic';
import type { Cage, Puzzle } from './types';

export interface Grade {
  solved: boolean;
  maxTier: number;
  score: number;
  tierCounts: number[];
  techniques: TechId[];
  firstPlacementAt: number;
  /** longest dependent elimination chain before a placement */
  maxChain: number;
  cages: number;
  singles: number;
}

export function grade(cages: Cage[]): Grade {
  const log = logicSolve(cages, { maxTier: 4 });
  const tierCounts = [0, 0, 0, 0, 0];
  let score = 0, maxTier = 0;
  const techs = new Set<TechId>();
  let first = -1;
  log.steps.forEach((s, k) => {
    const t = TECHS[s.tech];
    tierCounts[t.tier]++;
    score += t.cost;
    maxTier = Math.max(maxTier, t.tier);
    techs.add(s.tech);
    if (first < 0 && s.place.length) first = k;
  });
  let maxChain = 0;
  let seg: Step[] = [];
  for (const s of log.steps) {
    seg.push(s);
    if (s.place.length) { maxChain = Math.max(maxChain, pruneChain(seg).length - 1); seg = []; }
  }
  const techniques = [...techs].sort((a, b) => TECHS[b].tier - TECHS[a].tier || TECHS[b].cost - TECHS[a].cost);
  return { solved: log.solved, maxTier, score, tierCounts, techniques, firstPlacementAt: first, maxChain, cages: cages.length, singles: cages.filter((c) => c.cells.length === 1).length };
}

type Shape = { minR: number; maxR: number; minC: number; maxC: number };
const shapeOf = (cells: number[]): Shape => {
  let minR = 9, maxR = -1, minC = 9, maxC = -1;
  for (const c of cells) {
    const r = rowOf(c), k = colOf(c);
    minR = Math.min(minR, r); maxR = Math.max(maxR, r); minC = Math.min(minC, k); maxC = Math.max(maxC, k);
  }
  return { minR, maxR, minC, maxC };
};
function shapeOk(cells: number[], maxSize: number) {
  if (cells.length > maxSize) return false;
  const s = shapeOf(cells);
  const h = s.maxR - s.minR + 1, w = s.maxC - s.minC + 1;
  if (h > 3 || w > 3) return cells.length >= 4 && (h === 1 || w === 1) && cells.length === Math.max(h, w) && cells.length <= 4;
  return cells.length / (h * w) >= 0.5;
}

/** Partition into small cages (mostly dominoes and triominoes). */
function finePartition(rng: Rng, sol: number[]): number[][] {
  const owner = new Array<number>(81).fill(-1);
  const cages: number[][] = [];
  const order = shuffle(rng, [...Array(81).keys()]);
  // start from cells with fewest free neighbours to avoid stranded singletons
  const free = (c: number) => NEIGHBORS[c].filter((n) => owner[n] < 0).length;
  for (;;) {
    const open = order.filter((c) => owner[c] < 0);
    if (!open.length) break;
    open.sort((a, b) => free(a) - free(b));
    const seed = open[0];
    const target = rng() < 0.65 ? 2 : 3;
    const cells = [seed];
    owner[seed] = cages.length;
    while (cells.length < target) {
      const used = cells.reduce((m, c) => m | bit(sol[c]), 0);
      const cand = shuffle(rng, cells.flatMap((c) => NEIGHBORS[c]).filter((n) => owner[n] < 0 && !(used & bit(sol[n]))));
      if (!cand.length) break;
      const n = cand[0];
      owner[n] = cages.length;
      cells.push(n);
    }
    cages.push(cells);
  }
  // absorb singletons into a neighbouring small cage
  for (let k = 0; k < cages.length; k++) {
    if (cages[k].length !== 1) continue;
    const c = cages[k][0];
    const opts = shuffle(rng, NEIGHBORS[c].map((n) => owner[n]).filter((o) => o !== k && cages[o].length > 0 && cages[o].length < 4
      && !cages[o].some((x) => sol[x] === sol[c])));
    if (!opts.length) continue;
    const o = opts[0];
    cages[o].push(c);
    owner[c] = o;
    cages[k] = [];
  }
  return cages.filter((c) => c.length);
}

function connected(cells: number[]): boolean {
  if (cells.length <= 1) return true;
  const set = new Set(cells), seen = new Set([cells[0]]), st = [cells[0]];
  while (st.length) {
    const c = st.pop()!;
    for (const n of NEIGHBORS[c]) if (set.has(n) && !seen.has(n)) { seen.add(n); st.push(n); }
  }
  return seen.size === cells.length;
}

/** Make the partition uniquely solvable by moving differing cells between neighbouring cages. Mutates parts. */
function repairUnique(rng: Rng, parts: number[][], sol: number[], nodeCap: number): boolean {
  for (let attempt = 0; attempt < 60; attempt++) {
    const r = solveKiller(toCages(parts, sol), undefined, 2, nodeCap);
    if (r.aborted) return false;
    if (r.count === 1) return true;
    const other = r.solutions.find((x) => x.some((v, i) => v !== sol[i]))!;
    const diffs = shuffle(rng, [...Array(81).keys()].filter((i) => other[i] !== sol[i]));
    const owner = new Array<number>(81);
    parts.forEach((p, k) => p.forEach((c) => (owner[c] = k)));
    let moved = false;
    for (const c of diffs) {
      const a = owner[c];
      const rest = parts[a].filter((x) => x !== c);
      if (!connected(rest)) continue;
      const bs = shuffle(rng, [...new Set(NEIGHBORS[c].map((n) => owner[n]))].filter((b) => b !== a && parts[b].length < 4
        && !parts[b].some((x) => sol[x] === sol[c])));
      if (!bs.length) continue;
      parts[bs[0]].push(c);
      parts[a] = rest;
      moved = true;
      break;
    }
    if (!moved) {
      const c = diffs[0];
      const a = owner[c];
      parts[a] = parts[a].filter((x) => x !== c);
      parts.push([c]);
      // split may disconnect the rest
      if (!connected(parts[a])) return false;
    }
    for (let k = parts.length - 1; k >= 0; k--) if (!parts[k].length) parts.splice(k, 1);
  }
  return false;
}

const toCages = (parts: number[][], sol: number[]): Cage[] =>
  parts.map((cells, id) => ({ id, cells: [...cells].sort((a, b) => a - b), sum: cells.reduce((s, c) => s + sol[c], 0) }));

export interface GenOptions {
  /** stop merging when cage count reaches this */
  targetCages: number;
  maxTier: number;
  maxSize: number;
  maxSingles: number;
  nodeCap?: number;
}

export interface GenResult { cages: Cage[]; solution: number[]; grade: Grade; }

export function generate(rng: Rng, opt: GenOptions): GenResult | null {
  const sol = randomFullGrid(rng);
  let parts = finePartition(rng, sol);
  if (!repairUnique(rng, parts, sol, opt.nodeCap ?? 60000)) return null;
  let cages = toCages(parts, sol);
  let g = grade(cages);
  if (!g.solved || g.maxTier > opt.maxTier) return null;

  let progress = true;
  while (progress && parts.length > opt.targetCages) {
    progress = false;
    const owner = new Array<number>(81);
    parts.forEach((p, k) => p.forEach((c) => (owner[c] = k)));
    const pairs = new Set<string>();
    for (let c = 0; c < 81; c++) for (const n of NEIGHBORS[c]) {
      const a = owner[c], b = owner[n];
      if (a < b) pairs.add(`${a},${b}`);
    }
    const list = shuffle(rng, [...pairs].map((s) => s.split(',').map(Number)));
    // prefer merging small cages
    list.sort((x, y) => (parts[x[0]].length + parts[x[1]].length) - (parts[y[0]].length + parts[y[1]].length) + (rng() - 0.5) * 3);
    for (const [a, b] of list) {
      const merged = [...parts[a], ...parts[b]];
      if (!shapeOk(merged, opt.maxSize)) continue;
      const ds = new Set(merged.map((c) => sol[c]));
      if (ds.size !== merged.length) continue;
      const nextParts = parts.filter((_, k) => k !== a && k !== b).concat([merged]);
      const nextCages = toCages(nextParts, sol);
      const r = solveKiller(nextCages, undefined, 2, opt.nodeCap ?? 60000);
      if (r.count !== 1 || r.aborted) continue;
      const ng = grade(nextCages);
      if (!ng.solved || ng.maxTier > opt.maxTier) continue;
      parts = nextParts; cages = nextCages; g = ng;
      progress = true;
      break;
    }
  }
  const singles = parts.filter((p) => p.length === 1).length;
  if (singles > opt.maxSingles) return null;
  // stable reading order for ids
  cages = toCages(parts.sort((x, y) => Math.min(...x) - Math.min(...y)), sol);
  return { cages, solution: sol, grade: g };
}

export function randomTarget(rng: Rng, lo: number, hi: number) {
  return lo + randInt(rng, hi - lo + 1);
}

export function toPuzzle(id: string, level: number, r: GenResult): Puzzle {
  return { id, level, score: r.grade.score, cages: r.cages, solution: r.solution, techniques: r.grade.techniques };
}
