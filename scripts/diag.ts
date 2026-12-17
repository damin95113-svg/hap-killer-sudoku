import { mulberry32 } from '../src/engine/core';
import { solveKiller, randomFullGrid } from '../src/engine/solver';
import { grade } from '../src/engine/generator';
import * as G from '../src/engine/generator';
// replicate first part
let notUnique = 0, aborted = 0, unsolved = 0, ok = 0;
for (let s = 100; s < 140; s++) {
  const rng = mulberry32(s);
  // @ts-ignore access internals by regenerating
  const r = G.generate(rng, { targetCages: 200, maxTier: 4, maxSize: 6, maxSingles: 99 });
  if (r) ok++; else unsolved++;
}
console.log({ ok, unsolved });
