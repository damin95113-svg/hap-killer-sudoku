import { mulberry32, randInt } from '../src/engine/core';
import { generate } from '../src/engine/generator';
import { LEVELS } from '../src/engine/levels';
const L = LEVELS[Number(process.argv[2]) - 1];
const N = Number(process.argv[3] ?? 10);
let acc = 0; const t0 = Date.now();
for (let s = 0; s < N; s++) {
  const rng = mulberry32(L.level * 1e6 + s);
  const r = generate(rng, { ...L.opt, targetCages: L.lo + randInt(rng, L.hi - L.lo + 1) });
  if (!r) { console.log('null'); continue; }
  const g = r.grade; const a = L.accept(g); if (a) acc++;
  console.log(a ? 'OK ' : '-- ', 'cages', g.cages, 'sing', g.singles, 'tier', g.maxTier, 'tc', g.tierCounts.join('/'), 'score', g.score, 'chain', g.maxChain, 'first', g.firstPlacementAt, g.techniques.slice(0, 3).join(','));
}
console.log(L.name, 'accepted', acc, '/', N, ((Date.now() - t0) / N | 0) + 'ms/try');
