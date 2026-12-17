// Small per-device preferences: favorites, tutorial flags, daily hint tokens.
import { load, save } from './storage';
import type { RawPuzzle } from '../data/bank';

export interface Fav { pid: string; level: number; at: number; raw?: RawPuzzle }
export const loadFavs = () => load<Fav[]>('favs', []);
export const saveFavs = (f: Fav[]) => save('favs', f);
export function toggleFav(favs: Fav[], pid: string, level: number, raw?: RawPuzzle): Fav[] {
  const next = favs.some((f) => f.pid === pid) ? favs.filter((f) => f.pid !== pid) : [{ pid, level, at: Date.now(), raw }, ...favs];
  saveFavs(next);
  return next;
}
export function mergeFavs(a: Fav[], b: Fav[]): Fav[] {
  const m = new Map<string, Fav>();
  for (const f of [...b, ...a]) m.set(f.pid, f);
  const out = [...m.values()].sort((x, y) => y.at - x.at);
  saveFavs(out);
  return out;
}

export type TutKey = 'onboarding' | 'game' | 'hint' | 'daily' | 'favorites' | 'endless' | 'install';
export const seenTut = (k: TutKey) => { const s = load<Record<string, boolean>>('tut', {}); return !!(s[k] || s.off); };
/** "Don't show tutorials again": remembered on this device until Settings → replay tutorials. */
export const muteTuts = () => save('tut', { ...load<Record<string, boolean>>('tut', {}), off: true });
export const markTut = (k: TutKey) => save('tut', { ...load<Record<string, boolean>>('tut', {}), [k]: true });
export const resetTuts = () => save('tut', {});

const FREE_PER_DAY = 3;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function tokensLeft(): number {
  const t = load<{ day: string; left: number }>('tokens', { day: '', left: FREE_PER_DAY });
  return t.day === today() ? t.left : Math.max(FREE_PER_DAY, t.left);
}
export function setTokens(n: number) { save('tokens', { day: today(), left: n }); }
export const spendToken = () => setTokens(Math.max(0, tokensLeft() - 1));
export const addTokens = (n: number) => setTokens(tokensLeft() + n);
