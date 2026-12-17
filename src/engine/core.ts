// Core geometry, bit helpers, cage combination tables and a seeded RNG.

export const ALL = 0x1ff;

export const bit = (d: number) => 1 << (d - 1);

const POP = new Uint8Array(512);
for (let m = 1; m < 512; m++) POP[m] = POP[m >> 1] + (m & 1);
export const popcount = (m: number) => POP[m & ALL];

/** Digits (1..9) contained in a mask, ascending. */
const DIGITS: number[][] = [];
for (let m = 0; m < 512; m++) {
  const out: number[] = [];
  for (let d = 1; d <= 9; d++) if (m & bit(d)) out.push(d);
  DIGITS.push(out);
}
export const digitsOf = (m: number) => DIGITS[m & ALL];
export const firstDigit = (m: number) => DIGITS[m & ALL][0] ?? 0;
export const maskOf = (ds: Iterable<number>) => {
  let m = 0;
  for (const d of ds) m |= bit(d);
  return m;
};
export const sumOfMask = (m: number) => DIGITS[m & ALL].reduce((a, b) => a + b, 0);

export const rowOf = (i: number) => (i / 9) | 0;
export const colOf = (i: number) => i % 9;
export const boxOf = (i: number) => ((rowOf(i) / 3) | 0) * 3 + ((colOf(i) / 3) | 0);

/** 27 houses: 0-8 rows, 9-17 columns, 18-26 boxes. */
export const HOUSES: number[][] = [];
for (let r = 0; r < 9; r++) HOUSES.push(Array.from({ length: 9 }, (_, c) => r * 9 + c));
for (let c = 0; c < 9; c++) HOUSES.push(Array.from({ length: 9 }, (_, r) => r * 9 + c));
for (let b = 0; b < 9; b++) {
  const r0 = ((b / 3) | 0) * 3, c0 = (b % 3) * 3;
  const h: number[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) h.push((r0 + r) * 9 + c0 + c);
  HOUSES.push(h);
}
export const CELL_HOUSES: number[][] = Array.from({ length: 81 }, (_, i) => [rowOf(i), 9 + colOf(i), 18 + boxOf(i)]);

export const PEERS: number[][] = Array.from({ length: 81 }, (_, i) => {
  const s = new Set<number>();
  for (const h of CELL_HOUSES[i]) for (const j of HOUSES[h]) if (j !== i) s.add(j);
  return [...s];
});
export const IS_PEER: boolean[][] = Array.from({ length: 81 }, (_, i) => {
  const a = new Array<boolean>(81).fill(false);
  for (const j of PEERS[i]) a[j] = true;
  return a;
});
export const sees = (a: number, b: number) => IS_PEER[a][b];

export const NEIGHBORS: number[][] = Array.from({ length: 81 }, (_, i) => {
  const r = rowOf(i), c = colOf(i), out: number[] = [];
  if (r > 0) out.push(i - 9);
  if (r < 8) out.push(i + 9);
  if (c > 0) out.push(i - 1);
  if (c < 8) out.push(i + 1);
  return out;
});

/** COMBOS[size][sum] = list of digit masks with `size` distinct digits summing to `sum`. */
export const COMBOS: number[][][] = Array.from({ length: 10 }, () => Array.from({ length: 46 }, () => [] as number[]));
for (let m = 1; m < 512; m++) COMBOS[popcount(m)][sumOfMask(m)].push(m);
export const combos = (size: number, sum: number) => (size >= 0 && size <= 9 && sum >= 0 && sum <= 45 ? COMBOS[size][sum] : []);

/** Korean house name, e.g. "3행", "5열", "7번 박스". */
export function houseName(h: number) {
  if (h < 9) return `${h + 1}행`;
  if (h < 18) return `${h - 8}열`;
  return `${h - 17}번 박스`;
}
export const cellName = (i: number) => `R${rowOf(i) + 1}C${colOf(i) + 1}`;

// ---------- seeded RNG ----------
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export type Rng = () => number;
export const randInt = (rng: Rng, n: number) => Math.floor(rng() * n);
export function shuffle<T>(rng: Rng, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
