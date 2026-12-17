// Usage: tsx scripts/bank.ts <worker> <workers> <quota L1,L2,L3,L4,L5> <out.jsonl>
import { appendFileSync, writeFileSync } from 'node:fs';
import { mulberry32, randInt } from '../src/engine/core';
import { generate } from '../src/engine/generator';
import { LEVELS, classify } from '../src/engine/levels';
const [wid, workers, quotaS, out] = process.argv.slice(2);
const quota = quotaS.split(',').map(Number);
const have = [0, 0, 0, 0, 0];
writeFileSync(out, '');
let seed = Number(wid);
const t0 = Date.now();
while (have.some((h, k) => h < quota[k])) {
  // steer towards the level with the largest relative deficit
  let k = 0, best = -1;
  for (let j = 0; j < 5; j++) { const need = (quota[j] - have[j]) / Math.max(1, quota[j]); if (need > best) { best = need; k = j; } }
  const L = LEVELS[k];
  const s = seed; seed += Number(workers);
  const rng = mulberry32(s * 7919 + 17);
  const r = generate(rng, { ...L.opt, targetCages: L.lo + randInt(rng, L.hi - L.lo + 1) });
  if (!r) continue;
  const lv = classify(r.grade);
  if (!lv || have[lv - 1] >= quota[lv - 1]) continue;
  have[lv - 1]++;
  const owner = new Array<number>(81);
  r.cages.forEach((c, i) => c.cells.forEach((x) => (owner[x] = i)));
  const A = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  appendFileSync(out, JSON.stringify({ l: lv, s: r.grade.score, c: owner.map((o) => A[o]).join(''), v: r.solution.join(''), t: r.grade.techniques, seed: s }) + '\n');
  if ((have.reduce((a, b) => a + b, 0)) % 20 === 0) console.log(wid, have.join('/'), ((Date.now() - t0) / 1000 | 0) + 's');
}
console.log('done', wid, have.join('/'), ((Date.now() - t0) / 1000 | 0) + 's');
