// Print one rendered hint per technique in a language, and check every language renders every step.
// usage: npx tsx scripts/sample-text.ts [lang] [tech...]
import { readFileSync } from 'node:fs';
import { decode } from '../src/data/bank';
import { logicSolve } from '../src/engine/logic';
import { en } from '../src/i18n/hints/en';
import { ko } from '../src/i18n/hints/ko';
import { ja } from '../src/i18n/hints/ja';
import { de } from '../src/i18n/hints/de';
import { fr } from '../src/i18n/hints/fr';
import { es } from '../src/i18n/hints/es';
const ALL = { en, ko, ja, de, fr, es };
const lang = (process.argv[2] ?? 'en') as keyof typeof ALL;
const want = new Set(process.argv.slice(3));
const seen = new Set<string>();
let rendered = 0;
for (const f of ['L1', 'L2', 'L3', 'L4', 'L5']) {
  const list = JSON.parse(readFileSync(`src/data/${f}.json`, 'utf8'));
  for (const r of list.slice(0, 15)) {
    const p = decode('x', r);
    for (const s of logicSolve(p.cages).steps) {
      for (const L of Object.values(ALL)) {
        const out = L.render(s);
        if (!out || !out.title || !out.nudge || !out.detail || /undefined|NaN|\[object/.test(out.detail + out.nudge)) throw new Error(`bad render ${s.tech}: ${JSON.stringify(out)}`);
        rendered++;
      }
      if (seen.has(s.tech) || (want.size && !want.has(s.tech))) continue;
      seen.add(s.tech);
      const o = ALL[lang].render(s);
      console.log(`[${s.tech}] ${o.title}\n  L1: ${o.nudge}\n  L2: ${o.detail}\n`);
    }
  }
}
console.log(`ok: ${rendered} renders across ${Object.keys(ALL).length} languages, ${seen.size} techniques`);
