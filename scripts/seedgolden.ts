// Golden test: a share code must always produce the same puzzle. If this fails after an engine change,
// either revert the change or bump GEN_VERSION in src/engine/seedCode.ts (old codes then stop parsing).
// usage: npx tsx scripts/seedgolden.ts [--update]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { puzzleFromSeed, encodeSeed, formatCode } from '../src/engine/seed';

const FILE = 'scripts/golden-seeds.json';
const CASES: [number, number][] = [[1, 1], [1, 987654321], [2, 42], [2, 2 ** 39 + 7], [3, 31337], [3, 123456789012]];
const now: Record<string, string> = {};
for (const [level, seed] of CASES) {
  const p = puzzleFromSeed(level, seed);
  const code = formatCode(encodeSeed(level, seed));
  now[code] = createHash('sha256').update(JSON.stringify([p.cages.map((c) => c.cells), p.solution])).digest('hex').slice(0, 16);
}
if (process.argv.includes('--update') || !existsSync(FILE)) {
  writeFileSync(FILE, JSON.stringify(now, null, 2) + '\n');
  console.log('golden seeds written', now);
} else {
  const want = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, string>;
  let bad = 0;
  for (const [code, h] of Object.entries(want)) if (now[code] !== h) { bad++; console.error(`MISMATCH ${code}: ${now[code]} != ${h}`); }
  if (bad) process.exit(1);
  console.log(`golden seeds ok (${Object.keys(want).length})`);
}
