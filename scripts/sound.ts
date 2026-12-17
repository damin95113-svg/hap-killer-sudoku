import { mulberry32, bit } from '../src/engine/core';
import { generate } from '../src/engine/generator';
import { logicSolve } from '../src/engine/logic';
let ok = 0, bad = 0, nul = 0;
const N = Number(process.argv[2] ?? 30), target = Number(process.argv[3] ?? 24);
const t0 = Date.now();
const tiers = [0,0,0,0,0];
for (let s = 100; s < 100 + N; s++) {
  const r = generate(mulberry32(s), { targetCages: target, maxTier: 4, maxSize: 6, maxSingles: 2 });
  if (!r) { nul++; continue; }
  tiers[r.grade.maxTier]++;
  const log = logicSolve(r.cages, { maxTier: 4 });
  for (const st of log.steps) {
    for (const e of st.elims) if (r.solution[e.cell] === e.digit) { bad++; console.log('UNSOUND', st.tech, st.detail); }
    for (const p of st.place) if (r.solution[p.cell] !== p.digit) { bad++; console.log('BAD PLACE', st.tech, st.detail); }
  }
  ok++;
}
console.log({ ok, bad, nul, tiers, ms: Date.now() - t0 });
