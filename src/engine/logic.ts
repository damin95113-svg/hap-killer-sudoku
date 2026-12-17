// Human-style logical solver. Every technique returns a Step that can be shown as a hint.
import {
  ALL, bit, popcount, digitsOf, firstDigit, combos, HOUSES, CELL_HOUSES, sees, rowOf, colOf, boxOf, houseName,
} from './core';
import type { Cage, CellDigit } from './types';
import { josa, cellKo, cellsKo, digitsKo, comboKo } from './text';

export type TechId =
  | 'nakedSingle' | 'hiddenSingle' | 'cageLastCell' | 'rule45' | 'cageCombo' | 'cageInHouse'
  | 'rule45multi' | 'cageComboFull' | 'lockedCandidates' | 'cagePointing' | 'nakedPair' | 'hiddenPair'
  | 'nakedTriple' | 'hiddenTriple' | 'rule45sum' | 'cageConflict'
  | 'xWing' | 'swordfish' | 'xyWing';

export interface TechInfo { id: TechId; name: string; tier: number; cost: number; }

export const TECHS: Record<TechId, TechInfo> = {
  nakedSingle: { id: 'nakedSingle', name: '유일 후보', tier: 1, cost: 1 },
  hiddenSingle: { id: 'hiddenSingle', name: '유일 자리', tier: 1, cost: 1 },
  cageLastCell: { id: 'cageLastCell', name: '케이지 마지막 칸', tier: 1, cost: 1 },
  rule45: { id: 'rule45', name: '45의 법칙', tier: 1, cost: 2 },
  cageCombo: { id: 'cageCombo', name: '케이지 조합', tier: 1, cost: 2 },
  cageInHouse: { id: 'cageInHouse', name: '케이지 독점', tier: 1, cost: 3 },
  rule45multi: { id: 'rule45multi', name: '45의 법칙 (여러 영역)', tier: 2, cost: 5 },
  cageComboFull: { id: 'cageComboFull', name: '조합 배치 검사', tier: 2, cost: 5 },
  lockedCandidates: { id: 'lockedCandidates', name: '줄·박스 교차', tier: 2, cost: 5 },
  cagePointing: { id: 'cagePointing', name: '케이지 필수 숫자', tier: 2, cost: 6 },
  nakedPair: { id: 'nakedPair', name: '네이키드 페어', tier: 2, cost: 6 },
  hiddenPair: { id: 'hiddenPair', name: '히든 페어', tier: 2, cost: 8 },
  nakedTriple: { id: 'nakedTriple', name: '네이키드 트리플', tier: 3, cost: 12 },
  hiddenTriple: { id: 'hiddenTriple', name: '히든 트리플', tier: 3, cost: 14 },
  rule45sum: { id: 'rule45sum', name: '45의 법칙 · 합/차 제약', tier: 3, cost: 14 },
  cageConflict: { id: 'cageConflict', name: '케이지 조합 충돌', tier: 3, cost: 16 },
  xWing: { id: 'xWing', name: 'X-윙', tier: 4, cost: 25 },
  swordfish: { id: 'swordfish', name: '소드피시', tier: 4, cost: 35 },
  xyWing: { id: 'xyWing', name: 'XY-윙', tier: 4, cost: 30 },
};

export interface Step {
  tech: TechId;
  place: CellDigit[];
  elims: CellDigit[];
  /** Cells the reasoning is about (strong highlight). */
  cells: number[];
  /** Cages involved (outlined). */
  cages: number[];
  /** Region shaded softly (house, band of rows, etc). */
  region: number[];
  /** Cells whose candidates this step relied on (for dependency pruning). */
  deps: number[];
  title: string;
  nudge: string;
  detail: string;
}

// ------------------------------------------------------------------ state

export class LogicGrid {
  readonly cages: Cage[];
  readonly cellCage: Int16Array;
  readonly val = new Int8Array(81);
  readonly cand = new Int16Array(81);
  /** peers incl. cage-mates */
  readonly kpeers: number[][];

  constructor(cages: Cage[], values?: ArrayLike<number>, knownElims?: Iterable<CellDigit>) {
    this.cages = cages;
    this.cellCage = new Int16Array(81).fill(-1);
    cages.forEach((c, k) => c.cells.forEach((i) => (this.cellCage[i] = k)));
    this.kpeers = Array.from({ length: 81 }, (_, i) => {
      const s = new Set<number>();
      for (const h of CELL_HOUSES[i]) for (const j of HOUSES[h]) if (j !== i) s.add(j);
      const k = this.cellCage[i];
      if (k >= 0) for (const j of cages[k].cells) if (j !== i) s.add(j);
      return [...s];
    });
    this.cand.fill(ALL);
    if (values) for (let i = 0; i < 81; i++) if (values[i]) this.place(i, values[i]);
    if (knownElims) for (const e of knownElims) if (!this.val[e.cell]) this.cand[e.cell] &= ~bit(e.digit);
  }

  place(i: number, d: number) {
    this.val[i] = d;
    this.cand[i] = 0;
    const b = ~bit(d);
    for (const p of this.kpeers[i]) this.cand[p] &= b;
  }

  apply(step: Step) {
    for (const e of step.elims) this.cand[e.cell] &= ~bit(e.digit);
    for (const p of step.place) if (!this.val[p.cell]) this.place(p.cell, p.digit);
  }

