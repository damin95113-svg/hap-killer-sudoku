// Game state: pure functions over a plain JSON object (persisted as-is).
import { bit, HOUSES, CELL_HOUSES } from '../engine/core';
import { basicCandidates, type Hint } from '../engine/hint';
import type { Cage, CellDigit, Puzzle } from '../engine/types';

export interface Snapshot { values: number[]; notes: number[]; elims: string[] }

export interface Game {
  v: 1;
  pid: string;
  level: number;
  daily?: string;
  cages: Cage[];
  solution: number[];
  values: number[];
  notes: number[];
  elims: string[];
  past: Snapshot[];
  future: Snapshot[];
  mistakes: number;
  hints: number;
  elapsed: number;
  won: boolean;
  struck: Record<number, number[]>;
  started: number;
}

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  mistakeCheck: boolean;
  highlightSame: boolean;
  highlightPeers: boolean;
  autoClean: boolean;
  showTimer: boolean;
}
export const DEFAULT_SETTINGS: Settings = {
  theme: 'system', mistakeCheck: false, highlightSame: false, highlightPeers: false, autoClean: true, showTimer: true,
};

const HISTORY_CAP = 400;

export function newGame(p: Puzzle, daily?: string): Game {
  return {
    v: 1, pid: p.id, level: p.level, daily, cages: p.cages, solution: p.solution,
    values: new Array(81).fill(0), notes: new Array(81).fill(0), elims: [],
    past: [], future: [], mistakes: 0, hints: 0, elapsed: 0, won: false, struck: {}, started: Date.now(),
  };
}

const snap = (g: Game): Snapshot => ({ values: g.values, notes: g.notes, elims: g.elims });
function commit(g: Game, next: Partial<Game>): Game {
  const past = g.past.length >= HISTORY_CAP ? g.past.slice(1) : g.past.slice();
  past.push(snap(g));
  const out = { ...g, ...next, past, future: [] };
  out.won = out.values.every((v, i) => v === out.solution[i]);
  return out;
}

export function cageOf(g: Pick<Game, 'cages'>): number[] {
  const m = new Array<number>(81).fill(-1);
  g.cages.forEach((c, k) => c.cells.forEach((i) => (m[i] = k)));
  return m;
}

/** Cells that can't share a digit with `i` (row, col, box, cage). */
export function kpeers(g: Pick<Game, 'cages'>, i: number, cageMap = cageOf(g)): number[] {
  const s = new Set<number>();
  for (const h of CELL_HOUSES[i]) for (const j of HOUSES[h]) s.add(j);
  const k = cageMap[i];
  if (k >= 0) for (const j of g.cages[k].cells) s.add(j);
  s.delete(i);
  return [...s];
}

function placeInto(g: Game, values: number[], notes: number[], cell: number, d: number, autoClean: boolean) {
  values[cell] = d;
  notes[cell] = 0;
  if (autoClean) for (const p of kpeers(g, cell)) notes[p] &= ~bit(d);
}

export function input(g: Game, cells: number[], d: number, notesMode: boolean, s: Settings): Game {
  if (g.won || !cells.length) return g;
  if (notesMode || cells.length > 1) {
    const targets = cells.filter((c) => !g.values[c]);
    if (!targets.length) return g;
    const b = bit(d);
    const allHave = targets.every((c) => g.notes[c] & b);
    const notes = g.notes.slice();
    for (const c of targets) notes[c] = allHave ? notes[c] & ~b : notes[c] | b;
    return commit(g, { notes });
  }
  const c = cells[0];
  const values = g.values.slice(), notes = g.notes.slice();
  if (values[c] === d) {
    values[c] = 0;
    return commit(g, { values });
  }
  placeInto(g, values, notes, c, d, s.autoClean);
  const wrong = d !== g.solution[c];
  return commit(g, { values, notes, mistakes: g.mistakes + (wrong ? 1 : 0) });
}

export function erase(g: Game, cells: number[]): Game {
  if (g.won) return g;
  const values = g.values.slice(), notes = g.notes.slice();
  let changed = false;
  for (const c of cells) {
    if (values[c]) { values[c] = 0; changed = true; } else if (notes[c]) { notes[c] = 0; changed = true; }
  }
  return changed ? commit(g, { values, notes }) : g;
}

