import { load, save } from './storage';
import type { Game } from './game';

export interface LevelStats { played: number; won: number; best: number | null; total: number; noHint: number }
export interface Records {
  levels: Record<number, LevelStats>;
  done: Record<string, { time: number; hints: number; at: number }>;
  daily: { streak: number; best: number; last: string | null };
}
const empty = (): LevelStats => ({ played: 0, won: 0, best: null, total: 0, noHint: 0 });
export function loadRecords(): Records {
  const r = load<Records>('records', { levels: {}, done: {}, daily: { streak: 0, best: 0, last: null } });
  for (let l = 1; l <= 5; l++) r.levels[l] ??= empty();
  return r;
}
export function recordStart(r: Records, level: number): Records {
  const n = structuredClone(r);
  n.levels[level].played++;
  save('records', n);
  return n;
}
function prevDay(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(y, m - 1, d - 1);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
}
export function recordWin(r: Records, g: Game): Records {
  const n = structuredClone(r);
  if (n.done[g.pid]) return r;
  const s = n.levels[g.level];
  s.won++;
  s.total += g.elapsed;
  if (g.hints === 0) s.noHint++;
  if (g.hints === 0 && (s.best == null || g.elapsed < s.best)) s.best = g.elapsed;
  n.done[g.pid] = { time: g.elapsed, hints: g.hints, at: Date.now() };
  if (g.daily) {
    n.daily.streak = n.daily.last === prevDay(g.daily) ? n.daily.streak + 1 : 1;
    n.daily.last = g.daily;
    n.daily.best = Math.max(n.daily.best, n.daily.streak);
  }
  save('records', n);
  return n;
}
export function fmtTime(ms: number) {
  const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const p = (x: number) => String(x).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}
