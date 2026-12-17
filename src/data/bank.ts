import type { Cage, Puzzle } from '../engine/types';

export interface RawPuzzle { l: number; s: number; c: string; v: string; t: string[] }
const A = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function decode(id: string, r: RawPuzzle): Puzzle {
  const solution = [...r.v].map(Number);
  const map = new Map<number, number[]>();
  [...r.c].forEach((ch, i) => {
    const k = A.indexOf(ch);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(i);
  });
  const cages: Cage[] = [...map.entries()].sort((a, b) => a[1][0] - b[1][0]).map(([, cells], id) => ({
    id, cells, sum: cells.reduce((s, c) => s + solution[c], 0),
  }));
  return { id, level: r.l, score: r.s, cages, solution, techniques: r.t };
}

/** Compact form for storing a puzzle (e.g. a starred endless puzzle) without regenerating it. */
export function encodeRaw(p: Puzzle): RawPuzzle {
  const c = new Array<string>(81);
  p.cages.forEach((cg, k) => cg.cells.forEach((i) => (c[i] = A[k])));
  return { l: p.level, s: p.score, c: c.join(''), v: p.solution.join(''), t: p.techniques };
}

const cache = new Map<string, RawPuzzle[]>();
export async function loadLevel(level: number): Promise<RawPuzzle[]> {
  const key = 'L' + level;
  if (!cache.has(key)) {
    const mods: Record<number, () => Promise<{ default: RawPuzzle[] }>> = {
      1: () => import('./L1.json'), 2: () => import('./L2.json'), 3: () => import('./L3.json'),
      4: () => import('./L4.json'), 5: () => import('./L5.json'),
    };
    cache.set(key, (await mods[level]()).default);
  }
  return cache.get(key)!;
}
export async function loadDaily(): Promise<RawPuzzle[]> {
  if (!cache.has('D')) cache.set('D', (await import('./daily.json')).default as RawPuzzle[]);
  return cache.get('D')!;
}

/** Local date key YYYY-MM-DD */
export function todayKey(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
const EPOCH = Date.UTC(2026, 0, 1);
export function dayIndex(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 86400000);
}
/** Mon..Sun difficulty schedule for the daily puzzle. */
export const DAILY_LEVEL = [5, 2, 2, 3, 3, 4, 4]; // index = getDay() (0 = Sunday)
export async function dailyPuzzle(key: string): Promise<Puzzle> {
  const all = await loadDaily();
  const [y, m, d] = key.split('-').map(Number);
  const wd = new Date(y, m - 1, d).getDay();
  const level = DAILY_LEVEL[wd];
  const pool = all.filter((p) => p.l === level);
  const slots = DAILY_LEVEL.map((l, j) => (l === level ? j : -1)).filter((j) => j >= 0);
  const idx = Math.floor(dayIndex(key) / 7) * slots.length + slots.indexOf(wd);
  const r = pool[((idx % pool.length) + pool.length) % pool.length];
  return decode('D-' + key, r);
}