export function undo(g: Game): Game {
  if (!g.past.length || g.won) return g;
  const prev = g.past[g.past.length - 1];
  return { ...g, ...prev, past: g.past.slice(0, -1), future: [...g.future, snap(g)] };
}
export function redo(g: Game): Game {
  if (!g.future.length || g.won) return g;
  const next = g.future[g.future.length - 1];
  return { ...g, ...next, future: g.future.slice(0, -1), past: [...g.past, snap(g)] };
}

export function elimList(g: Game): CellDigit[] {
  return g.elims.map((k) => { const [c, d] = k.split(':').map(Number); return { cell: c, digit: d }; });
}

/** Candidates the engine considers live (placements + accepted eliminations). */
export function engineCandidates(g: Game): number[] {
  const cand = basicCandidates(g.cages, g.values);
  for (const e of elimList(g)) cand[e.cell] &= ~bit(e.digit);
  return cand;
}

export function autoNotes(g: Game): Game {
  if (g.won) return g;
  const cand = engineCandidates(g);
  const notes = g.notes.map((_, i) => (g.values[i] ? 0 : cand[i]));
  return commit(g, { notes });
}

export function applyHint(g: Game, h: Hint, s: Settings): Game {
  if (g.won) return g;
  const values = g.values.slice(), notes = g.notes.slice();
  if (h.kind === 'mistake') {
    for (const c of h.cells) values[c] = 0;
    return commit(g, { values, hints: g.hints + 1 });
  }
  if (h.kind === 'badNote') {
    for (const c of h.cells) notes[c] |= bit(g.solution[c]);
    return commit(g, { notes, hints: g.hints + 1 });
  }
  if (h.kind === 'reveal') {
    placeInto(g, values, notes, h.target.cell, h.target.digit, s.autoClean);
    return commit(g, { values, notes, hints: g.hints + 1 });
  }
  if (h.kind !== 'logic') return g;
  const elims = new Set(g.elims);
  const cand = engineCandidates(g);
  for (const st of h.chain) {
    for (const e of st.elims) {
      elims.add(`${e.cell}:${e.digit}`);
      if (values[e.cell]) continue;
      if (!notes[e.cell]) notes[e.cell] = cand[e.cell];
      notes[e.cell] &= ~bit(e.digit);
      cand[e.cell] &= ~bit(e.digit);
    }
  }
  if (h.target) placeInto(g, values, notes, h.target.cell, h.target.digit, s.autoClean);
  // drop eliminations on cells that are now solved
  const kept = [...elims].filter((k) => !values[Number(k.split(':')[0])]);
  return commit(g, { values, notes, elims: kept, hints: g.hints + 1 });
}

export function toggleStrike(g: Game, cage: number, mask: number): Game {
  const cur = g.struck[cage] ?? [];
  const next = cur.includes(mask) ? cur.filter((m) => m !== mask) : [...cur, mask];
  return { ...g, struck: { ...g.struck, [cage]: next } };
}

export function restart(g: Game): Game {
  return { ...g, values: new Array(81).fill(0), notes: new Array(81).fill(0), elims: [], past: [], future: [], mistakes: 0, hints: 0, elapsed: 0, won: false, struck: {} };
}

/** Cells whose digit clashes with another in a row/col/box/cage. */
export function conflicts(g: Game): Set<number> {
  const out = new Set<number>();
  const units = [...HOUSES, ...g.cages.map((c) => c.cells)];
  for (const u of units) {
    const seen = new Map<number, number>();
    for (const c of u) {
      const v = g.values[c];
      if (!v) continue;
      if (seen.has(v)) { out.add(c); out.add(seen.get(v)!); } else seen.set(v, c);
    }
  }
  // cage over its sum
  for (const cg of g.cages) {
    const vals = cg.cells.map((c) => g.values[c]);
    const sum = vals.reduce((a, b) => a + b, 0);
    if (sum > cg.sum || (vals.every((v) => v) && sum !== cg.sum)) cg.cells.forEach((c) => g.values[c] && out.add(c));
  }
  return out;
}
