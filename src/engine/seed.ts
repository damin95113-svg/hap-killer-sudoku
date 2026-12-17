// Shareable puzzle codes: version + level + 40-bit seed (Crockford base32) + check char.
// e.g. "A3-7Q4M-9XTZ-K". The version letter pins the generator+grader; bump it only when output changes.
import { mulberry32, randInt } from './core';
import { generate } from './generator';
import { LEVELS, classify } from './levels';
import type { Puzzle } from './types';

const HARDCORE_MIN_SCORE = 520;
export * from './seedCode';
import { encodeSeed } from './seedCode';

function mix(seed: number) {
  const hi = Math.floor(seed / 2 ** 32) >>> 0, lo = seed >>> 0;
  let h = (lo ^ Math.imul(hi + 0x9e3779b9, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/** Deterministic: same code -> same puzzle. Iteration budget only (no time limits). */
export function puzzleFromSeed(level: number, seed: number, onProgress?: (attempt: number) => void): Puzzle {
  const rng = mulberry32(mix(seed));
  const L = LEVELS[level - 1];
  let fallback: Puzzle | null = null;
  for (let attempt = 0; attempt < 400; attempt++) {
    onProgress?.(attempt);
    const r = generate(rng, { ...L.opt, targetCages: L.lo + randInt(rng, L.hi - L.lo + 1) });
    if (!r) continue;
    const lv = classify(r.grade);
    const p: Puzzle = { id: 'S-' + encodeSeed(level, seed), level, score: r.grade.score, cages: r.cages, solution: r.solution, techniques: r.grade.techniques };
    if (lv === level && (level < 5 || r.grade.score >= HARDCORE_MIN_SCORE)) return p;
    if (lv && Math.abs(lv - level) <= 1 && (!fallback || (level === 5 ? r.grade.score > fallback.score : false))) fallback = p;
  }
  if (fallback) return fallback;
  throw new Error('generation failed');
}
