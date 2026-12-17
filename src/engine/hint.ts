// Hint engine: mistakes first, then a logical chain ending in a placement.
import { bit } from './core';
import { logicSolve, pruneChain, LogicGrid, TECHS, type Step } from './logic';
import type { Cage, CellDigit } from './types';

export type Hint =
  | { kind: 'mistake'; cells: number[] }
  | { kind: 'badNote'; cells: number[] }
  | { kind: 'logic'; chain: Step[]; target: CellDigit | null; tier: number; cands: number[][]; more: number }
  | { kind: 'reveal'; target: CellDigit }
  | { kind: 'done' };

export function computeHint(
  cages: Cage[], solution: number[], values: number[], notes: number[], knownElims: CellDigit[],
): Hint {
  const wrong = values.map((v, i) => (v && v !== solution[i] ? i : -1)).filter((i) => i >= 0);
  if (wrong.length) return { kind: 'mistake', cells: wrong };
  const badNotes = notes.map((m, i) => (!values[i] && m && !(m & bit(solution[i])) ? i : -1)).filter((i) => i >= 0);
  if (badNotes.length) return { kind: 'badNote', cells: badNotes };
  if (values.every((v) => v)) return { kind: 'done' };

  const log = logicSolve(cages, { values, knownElims, untilPlacement: true, maxTier: 4 });
  const last = log.steps[log.steps.length - 1];
  if (last && last.place.length) {
    let chain = pruneChain(log.steps);
    // Long chains are shown in bites: the first few eliminations now, the rest on the next hint.
    const LIMIT = 5, BITE = 3;
    let more = 0;
    let target: CellDigit | null = last.place[0];
    if (chain.length > LIMIT) { more = chain.length - BITE; chain = chain.slice(0, BITE); target = null; }
    const tier = Math.max(...chain.map((s) => TECHS[s.tech].tier));
    // replay to capture the candidate grid seen before each step
    const g = new LogicGrid(cages, values, knownElims);
    const cands: number[][] = [];
    for (const s of chain) { cands.push(Array.from(g.cand)); g.apply(s); }
    return { kind: 'logic', chain, target, tier, cands, more };
  }
  // Fallback (should not happen for bank puzzles): reveal the most constrained empty cell.
  let best = -1;
  for (let i = 0; i < 81; i++) if (!values[i] && (best < 0)) best = i;
  return { kind: 'reveal', target: { cell: best, digit: solution[best] } };
}

/** Plain candidates from placed values only (row/col/box/cage). */
export function basicCandidates(cages: Cage[], values: number[]): number[] {
  const log = logicSolve(cages, { values, maxSteps: 0 });
  return Array.from(log.grid.cand);
}
