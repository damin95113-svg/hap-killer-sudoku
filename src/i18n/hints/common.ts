import { digitsOf } from '../../engine/core';
import type { Step, TechId } from '../../engine/logic';
import type { CellDigit } from '../../engine/types';

export interface Rendered { title: string; nudge: string; detail: string }
export interface HintLang {
  tech: Record<TechId | 'uniqueCombo', string>;
  cell: (i: number) => string;
  render: (s: Step) => Rendered;
}

export function groupElims(elims: CellDigit[]): [number, number[]][] {
  const by = new Map<number, number[]>();
  for (const e of elims) {
    if (!by.has(e.cell)) by.set(e.cell, []);
    by.get(e.cell)!.push(e.digit);
  }
  return [...by].map(([c, ds]) => [c, ds.sort((a, b) => a - b)]);
}
export const combo = (m: number) => digitsOf(m).join('+');
export function comboList(ms: number[], more: (n: number) => string, max = 6) {
  const s = ms.slice(0, max).map(combo).join(', ');
  return ms.length > max ? `${s} ${more(ms.length - max)}` : s;
}
export const dl = (ds: number[] | number, sep = '·') => (Array.isArray(ds) ? ds : digitsOf(ds)).join(sep);