  sameCage(a: number, b: number) {
    return this.cellCage[a] >= 0 && this.cellCage[a] === this.cellCage[b];
  }
  /** Two cells can never hold the same digit. */
  distinct(a: number, b: number) {
    return sees(a, b) || this.sameCage(a, b);
  }
  solved() {
    for (let i = 0; i < 81; i++) if (!this.val[i]) return false;
    return true;
  }
  broken() {
    for (let i = 0; i < 81; i++) if (!this.val[i] && !this.cand[i]) return true;
    return false;
  }
}

const mk = (tech: TechId, p: Partial<Step>): Step => ({
  tech, place: [], elims: [], cells: [], cages: [], region: [], deps: [], title: TECHS[tech].name, nudge: '', detail: '', ...p,
});

function elimList(g: LogicGrid, cells: number[], mask: number): CellDigit[] {
  const out: CellDigit[] = [];
  for (const c of cells) {
    if (g.val[c]) continue;
    for (const d of digitsOf(g.cand[c] & mask)) out.push({ cell: c, digit: d });
  }
  return out;
}

function describeElims(elims: CellDigit[]): string {
  const byCell = new Map<number, number[]>();
  for (const e of elims) {
    if (!byCell.has(e.cell)) byCell.set(e.cell, []);
    byCell.get(e.cell)!.push(e.digit);
  }
  const parts = [...byCell].map(([c, ds]) => `${cellKo(c)}(${digitsKo(ds.sort((a, b) => a - b))})`);
  if (parts.length > 5) return `지울 후보: ${parts.slice(0, 5).join(', ')} 외 ${parts.length - 5}칸.`;
  return `지울 후보: ${parts.join(', ')}.`;
}


// ------------------------------------------------------------------ T1

function nakedSingle(g: LogicGrid): Step | null {
  for (let i = 0; i < 81; i++) {
    if (g.val[i] || popcount(g.cand[i]) !== 1) continue;
    const d = firstDigit(g.cand[i]);
    return mk('nakedSingle', {
      place: [{ cell: i, digit: d }], cells: [i], deps: [i], region: [],
      nudge: `후보가 하나만 남은 칸이 있어요.`,
      detail: `${cellKo(i)}에는 ${d}만 들어갈 수 있어요. 같은 행·열·박스·케이지에 놓인 숫자와 이미 지운 후보를 빼면 ${josa(d, '이/가')} 유일하게 남아요.`,
    });
  }
  return null;
}

function hiddenSingle(g: LogicGrid): Step | null {
  // boxes first (easiest to spot), then rows, cols
  const order = [...HOUSES.keys()].sort((a, b) => (b >= 18 ? 1 : 0) - (a >= 18 ? 1 : 0));
  for (const h of order) {
    const cells = HOUSES[h];
    let placed = 0;
    for (const c of cells) if (g.val[c]) placed |= bit(g.val[c]);
    for (let d = 1; d <= 9; d++) {
      if (placed & bit(d)) continue;
      let pos = -1, n = 0;
      for (const c of cells) if (g.cand[c] & bit(d)) { pos = c; n++; }
      if (n === 1) {
        return mk('hiddenSingle', {
          place: [{ cell: pos, digit: d }], cells: [pos], region: cells, deps: cells,
          nudge: `${houseName(h)}에서 숫자 ${josa(d, '이/가')} 갈 수 있는 곳을 찾아보세요.`,
          detail: `${houseName(h)}에는 1부터 9까지 한 번씩 들어가야 해요. 숫자 ${josa(d, '이/가')} 들어갈 수 있는 칸은 ${josa(cellKo(pos), '뿐이에요/뿐이에요')}. 따라서 ${cellKo(pos)} = ${d}.`,
        });
      }
    }
  }
  return null;
}

function cageLastCell(g: LogicGrid): Step | null {
  for (const cg of g.cages) {
    const empty = cg.cells.filter((c) => !g.val[c]);
    if (empty.length !== 1) continue;
    const placedSum = cg.cells.reduce((s, c) => s + g.val[c], 0);
    const d = cg.sum - placedSum;
    if (d < 1 || d > 9) continue;
    const c = empty[0];
    const others = cg.cells.filter((x) => x !== c).map((x) => g.val[x]);
    return mk('cageLastCell', {
      place: [{ cell: c, digit: d }], cells: [c], cages: [cg.id], deps: [],
      nudge: `빈칸이 하나만 남은 케이지가 있어요.`,
      detail: cg.cells.length === 1
        ? `한 칸짜리 케이지의 합이 ${josa(cg.sum, '이에요/예요')}. 그러니 ${cellKo(c)} = ${d}.`
        : `합 ${cg.sum} 케이지에 이미 ${others.join(', ')}${josa(others[others.length - 1], '이/가').slice(-1)} 놓여 있어요. 남은 칸은 ${cg.sum} − ${others.join(' − ')} = ${d}.`,
    });
  }
  return null;
}

interface CageInfo { empty: number[]; placedMask: number; rem: number; }
function cageInfo(g: LogicGrid, cg: Cage): CageInfo {
  const empty: number[] = [];
  let placedMask = 0, rem = cg.sum;
  for (const c of cg.cells) {
    if (g.val[c]) { placedMask |= bit(g.val[c]); rem -= g.val[c]; } else empty.push(c);
  }
  return { empty, placedMask, rem };
}

