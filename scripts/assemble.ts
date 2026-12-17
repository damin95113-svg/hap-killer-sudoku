import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
type R = { l: number; s: number; c: string; v: string; t: string[] };
const seen = new Set<string>();
const pools: R[][] = [[], [], [], [], [], []];
for (const f of readdirSync('gen').filter((f) => f.endsWith('.jsonl'))) {
  for (const line of readFileSync('gen/' + f, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    const key = r.v + r.c;
    if (seen.has(key)) continue;
    seen.add(key);
    pools[r.l].push({ l: r.l, s: r.s, c: r.c, v: r.v, t: r.t.slice(0, 4) });
  }
}
const REG = 160;
const DAILY = [0, 0, 104, 104, 104, 53];
// hardcore = hardest of the tier-3+ population; spill the rest into 어려움
pools[5].sort((a, b) => b.s - a.s);
const hard = pools[5].slice(0, REG + DAILY[5]);
const spill = pools[5].slice(REG + DAILY[5]).map((r) => ({ ...r, l: 4 }));
pools[5] = hard;
pools[4] = [...pools[4], ...spill];
const pick = (arr: R[], n: number) => {
  arr.sort((a, b) => a.s - b.s);
  if (arr.length <= n) return arr;
  return Array.from({ length: n }, (_, k) => arr[Math.floor((k * arr.length) / n)]);
};
const daily: R[] = [];
for (let l = 1; l <= 5; l++) {
  const all = pick(pools[l], REG + DAILY[l]);
  const d: R[] = [], reg: R[] = [];
  const step = DAILY[l] ? all.length / DAILY[l] : Infinity;
  all.forEach((r, k) => (DAILY[l] && Math.floor(k / step) !== Math.floor((k - 1) / step) && d.length < DAILY[l] ? d : reg).push(r));
  reg.sort((a, b) => a.s - b.s);
  // shuffle daily deterministically so weekly difficulty varies
  d.sort((a, b) => (parseInt(a.v.slice(0, 9)) % 97) - (parseInt(b.v.slice(0, 9)) % 97));
  daily.push(...d);
  writeFileSync(`src/data/L${l}.json`, JSON.stringify(reg));
  console.log('L' + l, 'pool', pools[l].length, 'reg', reg.length, 'daily', d.length, 'score', reg[0]?.s, '→', reg[reg.length - 1]?.s);
}
writeFileSync('src/data/daily.json', JSON.stringify(daily));
