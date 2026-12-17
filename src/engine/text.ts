// Korean text helpers: particles (조사) and naming.
import { rowOf, colOf, houseName } from './core';

function hasBatchim(word: string): boolean {
  const ch = word.trim().slice(-1);
  if (!ch) return false;
  if (/[0-9]/.test(ch)) return '013678'.includes(ch);
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  return false;
}
/** josa('3행', '이/가') -> '3행이' */
export function josa(word: string | number, pair: string): string {
  const w = String(word);
  const [a, b] = pair.split('/');
  return w + (hasBatchim(w) ? a : b);
}
export const cellKo = (i: number) => `${rowOf(i) + 1}행 ${colOf(i) + 1}열`;
export const cellsKo = (cells: number[]) => cells.map(cellKo).join(', ');
export const houseKo = houseName;
export const digitsKo = (ds: number[]) => ds.join('·');
export const comboKo = (ds: number[]) => ds.join('+');