/** Combos for the empty part of a cage that only use digits available somewhere in it. */
function basicCombos(g: LogicGrid, _cg: Cage, info: CageInfo): number[] {
  let union = 0;
  for (const c of info.empty) union |= g.cand[c];
  return combos(info.empty.length, info.rem).filter((m) => (m & info.placedMask) === 0 && (m & ~union) === 0);
}

function comboListKo(ms: number[], max = 6) {
  const s = ms.slice(0, max).map((m) => comboKo(digitsOf(m))).join(', ');
  return ms.length > max ? `${s} 외 ${ms.length - max}가지` : s;
}

function cageCombo(g: LogicGrid): Step | null {
  for (const cg of g.cages) {
    const info = cageInfo(g, cg);
    if (info.empty.length < 2) continue;
    const cs = basicCombos(g, cg, info);
    if (!cs.length) continue;
    const union = cs.reduce((a, b) => a | b, 0);
    const elims = elimList(g, info.empty, ALL & ~union);
    if (!elims.length) continue;
    const unique = cs.length === 1;
    const k = info.empty.length;
    const head = info.placedMask
      ? `합 ${cg.sum} 케이지의 남은 ${k}칸은 합이 ${josa(info.rem, '이에요/예요')}.`
      : `${k}칸의 합이 ${josa(cg.sum, '인/인')} 케이지예요.`;
    return mk('cageCombo', {
      title: unique ? '유일 조합' : '케이지 조합',
      elims, cells: info.empty, cages: [cg.id], deps: info.empty,
      nudge: unique ? `숫자 조합이 하나뿐인 케이지가 있어요.` : `가능한 숫자 조합을 따져볼 케이지가 있어요.`,
      detail: `${head} 서로 다른 숫자로 만들 수 있는 조합은 ${josa(comboListKo(cs), '뿐이에요/뿐이에요')}. 그러니 이 칸들에는 ${digitsKo(digitsOf(union))} 외의 숫자가 들어갈 수 없어요. ${describeElims(elims)}`,
    });
  }
  return null;
}

function commonHouses(cells: number[]): number[] {
  if (!cells.length) return [];
  return CELL_HOUSES[cells[0]].filter((h) => cells.every((c) => CELL_HOUSES[c].includes(h)));
}

function cageInHouse(g: LogicGrid): Step | null {
  for (const cg of g.cages) {
    const info = cageInfo(g, cg);
    if (info.empty.length < 2) continue;
    const hs = commonHouses(info.empty);
    if (!hs.length) continue;
    const cs = basicCombos(g, cg, info);
    if (!cs.length) continue;
    const req = cs.reduce((a, b) => a & b, ALL);
    if (!req) continue;
    for (const h of hs) {
      const outside = HOUSES[h].filter((c) => !cg.cells.includes(c));
      const elims = elimList(g, outside, req);
      if (!elims.length) continue;
      const rd = digitsOf(req);
      return mk('cageInHouse', {
        elims, cells: info.empty, cages: [cg.id], region: HOUSES[h], deps: info.empty,
        nudge: `${houseName(h)} 안에 들어 있는 케이지가 어떤 숫자를 꼭 써야 하는지 보세요.`,
        detail: `이 케이지(합 ${cg.sum})의 가능한 조합 ${comboListKo(cs)}에는 ${josa(digitsKo(rd), '이/가')} 항상 들어 있어요. 케이지의 빈칸이 모두 ${houseName(h)} 안에 있으니, ${houseName(h)}의 다른 칸에는 ${josa(digitsKo(rd), '이/가')} 올 수 없어요. ${describeElims(elims)}`,
      });
    }
  }
  return null;
}

// ------------------------------------------------------------------ 45 rule

interface Region { cells: number[]; inR: boolean[]; houses: number; name: string; single: boolean; }
const REGIONS: Region[] = (() => {
  const out: Region[] = [];
  const add = (cells: number[], houses: number, name: string, single: boolean) => {
    const inR = new Array<boolean>(81).fill(false);
    cells.forEach((c) => (inR[c] = true));
    out.push({ cells, inR, houses, name, single });
  };
  for (let b = 0; b < 9; b++) add(HOUSES[18 + b], 1, houseName(18 + b), true);
  for (let len = 1; len <= 4; len++) {
    for (let s = 0; s + len <= 9; s++) {
      const rows: number[] = [], cols: number[] = [];
      for (let k = s; k < s + len; k++) { rows.push(...HOUSES[k]); cols.push(...HOUSES[9 + k]); }
      const rn = len === 1 ? `${s + 1}행` : `${s + 1}~${s + len}행`;
      const cn = len === 1 ? `${s + 1}열` : `${s + 1}~${s + len}열`;
      add(rows, len, rn, len === 1);
      add(cols, len, cn, len === 1);
    }
  }
  const boxes = (bs: number[]) => bs.flatMap((b) => HOUSES[18 + b]);
  const bn = (bs: number[]) => bs.map((b) => b + 1).join('·') + '번 박스';
  for (let br = 0; br < 3; br++) for (let bc = 0; bc < 3; bc++) {
    const b = br * 3 + bc;
    if (bc < 2) add(boxes([b, b + 1]), 2, bn([b, b + 1]), false);
    if (br < 2) add(boxes([b, b + 3]), 2, bn([b, b + 3]), false);
    if (bc < 2 && br < 2) add(boxes([b, b + 1, b + 3, b + 4]), 4, bn([b, b + 1, b + 3, b + 4]), false);
  }
  return out;
})();

