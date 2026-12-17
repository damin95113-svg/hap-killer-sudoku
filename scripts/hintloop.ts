// Plays bank puzzles using only hints; verifies every hint is a logic step and the game completes.
import { readFileSync } from 'node:fs';
import { decode, type RawPuzzle } from '../src/data/bank';
import { newGame, applyHint, elimList, DEFAULT_SETTINGS } from '../src/state/game';
import { computeHint } from '../src/engine/hint';
let ok = 0, fail = 0, maxChain = 0, totalHints = 0;
const chainHist: Record<number, number> = {};
for (const f of ['L1', 'L2', 'L3', 'L4', 'L5', 'daily']) {
  const list = JSON.parse(readFileSync(`src/data/${f}.json`, 'utf8')) as RawPuzzle[];
  const sample = list.filter((_, k) => k % Math.ceil(list.length / Number(process.argv[2] ?? 12)) === 0);
  for (const [k, r] of sample.entries()) {
    let g = newGame(decode(`${f}-${k}`, r));
    let n = 0, bad = '';
    while (!g.won && n < 200) {
      const h = computeHint(g.cages, g.solution, g.values, g.notes, elimList(g));
      if (h.kind !== 'logic') { bad = h.kind; break; }
      maxChain = Math.max(maxChain, h.chain.length);
      chainHist[h.chain.length] = (chainHist[h.chain.length] ?? 0) + 1;
      g = applyHint(g, h, DEFAULT_SETTINGS);
      if (g.values.some((v, i) => v && v !== g.solution[i])) { bad = 'wrong placement'; break; }
      n++;
    }
    totalHints += n;
    if (g.won) ok++; else { fail++; console.log('FAIL', f, k, bad, n); }
  }
}
console.log({ ok, fail, maxChain, avgHints: (totalHints / (ok + fail)).toFixed(1), chainHist });
