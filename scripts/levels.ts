import type { GenOptions, Grade } from '../src/engine/generator';
export interface LevelCfg { level: number; name: string; lo: number; hi: number; opt: Omit<GenOptions, 'targetCages'>; }
export const LEVELS: LevelCfg[] = [
  { level: 1, name: '입문', lo: 33, hi: 37, opt: { maxTier: 1, maxSize: 4, maxSingles: 4 } },
  { level: 2, name: '쉬움', lo: 29, hi: 32, opt: { maxTier: 2, maxSize: 5, maxSingles: 2 } },
  { level: 3, name: '보통', lo: 26, hi: 29, opt: { maxTier: 2, maxSize: 5, maxSingles: 1 } },
  { level: 4, name: '어려움', lo: 23, hi: 26, opt: { maxTier: 3, maxSize: 6, maxSingles: 0 } },
  { level: 5, name: '하드코어', lo: 19, hi: 23, opt: { maxTier: 4, maxSize: 6, maxSingles: 0 } },
];
/** Classify a graded puzzle into a level (0 = reject). */
export function classify(g: Grade): number {
  if (!g.solved) return 0;
  const t2 = g.tierCounts[2], t3 = g.tierCounts[3];
  if (g.maxTier === 1) return g.cages >= 33 && g.maxChain <= 6 ? 1 : g.singles <= 2 ? 2 : 0;
  if (g.maxTier === 2) return t2 <= 3 ? (g.singles <= 2 ? 2 : 0) : g.singles <= 1 ? 3 : 0;
  if (g.singles > 0) return 0;
  if (g.maxTier === 4) return 5;
  if (t3 >= 7 || (t3 >= 4 && g.cages <= 25)) return 5;
  return 4;
}