interface Term { cell: number; coef: 1 | -1; }
interface Equation {
  region: Region; terms: Term[]; constant: number; pure: boolean;
  insideCages: number[]; partialCages: number[]; insideSum: number; text: string;
  total: number; outSums: number[]; placedIn: number[]; placedOut: number[];
}

/** Arithmetic for a single unknown, e.g. "45 − 38 = 7". */
function calcSingle(eq: Equation, d: number): string {
  const xs: string[] = [];
  const push = (sign: '+' | '−', v: number) => xs.push(xs.length ? `${sign} ${v}` : sign === '−' ? `−${v}` : `${v}`);
  if (eq.terms[0].coef === 1) {
    push('+', eq.total);
    if (eq.insideSum) push('−', eq.insideSum);
    eq.outSums.forEach((v) => push('−', v));
    eq.placedIn.forEach((v) => push('−', v));
    eq.placedOut.forEach((v) => push('+', v));
  } else {
    if (eq.insideSum) push('+', eq.insideSum);
    eq.outSums.forEach((v) => push('+', v));
    push('−', eq.total);
    eq.placedIn.forEach((v) => push('+', v));
    eq.placedOut.forEach((v) => push('−', v));
  }
  return `${cellKo(eq.terms[0].cell)} = ${xs.join(' ')} = ${d}`;
}

/** Equation text with positive terms first, e.g. "3행 4열 + 3행 5열 − 4행 1열 = 9". */
function eqString(eq: Equation): string {
  let terms = [...eq.terms].sort((a, b) => b.coef - a.coef);
  let c = eq.constant;
  if (terms[0].coef === -1) { terms = terms.map((t) => ({ ...t, coef: -t.coef as 1 | -1 })); c = -c; }
  const lhs = terms.map((t, k) => `${k === 0 ? '' : t.coef === 1 ? ' + ' : ' − '}${cellKo(t.cell)}`).join('');
  return `${lhs} = ${c}`;
}

/** Build innie/outie equations for a region (unknown terms only; placed values folded into constant). */
function equations(g: LogicGrid, R: Region): Equation[] {
  const inside: Cage[] = [], partial: { cg: Cage; ins: number[]; outs: number[] }[] = [];
  for (const cg of g.cages) {
    let n = 0;
    for (const c of cg.cells) if (R.inR[c]) n++;
    if (n === cg.cells.length) inside.push(cg);
    else if (n > 0) partial.push({ cg, ins: cg.cells.filter((c) => R.inR[c]), outs: cg.cells.filter((c) => !R.inR[c]) });
  }
  if (!partial.length) return [];
  const total = 45 * R.houses;
  const insideSum = inside.reduce((s, c) => s + c.sum, 0);
  const unknown = (cs: number[]) => cs.filter((c) => !g.val[c]).length;
  const out: Equation[] = [];
  const seen = new Set<string>();
  for (const rep of ['in', 'out', 'mix'] as const) {
    const terms: Term[] = [];
    let constant = total - insideSum;
    let pure = true;
    const usedOut: Cage[] = [];
    for (const p of partial) {
      const useIn = rep === 'in' || (rep === 'mix' && unknown(p.ins) <= unknown(p.outs));
      if (useIn) for (const c of p.ins) terms.push({ cell: c, coef: 1 });
      else {
        constant -= p.cg.sum;
        usedOut.push(p.cg);
        for (const c of p.outs) terms.push({ cell: c, coef: -1 });
      }
    }
    if (rep === 'mix') pure = terms.every((t) => t.coef === terms[0].coef);
    // fold placed
    const unk: Term[] = [];
    const placedIn: number[] = [], placedOut: number[] = [];
    for (const t of terms) {
      if (g.val[t.cell]) {
        constant -= t.coef * g.val[t.cell];
        (t.coef === 1 ? placedIn : placedOut).push(g.val[t.cell]);
      } else unk.push(t);
    }
    if (!unk.length) continue;
    const key = unk.map((t) => t.cell * t.coef).sort().join(',') + '=' + constant;
    if (seen.has(key)) continue;
    seen.add(key);
    // explanation
    const parts: string[] = [];
    const suffix = R.houses > 1 ? `(45×${R.houses})` : '';
    parts.push(`${josa(R.name, '은/는')} 합이 ${josa(total, '이에요/예요').replace(String(total), String(total) + suffix)}.`);
    parts.push(inside.length ? `이 안에 완전히 들어간 케이지들의 합은 ${josa(insideSum, '이에요/예요')}.` : `이 안에 완전히 들어간 케이지는 없어요.`);
    if (usedOut.length) {
      const os = usedOut.reduce((s, c) => s + c.sum, 0);
      parts.push(`걸쳐 있는 케이지${usedOut.length > 1 ? '들' : ''}(합 ${os})까지 통째로 더하면, 영역 밖으로 삐져나온 칸(아웃니)만큼 넘쳐요.`);
    }
    if (terms.some((t) => t.coef === 1)) parts.push(`안쪽으로 걸친 칸(이니)이 나머지를 채워요.`);
    if (placedIn.length || placedOut.length) parts.push(`이미 놓인 숫자 ${[...placedIn, ...placedOut].join(', ')}도 반영해요.`);
    out.push({
      region: R, terms: unk, constant, pure: rep !== 'mix' || pure,
      insideCages: inside.map((c) => c.id), partialCages: partial.map((p) => p.cg.id), insideSum, text: parts.join(' '),
      total, outSums: usedOut.map((c) => c.sum), placedIn, placedOut,
    });
  }
  return out;
}

