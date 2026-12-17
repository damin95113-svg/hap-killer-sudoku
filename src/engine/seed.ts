// Shareable puzzle codes: version + level + 40-bit seed (Crockford base32) + check char.
// e.g. "A3-7Q4M-9XTZ-K". The version letter pins the generator+grader; bump it only when output changes.
import { mulberry32, randInt } from './core';
import { generate } from './generator';
import { LEVELS, classify } from './levels';
import type { Puzzle } from './types';

export const GEN_VERSION = 'A';
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const HARDCORE_MIN_SCORE = 520;

export interface SeedCode { version: string; level: number; seed: number }

function checkChar(body: string) {
  let s = 0;
  for (let i = 0; i < body.length; i++) s = (s * 7 + B32.indexOf(body[i]) + i) % 32;
  return B32[s];
}

export function encodeSeed(level: number, seed: number): string {
  let x = seed, out = '';
  for (let i = 0; i < 8; i++) { out = B32[x % 32] + out; x = Math.floor(x / 32); }
  const body = GEN_VERSION + level + out;
  return body + checkChar(body);
}
export const formatCode = (code: string) => `${code.slice(0, 2)}-${code.slice(2, 6)}-${code.slice(6, 10)}-${code.slice(10)}`;

export function parseCode(input: string): SeedCode | null {
  const c = input.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
  if (c.length !== 11) return null;
  const body = c.slice(0, 10);
  if (checkChar(body) !== c[10]) return null;
  const version = c[0], level = Number(c[1]);
  if (version !== GEN_VERSION || !(level >= 1 && level <= 5)) return null;
  let seed = 0;
  for (const ch of body.slice(2)) {
    const v = B32.indexOf(ch);
    if (v < 0) return null;
    seed = seed * 32 + v;
  }
  return { version, level, seed };
}

export function randomSeed(): number {
  const a = new Uint32Array(2);
  try { crypto.getRandomValues(a); } catch { a[0] = (Math.random() * 2 ** 32) >>> 0; a[1] = (Math.random() * 2 ** 32) >>> 0; }
  return (a[0] & 0xff) * 2 ** 32 + a[1];
}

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
