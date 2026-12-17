// Static, indexable page per solving technique (/<lang>/guide/<slug>/) plus a guide index per language,
// built from the in-app strategy guide text so both always say the same thing.
import en from '../src/i18n/ui/en.ts';
import ko from '../src/i18n/ui/ko.ts';
import ja from '../src/i18n/ui/ja.ts';
import de from '../src/i18n/ui/de.ts';
import fr from '../src/i18n/ui/fr.ts';
import es from '../src/i18n/ui/es.ts';
import type { Dict } from '../src/i18n/ui/en.ts';
import { LANGS } from './landing.ts';

type L = (typeof LANGS)[number];
const D: Record<L, Dict> = { en, ko, ja, de, fr, es };

/** Search-friendly name of the game per language. */
const GAME: Record<L, string> = { en: 'Killer Sudoku', ko: '킬러 스도쿠', ja: 'キラーナンプレ', de: 'Killer-Sudoku', fr: 'Sudoku killer', es: 'Sudoku killer' };
const UI: Record<L, { guide: string; intro: string; try: (lvl: string) => string; all: string; play: string; level: string }> = {
  en: { guide: 'Killer Sudoku strategy guide', intro: 'Every technique HAP’s hints use, from the first cage to X-Wing. Each one links to a puzzle where you will need it.', try: (l) => `Try a ${l} puzzle`, all: 'All techniques', play: 'Play HAP free', level: 'Level' },
  ko: { guide: '킬러 스도쿠 풀이 기법 모음', intro: '합의 힌트가 쓰는 모든 기법을 첫 케이지부터 X-Wing까지 정리했어요. 기법마다 그 기법이 필요한 퍼즐로 바로 갈 수 있어요.', try: (l) => `${l} 퍼즐로 연습하기`, all: '모든 기법', play: '합 무료로 플레이', level: '난이도' },
  ja: { guide: 'キラーナンプレ 解き方・テクニック集', intro: 'HAPのヒントが使うすべてのテクニックを、最初のケージからX-Wingまでまとめました。各テクニックから、それが必要なパズルに進めます。', try: (l) => `${l}のパズルで練習`, all: 'すべてのテクニック', play: 'HAPを無料で遊ぶ', level: '難易度' },
  de: { guide: 'Killer-Sudoku Lösungstechniken', intro: 'Alle Techniken, die die Tipps von HAP verwenden, vom ersten Käfig bis X-Wing. Jede führt zu einem Rätsel, in dem du sie brauchst.', try: (l) => `Mit einem Rätsel der Stufe ${l} üben`, all: 'Alle Techniken', play: 'HAP kostenlos spielen', level: 'Stufe' },
  fr: { guide: 'Techniques du sudoku killer', intro: 'Toutes les techniques utilisées par les indices de HAP, de la première cage au X-Wing. Chacune mène à une grille où vous en aurez besoin.', try: (l) => `S’entraîner sur une grille ${l}`, all: 'Toutes les techniques', play: 'Jouer à HAP gratuitement', level: 'Niveau' },
  es: { guide: 'Técnicas del sudoku killer', intro: 'Todas las técnicas que usan las pistas de HAP, de la primera jaula al X-Wing. Cada una lleva a un puzle donde la necesitarás.', try: (l) => `Practica con un puzle ${l}`, all: 'Todas las técnicas', play: 'Juega a HAP gratis', level: 'Nivel' },
};
/** Guide tier → level of the puzzle the page suggests. */
const TIER_LEVEL = [1, 2, 3, 4, 5];

const slugify = (s: string) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Slugs come from the English names so every language shares the same URL shape. */
export const TECHS: { slug: string; tier: number; idx: number }[] = en.guide.sections.flatMap((sec, tier) =>
  sec.map((t, idx) => ({ slug: slugify(t.name), tier, idx })));

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const STYLE = `:root{--bg:#f7f5f1;--ink:#2a2d35;--muted:#666a75;--line:#dedad2;--accent:#4563c4;--card:#fdfcfa;--soft:#e3e8f7}
@media (prefers-color-scheme:dark){:root{--bg:#15171c;--ink:#dfe2e8;--muted:#989eab;--line:#30343d;--accent:#8ea3ea;--card:#1d2026;--soft:#232b47}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 system-ui,-apple-system,'Segoe UI','Apple SD Gothic Neo','Hiragino Sans',sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:720px;margin:0 auto;padding:24px 20px 48px}a{color:var(--accent)}
header{display:flex;align-items:center;gap:10px;font-weight:600}header img{width:30px;height:30px}header a{color:inherit;text-decoration:none;display:flex;gap:10px;align-items:center}
nav.crumb{margin-top:18px;font-size:14px;color:var(--muted)}nav.crumb a{color:var(--muted)}
h1{font-size:clamp(26px,5.5vw,38px);line-height:1.25;margin:10px 0 8px;font-weight:600}
.tier{display:inline-block;font-size:13px;font-weight:600;color:var(--accent);background:var(--soft);padding:3px 10px;border-radius:999px}
.body{font-size:18px}.ex{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;font-size:16px}
.cta{display:flex;gap:10px;flex-wrap:wrap;margin:26px 0}.cta a{padding:12px 20px;border-radius:14px;text-decoration:none;font-weight:600}
.cta .p{background:var(--accent);color:var(--bg)}.cta .s{border:1px solid var(--line);color:var(--ink);background:var(--card)}
ul.t{list-style:none;padding:0;display:grid;gap:8px}ul.t li a{display:block;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 16px;text-decoration:none;color:var(--ink)}
ul.t small{display:block;color:var(--muted);font-size:14px}h2{font-size:20px;margin:28px 0 10px;font-weight:600}
footer{margin-top:40px;padding-top:16px;border-top:1px solid var(--line);color:var(--muted);font-size:14px}footer a{color:var(--muted)}`;