function rule45Single(g: LogicGrid, singleOnly: boolean): Step | null {
  for (const R of REGIONS) {
    if (singleOnly !== R.single) continue;
    for (const eq of equations(g, R)) {
      if (eq.terms.length !== 1) continue;
      if (singleOnly && !eq.pure) continue;
      const t = eq.terms[0];
      const d = t.coef * eq.constant;
      if (d < 1 || d > 9 || !(g.cand[t.cell] & bit(d))) continue;
      const kind = t.coef === 1 ? '이니(안쪽에 걸친 칸)' : '아웃니(밖으로 삐져나온 칸)';
      return mk(singleOnly ? 'rule45' : 'rule45multi', {
        place: [{ cell: t.cell, digit: d }], cells: [t.cell], region: R.cells,
        cages: [...eq.insideCages, ...eq.partialCages], deps: [],
        nudge: `${josa(R.name, '을/를')} 45의 법칙으로 계산해 보세요. ${kind} 하나가 정해져요.`,
        detail: `${eq.text} 계산: ${calcSingle(eq, d)}.`,
      });
    }
  }
  return null;
}

// ------------------------------------------------------------------ T2

interface Assign { combos: number[]; cellMask: Map<number, number>; }
function cageAssign(g: LogicGrid, cg: Cage, filter?: (full: number) => boolean): Assign {
  const info = cageInfo(g, cg);
  const cells = [...info.empty].sort((a, b) => popcount(g.cand[a]) - popcount(g.cand[b]));
  const cellMask = new Map<number, number>(cells.map((c) => [c, 0]));
  const combosSet = new Set<number>();
  const path = new Array<number>(cells.length);
  const rec = (k: number, used: number, rem: number) => {
    if (k === cells.length) {
      if (rem !== 0) return;
      const full = used | info.placedMask;
      if (filter && !filter(full)) return;
      combosSet.add(used);
      for (let j = 0; j < cells.length; j++) cellMask.set(cells[j], cellMask.get(cells[j])! | bit(path[j]));
      return;
    }
    const left = cells.length - k;
    if (rem <= 0) return;
    // quick bound: some combo must exist
    let ok = false;
    for (const m of combos(left, rem)) if ((m & (used | info.placedMask)) === 0) { ok = true; break; }
    if (!ok) return;
    for (const d of digitsOf(g.cand[cells[k]] & ~used & ~info.placedMask)) {
      if (d > rem) break;
      path[k] = d;
      rec(k + 1, used | bit(d), rem - d);
    }
  };
  rec(0, 0, info.rem);
  return { combos: [...combosSet].sort((a, b) => a - b), cellMask };
}

function cageComboFull(g: LogicGrid): Step | null {
  for (const cg of g.cages) {
    const info = cageInfo(g, cg);
    if (info.empty.length < 2) continue;
    const a = cageAssign(g, cg);
    if (!a.combos.length) continue;
    const elims: CellDigit[] = [];
    for (const c of info.empty) for (const d of digitsOf(g.cand[c] & ~a.cellMask.get(c)!)) elims.push({ cell: c, digit: d });
    if (!elims.length) continue;
    return mk('cageComboFull', {
      elims, cells: info.empty, cages: [cg.id], deps: info.empty,
      nudge: `케이지 하나의 조합을 각 칸의 후보와 맞춰 보세요.`,
      detail: `합 ${cg.sum} 케이지의 빈칸 ${info.empty.length}개에 현재 후보로 실제 채울 수 있는 조합은 ${josa(comboListKo(a.combos), '이에요/예요')}. 각 칸에 숫자를 하나씩 배치해 보면, 어떤 배치에도 쓰이지 않는 후보가 있어요. ${describeElims(elims)}`,
    });
  }
  return null;
}

function lockedCandidates(g: LogicGrid): Step | null {
  for (let h = 0; h < 27; h++) {
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      const pos = HOUSES[h].filter((c) => g.cand[c] & b);
      if (pos.length < 2 || pos.length > 3) continue;
      for (const h2 of commonHouses(pos)) {
        if (h2 === h) continue;
        const elims = elimList(g, HOUSES[h2].filter((c) => !HOUSES[h].includes(c)), b);
        if (!elims.length) continue;
        return mk('lockedCandidates', {
          elims, cells: pos, region: HOUSES[h], deps: HOUSES[h],
          nudge: `${houseName(h)}에서 숫자 ${josa(d, '이/가')} 갈 수 있는 자리를 보세요.`,
          detail: `${houseName(h)}에서 숫자 ${josa(d, '은/는')} ${cellsKo(pos)} 중 한 곳에 들어가야 해요. 이 칸들은 모두 ${houseName(h2)}에도 속하니, ${houseName(h2)}의 나머지 칸에는 ${josa(d, '이/가')} 올 수 없어요. ${describeElims(elims)}`,
        });
      }
    }
  }
  return null;
}

