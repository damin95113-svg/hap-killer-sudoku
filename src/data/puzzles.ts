// Resolve any puzzle id: "L3-12" (bank), "D-2026-12-17" (daily), "S-A37Q4M9XTZK" (seed code).
import { dailyPuzzle, decode, loadLevel, DAILY_LEVEL } from './bank';
import { parseCode } from '../engine/seedCode';
import { generateSeeded } from '../engine/genClient';
import type { Puzzle } from '../engine/types';

export function levelOfPid(pid: string): number {
  if (pid.startsWith('L')) return Number(pid[1]);
  if (pid.startsWith('S-')) return Number(pid[3]);
  if (pid.startsWith('D-')) { const [y, m, d] = pid.slice(2).split('-').map(Number); return DAILY_LEVEL[new Date(y, m - 1, d).getDay()]; }
  return 0;
}

export async function loadPuzzle(pid: string, progress?: (a: number) => void): Promise<Puzzle> {
  if (pid.startsWith('L')) {
    const level = Number(pid[1]), idx = Number(pid.split('-')[1]) - 1;
    const list = await loadLevel(level);
    return decode(pid, list[idx]);
  }
  if (pid.startsWith('D-')) return dailyPuzzle(pid.slice(2));
  if (pid.startsWith('S-')) {
    const c = parseCode(pid.slice(2));
    if (!c) throw new Error('bad code');
    return generateSeeded(c.level, c.seed, progress);
  }
  throw new Error('unknown puzzle');
}
