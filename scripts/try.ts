import { mulberry32 } from '../src/engine/core';
import { generate } from '../src/engine/generator';
const seed = Number(process.argv[2] ?? 1);
const target = Number(process.argv[3] ?? 30);
const maxTier = Number(process.argv[4] ?? 4);
for (let s = seed; s < seed + 6; s++) {
  const t0 = Date.now();
  const r = generate(mulberry32(s), { targetCages: target, maxTier, maxSize: 6, maxSingles: 4 });
  const ms = Date.now() - t0;
  if (!r) { console.log(s, 'null', ms + 'ms'); continue; }
  const sizes = r.cages.map((c) => c.cells.length);
  console.log(s, 'cages', r.cages.length, 'singles', sizes.filter((x) => x === 1).length, 'max', Math.max(...sizes),
    'tier', r.grade.maxTier, 'score', r.grade.score, 'tc', r.grade.tierCounts.join('/'), 'first', r.grade.firstPlacementAt, r.grade.techniques.slice(0, 4).join(','), ms + 'ms');
}