function cagePointing(g: LogicGrid): Step | null {
  for (const cg of g.cages) {
    const info = cageInfo(g, cg);
    if (info.empty.length < 2) continue;
    const a = cageAssign(g, cg);
    if (!a.combos.length) continue;
    const req = a.combos.reduce((x, y) => x & y, ALL);
    for (const d of digitsOf(req)) {
      const pos = info.empty.filter((c) => a.cellMask.get(c)! & bit(d));
      for (const h of commonHouses(pos)) {
        const elims = elimList(g, HOUSES[h].filter((c) => !cg.cells.includes(c)), bit(d));
        if (!elims.length) continue;
        return mk('cagePointing', {
          elims, cells: pos, cages: [cg.id], region: HOUSES[h], deps: info.empty,
          nudge: `합 ${cg.sum} 케이지가 반드시 써야 하는 숫자가 있어요.`,
          detail: `합 ${cg.sum} 케이지의 가능한 조합(${comboListKo(a.combos)})에는 모두 ${josa(d, '이/가')} 들어 있어요. 그런데 케이지 안에서 ${josa(d, '이/가')} 갈 수 있는 칸(${cellsKo(pos)})은 모두 ${houseName(h)}에 있어요. 그러니 ${houseName(h)}의 다른 칸에는 ${josa(d, '이/가')} 올 수 없어요. ${describeElims(elims)}`,
        });
      }
    }
  }
  return null;
}

function* kSubsets<T>(arr: T[], k: number, start = 0, acc: T[] = []): Generator<T[]> {
  if (acc.length === k) { yield acc.slice(); return; }
  for (let i = start; i <= arr.length - (k - acc.length); i++) {
    acc.push(arr[i]);
    yield* kSubsets(arr, k, i + 1, acc);
    acc.pop();
  }
}

function nakedSubset(g: LogicGrid, n: number): Step | null {
  const tech: TechId = n === 2 ? 'nakedPair' : 'nakedTriple';
  const units: { cells: number[]; name: string; cage?: number }[] = [
    ...HOUSES.map((cells, h) => ({ cells, name: houseName(h) })),
    ...g.cages.filter((c) => c.cells.length > n).map((c) => ({ cells: c.cells, name: `합 ${c.sum} 케이지`, cage: c.id })),
  ];
  for (const u of units) {
    const empty = u.cells.filter((c) => !g.val[c]);
    if (empty.length <= n) continue;
    const small = empty.filter((c) => popcount(g.cand[c]) <= n);
    for (const sub of kSubsets(small, n)) {
      const m = sub.reduce((a, c) => a | g.cand[c], 0);
      if (popcount(m) !== n) continue;
      const elims = elimList(g, empty.filter((c) => !sub.includes(c)), m);
      if (!elims.length) continue;
      return mk(tech, {
        elims, cells: sub, region: u.cells, cages: u.cage !== undefined ? [u.cage] : [], deps: sub,
        nudge: `${u.name}에서 후보가 ${n}개로 똑같이 묶인 칸 ${n}개를 찾아보세요.`,
        detail: `${cellsKo(sub)}의 후보는 ${digitsKo(digitsOf(m))}뿐이에요. ${n}칸에 숫자 ${n}개이니 이 숫자들은 이 칸들이 나눠 가져요. ${u.name}의 다른 칸에서 ${josa(digitsKo(digitsOf(m)), '을/를')} 지울 수 있어요. ${describeElims(elims)}`,
      });
    }
  }
  return null;
}

function hiddenSubset(g: LogicGrid, n: number): Step | null {
  const tech: TechId = n === 2 ? 'hiddenPair' : 'hiddenTriple';
  for (let h = 0; h < 27; h++) {
    const cells = HOUSES[h];
    const pos = new Map<number, number[]>();
    for (let d = 1; d <= 9; d++) {
      const p = cells.filter((c) => g.cand[c] & bit(d));
      if (p.length >= 2 && p.length <= n) pos.set(d, p);
    }
    for (const ds of kSubsets([...pos.keys()], n)) {
      const set = new Set<number>();
      ds.forEach((d) => pos.get(d)!.forEach((c) => set.add(c)));
      if (set.size !== n) continue;
      const sub = [...set];
      const m = ds.reduce((a, d) => a | bit(d), 0);
      const elims = elimList(g, sub, ALL & ~m);
      if (!elims.length) continue;
      return mk(tech, {
        elims, cells: sub, region: cells, deps: cells,
        nudge: `${houseName(h)}에서 숫자 ${digitsKo(ds)}의 자리를 보세요.`,
        detail: `${houseName(h)}에서 숫자 ${josa(digitsKo(ds), '은/는')} ${cellsKo(sub)}에만 들어갈 수 있어요. ${n}개 숫자가 ${n}칸을 차지하므로 이 칸들의 다른 후보는 지울 수 있어요. ${describeElims(elims)}`,
      });
    }
  }
  return null;
}

// ------------------------------------------------------------------ T3

