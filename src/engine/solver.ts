// Fast exact solver used for uniqueness checks and full-grid generation.
import { ALL, COMBOS, popcount, rowOf, colOf, boxOf, bit, digitsOf, shuffle, type Rng } from './core';
import type { Cage } from './types';

// cache[(remCells*46 + remSum)*512 + used] = union of digits usable by the remaining cells
const comboCache = new Int16Array(10 * 46 * 512).fill(-1);
function cageAllowed(remCells: number, remSum: number, used: number): number {
  if (remCells <= 0 || remSum <= 0 || remSum > 45) return 0;
  const key = (remCells * 46 + remSum) * 512 + used;
  let v = comboCache[key];
  if (v >= 0) return v;
  v = 0;
  for (const m of COMBOS[remCells][remSum]) if ((m & used) === 0) v |= m;
  comboCache[key] = v;
  return v;
}

export interface SolveResult {
  count: number;
  solutions: number[][];
  aborted: boolean;
}

/**
 * Count solutions of a killer puzzle (cages + optional fixed digits), up to `limit`.
 * `nodeCap` bounds the search; when hit, `aborted` is true.
 */
export function solveKiller(cages: Cage[], fixed?: ArrayLike<number>, limit = 2, nodeCap = 400000): SolveResult {
  const grid = new Int8Array(81);
  const rowU = new Int16Array(9), colU = new Int16Array(9), boxU = new Int16Array(9);
  const cellCage = new Int16Array(81).fill(-1);
  const cUsed = new Int16Array(cages.length), cSum = new Int16Array(cages.length), cCells = new Int8Array(cages.length);
  cages.forEach((cg, k) => {
    cSum[k] = cg.sum;
    cCells[k] = cg.cells.length;
    for (const c of cg.cells) cellCage[c] = k;
  });
  const res: SolveResult = { count: 0, solutions: [], aborted: false };
  const place = (i: number, d: number) => {
    const b = bit(d);
    grid[i] = d;
    rowU[rowOf(i)] |= b; colU[colOf(i)] |= b; boxU[boxOf(i)] |= b;
    const k = cellCage[i];
    if (k >= 0) { cUsed[k] |= b; cSum[k] -= d; cCells[k]--; }
  };
  const unplace = (i: number, d: number) => {
    const b = ~bit(d);
    grid[i] = 0;
    rowU[rowOf(i)] &= b; colU[colOf(i)] &= b; boxU[boxOf(i)] &= b;
    const k = cellCage[i];
    if (k >= 0) { cUsed[k] &= b; cSum[k] += d; cCells[k]++; }
  };
  if (fixed) for (let i = 0; i < 81; i++) if (fixed[i]) {
    const d = fixed[i], b = bit(d);
    if ((rowU[rowOf(i)] | colU[colOf(i)] | boxU[boxOf(i)]) & b) return res;
    place(i, d);
  }
  const allowed = (i: number) => {
    let a = ALL & ~(rowU[rowOf(i)] | colU[colOf(i)] | boxU[boxOf(i)]);
    const k = cellCage[i];
    if (k >= 0) a &= cageAllowed(cCells[k], cSum[k], cUsed[k]);
    return a;
  };
  let nodes = 0;
  const rec = (): boolean => {
    if (++nodes > nodeCap) { res.aborted = true; return true; }
    let best = -1, bestMask = 0, bestCount = 10;
    for (let i = 0; i < 81; i++) {
      if (grid[i]) continue;
      const a = allowed(i);
      const n = popcount(a);
      if (n < bestCount) {
        best = i; bestMask = a; bestCount = n;
        if (n <= 1) break;
      }
    }
    if (best < 0) {
      res.count++;
      res.solutions.push(Array.from(grid));
      return res.count >= limit;
    }
    if (bestCount === 0) return false;
    for (const d of digitsOf(bestMask)) {
      place(best, d);
      const stop = rec();
      unplace(best, d);
      if (stop) return true;
    }
    return false;
  };
  rec();
  return res;
}

/** Random complete sudoku grid. */
export function randomFullGrid(rng: Rng): number[] {
  const grid = new Array<number>(81).fill(0);
  const rowU = new Int16Array(9), colU = new Int16Array(9), boxU = new Int16Array(9);
  const rec = (i: number): boolean => {
    if (i === 81) return true;
    const r = rowOf(i), c = colOf(i), b = boxOf(i);
    const ds = shuffle(rng, digitsOf(ALL & ~(rowU[r] | colU[c] | boxU[b])).slice());
    for (const d of ds) {
      const m = bit(d);
      grid[i] = d; rowU[r] |= m; colU[c] |= m; boxU[b] |= m;
      if (rec(i + 1)) return true;
      rowU[r] &= ~m; colU[c] &= ~m; boxU[b] &= ~m;
    }
    grid[i] = 0;
    return false;
  };
  rec(0);
  return grid;
}
