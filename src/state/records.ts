import { load, save } from './storage';
import type { Game } from './game';
import { levelOfPid } from '../data/puzzles';

export interface Done { time: number; hints: number; at: number; level?: number; mistakes?: number }
export interface Records {
  levels: Record<number, { played: number }>;
  done: Record<string, Done>;
  daily: { streak: number; best: number; last: string | null };
}
export interface LevelStats { played: number; won: number; best: number | null; total: number; noHint: number }

export function loadRecords(): Records {
  const r = load<Records>('records', { levels: {}, done: {}, daily: { streak: 0, best: 0, last: null } });
  for (let l = 1; l <= 5; l++) r.levels[l] = { played: r.levels[l]?.played ?? 0 };
  return r;
}
const persist = (r: Records) => { save('records', r); return r; };

export function levelStats(r: Records, level: number): LevelStats {
  const s: LevelStats = { played: r.levels[level]?.played ?? 0, won: 0, best: null, total: 0, noHint: 0 };
  for (const [pid, d] of Object.entries(r.done)) {
    if ((d.level ?? levelOfPid(pid)) !== level) continue;
    s.won++;
    s.total += d.time;
    if (d.hints === 0) {
      s.noHint++;
      if (s.best == null || d.time < s.best) s.best = d.time;
    }
  }
  s.played = Math.max(s.played, s.won);
  return s;
}

export function recordStart(r: Records, level: number): Records {
  const n = structuredClone(r);
  n.levels[level].played++;
  return persist(n);
}

export function prevDay(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(y, m - 1, d - 1);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
}

export function recordWin(r: Records, g: Game): Records {
  const n = structuredClone(r);
  const prev = n.done[g.pid];
  const entry: Done = { time: g.elapsed, hints: g.hints, at: Date.now(), level: g.level, mistakes: g.mistakes };
  // keep the better run (fewer hints, then faster)
  if (!prev || g.hints < prev.hints || (g.hints === prev.hints && g.elapsed < prev.time)) n.done[g.pid] = entry;
  if (g.daily && !prev) {
    n.daily.streak = n.daily.last === prevDay(g.daily) ? n.daily.streak + 1 : n.daily.last === g.daily ? n.daily.streak : 1;
    n.daily.last = g.daily;
    n.daily.best = Math.max(n.daily.best, n.daily.streak);
  }
  return persist(n);
}

/** Merge two devices' records (used on sign-in / sync). */
export function mergeRecords(a: Records, b: Records): Records {
  const out: Records = structuredClone(a);
  for (let l = 1; l <= 5; l++) out.levels[l] = { played: Math.max(a.levels[l]?.played ?? 0, b.levels[l]?.played ?? 0) };
  for (const [pid, d] of Object.entries(b.done ?? {})) {
    const cur = out.done[pid];
    if (!cur || d.hints < cur.hints || (d.hints === cur.hints && d.time < cur.time)) out.done[pid] = d;
  }
  const da = a.daily, db = b.daily ?? { streak: 0, best: 0, last: null };
  const later = (da.last ?? '') >= (db.last ?? '') ? da : db;
  out.daily = { last: later.last, streak: da.last === db.last ? Math.max(da.streak, db.streak) : later.streak, best: Math.max(da.best, db.best) };
  return persist(out);
}
export const saveRecords = persist;

export function fmtTime(ms: number) {
  const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const p = (x: number) => String(x).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}