function rule45Sum(g: LogicGrid, maxCells = 4): Step | null {
  for (const R of REGIONS) {
    for (const eq of equations(g, R)) {
      const n = eq.terms.length;
      if (n < 2 || n > maxCells) continue;
      const cells = eq.terms.map((t) => t.cell);
      const poss = new Array<number>(n).fill(0);
      const vals = new Array<number>(n).fill(0);
      const rec = (k: number, acc: number) => {
        if (k === n) {
          if (acc !== eq.constant) return;
          for (let j = 0; j < n; j++) poss[j] |= bit(vals[j]);
          return;
        }
        for (const d of digitsOf(g.cand[cells[k]])) {
          let ok = true;
          for (let j = 0; j < k; j++) if (vals[j] === d && g.distinct(cells[j], cells[k])) { ok = false; break; }
          if (!ok) continue;
          vals[k] = d;
          rec(k + 1, acc + eq.terms[k].coef * d);
        }
      };
      rec(0, 0);
      const elims: CellDigit[] = [];
      cells.forEach((c, j) => digitsOf(g.cand[c] & ~poss[j]).forEach((d) => elims.push({ cell: c, digit: d })));
      if (!elims.length) continue;
      const allPlus = eq.terms.every((t) => t.coef === 1) || eq.terms.every((t) => t.coef === -1);
      return mk('rule45sum', {
        elims, cells, region: R.cells, cages: [...eq.insideCages, ...eq.partialCages], deps: cells,
        nudge: `${josa(R.name, '을/를')} 45의 법칙으로 계산하면 ${n}칸에 대한 ${allPlus ? '합' : '차'} 조건이 생겨요.`,
        detail: `${eq.text} 식: ${eqString(eq)}. 이 식을 만족하도록 각 칸의 후보를 맞춰 보면(같은 줄·박스·케이지 칸은 서로 다른 숫자), 쓸 수 없는 후보가 있어요. ${describeElims(elims)}`,
      });
    }
  }
  return null;
}

function cageConflict(g: LogicGrid): Step | null {
  const live = g.cages.filter((c) => c.cells.some((x) => !g.val[x]) && c.cells.length >= 2);
  for (const A of live) {
    for (const B of live) {
      if (A === B) continue;
      const all = [...A.cells, ...B.cells];
      const hs = commonHouses(all);
      if (!hs.length) continue;
      const aB = cageAssign(g, B);
      const placedB = B.cells.reduce((m, c) => (g.val[c] ? m | bit(g.val[c]) : m), 0);
      const fullB = aB.combos.map((m) => m | placedB);
      if (!fullB.length) continue;
      const aA = cageAssign(g, A, (full) => fullB.some((b) => (b & full) === 0));
      const infoA = cageInfo(g, A);
      const elims: CellDigit[] = [];
      for (const c of infoA.empty) for (const d of digitsOf(g.cand[c] & ~(aA.cellMask.get(c) ?? 0))) elims.push({ cell: c, digit: d });
      if (!elims.length || !aA.combos.length) continue;
      return mk('cageConflict', {
        elims, cells: infoA.empty, cages: [A.id, B.id], region: HOUSES[hs[0]], deps: [...infoA.empty, ...B.cells.filter((c) => !g.val[c])],
        nudge: `${houseName(hs[0])} 안에 함께 있는 두 케이지의 조합을 비교해 보세요.`,
        detail: `합 ${A.sum} 케이지와 합 ${B.sum} 케이지는 모두 ${houseName(hs[0])} 안에 있어서 같은 숫자를 쓸 수 없어요. 합 ${B.sum} 케이지의 조합(${comboListKo(fullB)}) 중 적어도 하나와 함께 쓸 수 있는 합 ${A.sum} 케이지의 조합은 ${josa(comboListKo(aA.combos.map((m) => m | infoA.placedMask)), '뿐이에요/뿐이에요')}. ${describeElims(elims)}`,
      });
    }
  }
  return null;
}

// ------------------------------------------------------------------ T4

function fish(g: LogicGrid, n: number): Step | null {
  const tech: TechId = n === 2 ? 'xWing' : 'swordfish';
  for (const byRow of [true, false]) {
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      const lines: { line: number; pos: number[] }[] = [];
      for (let l = 0; l < 9; l++) {
        const cells = HOUSES[byRow ? l : 9 + l];
        const p = cells.filter((c) => g.cand[c] & b).map((c) => (byRow ? colOf(c) : rowOf(c)));
        if (p.length >= 2 && p.length <= n) lines.push({ line: l, pos: p });
      }
      for (const sub of kSubsets(lines, n)) {
        const cover = new Set<number>();
        sub.forEach((s) => s.pos.forEach((p) => cover.add(p)));
        if (cover.size !== n) continue;
        const baseLines = new Set(sub.map((s) => s.line));
        const elimCells: number[] = [];
        for (const x of cover) for (const c of HOUSES[byRow ? 9 + x : x]) {
          const l = byRow ? rowOf(c) : colOf(c);
          if (!baseLines.has(l)) elimCells.push(c);
        }
        const elims = elimList(g, elimCells, b);
        if (!elims.length) continue;
        const baseCells = sub.flatMap((s) => s.pos.map((p) => (byRow ? s.line * 9 + p : p * 9 + s.line)));
        const ln = (l: number) => (byRow ? `${l + 1}행` : `${l + 1}열`);
        const cn = (x: number) => (byRow ? `${x + 1}열` : `${x + 1}행`);
        return mk(tech, {
          elims, cells: baseCells, region: sub.flatMap((s) => HOUSES[byRow ? s.line : 9 + s.line]), deps: sub.flatMap((s) => HOUSES[byRow ? s.line : 9 + s.line]),
          nudge: `숫자 ${josa(d, '이/가')} 들어갈 자리가 ${n}줄에서 똑같이 ${n}곳으로 정렬돼 있어요.`,
          detail: `${sub.map((s) => ln(s.line)).join(', ')}에서 숫자 ${josa(d, '은/는')} ${[...cover].sort().map(cn).join(', ')} 위에만 올 수 있어요. ${n}줄에 각각 하나씩 ${josa(d, '이/가')} 들어가야 하니 ${[...cover].sort().map(cn).join(', ')}의 ${d}${josa(String(d), '은/는').slice(-1)} 모두 이 ${n}줄이 차지해요. 그 열들의 다른 칸에서는 ${josa(d, '을/를')} 지울 수 있어요. ${describeElims(elims)}`.replace('그 열들', byRow ? '그 열들' : '그 행들'),
        });
      }
    }
  }
  return null;
}

