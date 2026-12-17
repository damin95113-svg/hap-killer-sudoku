import { puzzleFromSeed, encodeSeed, parseCode, formatCode } from '../src/engine/seed';
for (let l = 1; l <= 5; l++) {
  const times: number[] = [];
  for (let s = 0; s < 8; s++) {
    const seed = 123456789 + s * 7777 + l;
    const t0 = Date.now();
    let att = 0;
    const p = puzzleFromSeed(l, seed, (a) => (att = a));
    times.push(Date.now() - t0);
    if (s === 0) {
      const code = encodeSeed(l, seed), back = parseCode(formatCode(code).toLowerCase());
      const p2 = puzzleFromSeed(l, seed);
      console.log('L' + l, formatCode(code), back?.seed === seed, 'deterministic', JSON.stringify(p2.cages) === JSON.stringify(p.cages), 'score', p.score);
    }
  }
  times.sort((a, b) => a - b);
  console.log('  ms median', times[4], 'max', times[7]);
}
