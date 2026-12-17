import { readFileSync } from 'node:fs';
import { decode } from '../src/data/bank';
import { logicSolve } from '../src/engine/logic';
const want = new Set(process.argv.slice(2));
const seen = new Set<string>();
for (const f of ['L2', 'L3', 'L4', 'L5']) {
  const list = JSON.parse(readFileSync(`src/data/${f}.json`, 'utf8'));
  for (const r of list.slice(0, 15)) {
    const p = decode('x', r);
    for (const s of logicSolve(p.cages).steps) {
      if (seen.has(s.tech) || (want.size && !want.has(s.tech))) continue;
      seen.add(s.tech);
      console.log(`[${s.tech}] ${s.title}\n  L1: ${s.nudge}\n  L2: ${s.detail}\n`);
    }
  }
}