function xyWing(g: LogicGrid): Step | null {
  const bivalue: number[] = [];
  for (let i = 0; i < 81; i++) if (!g.val[i] && popcount(g.cand[i]) === 2) bivalue.push(i);
  for (const p of bivalue) {
    const [x, y] = digitsOf(g.cand[p]);
    const wings = bivalue.filter((w) => w !== p && g.distinct(p, w));
    for (const a of wings) {
      if (!(g.cand[a] & bit(x)) || (g.cand[a] & bit(y))) continue;
      const z = firstDigit(g.cand[a] & ~bit(x));
      for (const b of wings) {
        if (b === a || g.cand[b] !== (bit(y) | bit(z))) continue;
        const targets: number[] = [];
        for (let c = 0; c < 81; c++) if (c !== a && c !== b && c !== p && !g.val[c] && g.distinct(c, a) && g.distinct(c, b)) targets.push(c);
        const elims = elimList(g, targets, bit(z));
        if (!elims.length) continue;
        return mk('xyWing', {
          elims, cells: [p, a, b], deps: [p, a, b],
          nudge: `후보가 두 개뿐인 세 칸이 날개 모양으로 연결돼 있어요.`,
          detail: `중심은 ${cellKo(p)}(후보 ${x}·${y})이고, 날개는 ${cellKo(a)}(후보 ${x}·${z})과 ${cellKo(b)}(후보 ${y}·${z})이에요. 중심이 ${josa(x, '이면/면')} ${cellKo(a)} = ${z}, 중심이 ${josa(y, '이면/면')} ${cellKo(b)} = ${z}. 어느 쪽이든 ${z}${josa(String(z), '이/가').slice(-1)} 양 날개 중 하나에 들어가니, 두 날개를 모두 보는 칸에서 ${josa(z, '을/를')} 지울 수 있어요. ${describeElims(elims)}`,
        });
      }
    }
  }
  return null;
}

// ------------------------------------------------------------------ driver

type TechFn = (g: LogicGrid) => Step | null;
export const ORDER: { id: TechId; fn: TechFn }[] = [
  { id: 'nakedSingle', fn: nakedSingle },
  { id: 'hiddenSingle', fn: hiddenSingle },
  { id: 'cageLastCell', fn: cageLastCell },
  { id: 'rule45', fn: (g) => rule45Single(g, true) },
  { id: 'cageCombo', fn: cageCombo },
  { id: 'cageInHouse', fn: cageInHouse },
  { id: 'rule45multi', fn: (g) => rule45Single(g, false) },
  { id: 'lockedCandidates', fn: lockedCandidates },
  { id: 'cageComboFull', fn: cageComboFull },
  { id: 'cagePointing', fn: cagePointing },
  { id: 'nakedPair', fn: (g) => nakedSubset(g, 2) },
  { id: 'hiddenPair', fn: (g) => hiddenSubset(g, 2) },
  { id: 'nakedTriple', fn: (g) => nakedSubset(g, 3) },
  { id: 'hiddenTriple', fn: (g) => hiddenSubset(g, 3) },
  { id: 'rule45sum', fn: (g) => rule45Sum(g, 4) },
  { id: 'cageConflict', fn: cageConflict },
  { id: 'xWing', fn: (g) => fish(g, 2) },
  { id: 'xyWing', fn: xyWing },
  { id: 'swordfish', fn: (g) => fish(g, 3) },
];

export function nextStep(g: LogicGrid, maxTier = 4): Step | null {
  for (const t of ORDER) {
    if (TECHS[t.id].tier > maxTier) continue;
    const s = t.fn(g);
    if (s) return s;
  }
  return null;
}

export interface SolveLog { steps: Step[]; solved: boolean; grid: LogicGrid; }

export function logicSolve(cages: Cage[], opts: { maxTier?: number; values?: ArrayLike<number>; knownElims?: CellDigit[]; untilPlacement?: boolean; maxSteps?: number } = {}): SolveLog {
  const g = new LogicGrid(cages, opts.values, opts.knownElims);
  const steps: Step[] = [];
  const max = opts.maxSteps ?? 2000;
  while (!g.solved() && steps.length < max) {
    const s = nextStep(g, opts.maxTier ?? 4);
    if (!s) break;
    steps.push(s);
    g.apply(s);
    if (g.broken()) break;
    if (opts.untilPlacement && s.place.length) break;
  }
  return { steps, solved: g.solved(), grid: g };
}

/** Keep only the steps the final placement actually depends on (cell-level approximation). */
export function pruneChain(steps: Step[]): Step[] {
  if (!steps.length) return steps;
  const keep: Step[] = [steps[steps.length - 1]];
  const relevant = new Set<number>(steps[steps.length - 1].deps);
  for (let k = steps.length - 2; k >= 0; k--) {
    const s = steps[k];
    if (s.elims.some((e) => relevant.has(e.cell))) {
      keep.unshift(s);
      s.deps.forEach((c) => relevant.add(c));
    }
  }
  return keep;
}

export { boxOf };