function head(lang: L, site: string, path: string, title: string, desc: string, alt: (l: L) => string, R: string) {
  const abs = (p: string) => (site ? site + p : '');
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${site ? `<link rel="canonical" href="${abs(path)}">` : ''}
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${site ? abs(alt(l)) : R + alt(l)}">`).join('')}
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${site ? abs(`og/og-${lang}.png`) : `${R}og/og-${lang}.png`}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="${R}favicon.svg"><style>${STYLE}</style></head>`;
}

export function techniquePage(lang: L, slug: string, site: string): string {
  const d = D[lang];
  const t = TECHS.find((x) => x.slug === slug)!;
  const item = d.guide.sections[t.tier][t.idx];
  const lvl = TIER_LEVEL[t.tier];
  const path = `${lang}/guide/${slug}/`;
  const R = '../../../';
  const title = `${item.name} · ${GAME[lang]} | HAP`;
  const desc = item.body.length > 155 ? item.body.slice(0, 152) + '…' : item.body;
  const siblings = TECHS.filter((x) => x.slug !== slug && Math.abs(x.tier - t.tier) <= 1).slice(0, 6);
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: item.name, about: GAME[lang], inLanguage: lang, description: desc, ...(site ? { url: site + path } : {}) });
  return `${head(lang, site, path, title, desc, (l) => `${l}/guide/${slug}/`, R)}
<body><main>
<header><a href="${R}${lang}/"><img src="${R}favicon.svg" alt="" width="30" height="30">HAP</a></header>
<nav class="crumb"><a href="${R}${lang}/">${esc(GAME[lang])}</a> › <a href="${R}${lang}/guide/">${esc(UI[lang].guide)}</a></nav>
<h1>${esc(item.name)}</h1>
<span class="tier">${esc(d.guide.tiers[t.tier])} · ${esc(UI[lang].level)} ${esc(d.levels[lvl])}</span>
<p class="body">${esc(item.body)}</p>
${item.ex ? `<p class="ex">${esc(item.ex)}</p>` : ''}
<p class="cta"><a class="p" href="${R}?lang=${lang}&ref=guide-${slug}#play-${lvl}">${esc(UI[lang].try(d.levels[lvl]))}</a><a class="s" href="${R}${lang}/guide/">${esc(UI[lang].all)}</a></p>
<h2>${esc(UI[lang].all)}</h2>
<ul class="t">${siblings.map((s) => { const it = d.guide.sections[s.tier][s.idx]; return `<li><a href="${R}${lang}/guide/${s.slug}/">${esc(it.name)}<small>${esc(d.guide.tiers[s.tier])}</small></a></li>`; }).join('')}</ul>
<footer>${LANGS.filter((l) => l !== lang).map((l) => `<a href="${R}${l}/guide/${slug}/" hreflang="${l}">${l.toUpperCase()}</a>`).join(' · ')}</footer>
<script type="application/ld+json">${ld}</script>
</main></body></html>
`;
}

export function guideIndex(lang: L, site: string): string {
  const d = D[lang];
  const path = `${lang}/guide/`;
  const R = '../../';
  const title = `${UI[lang].guide} | HAP`;
  return `${head(lang, site, path, title, UI[lang].intro, (l) => `${l}/guide/`, R)}
<body><main>
<header><a href="${R}${lang}/"><img src="${R}favicon.svg" alt="" width="30" height="30">HAP</a></header>
<h1>${esc(UI[lang].guide)}</h1>
<p class="body">${esc(UI[lang].intro)}</p>
${d.guide.sections.map((sec, tier) => `<h2>${esc(d.guide.tiers[tier])}</h2><ul class="t">${sec.map((it, idx) => {
    const slug = TECHS.find((x) => x.tier === tier && x.idx === idx)!.slug;
    return `<li><a href="${R}${lang}/guide/${slug}/">${esc(it.name)}<small>${esc(it.body.length > 90 ? it.body.slice(0, 88) + '…' : it.body)}</small></a></li>`;
  }).join('')}</ul>`).join('\n')}
<p class="cta"><a class="p" href="${R}?lang=${lang}&ref=guide">${esc(UI[lang].play)}</a></p>
<footer>${LANGS.filter((l) => l !== lang).map((l) => `<a href="${R}${l}/guide/" hreflang="${l}">${l.toUpperCase()}</a>`).join(' · ')}</footer>
</main></body></html>
`;
}

export function guidePaths(): string[] {
  return LANGS.flatMap((l) => [`${l}/guide/`, ...TECHS.map((t) => `${l}/guide/${t.slug}/`)]);
}
