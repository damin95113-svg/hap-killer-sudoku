// Static, crawlable landing pages (one per language) plus robots.txt and sitemap.xml.
// Built by the vite plugin in vite.config.ts; the game itself stays a single-page app at the site root.

export const LANGS = ['en', 'ko', 'ja', 'de', 'fr', 'es'] as const;
type L = (typeof LANGS)[number];

interface Copy {
  title: string; desc: string; h1: string; lead: string;
  play: string; daily: string;
  rulesTitle: string; rules: string[];
  featTitle: string; feats: [string, string][];
  faqTitle: string; faq: [string, string][];
  langName: string; privacy: string; terms: string; guideLink: string;
}

const C: Record<L, Copy> = {
  en: {
    title: 'HAP · Free Killer Sudoku with hints that teach',
    desc: 'Play killer sudoku free in your browser. Step-by-step hints explain the 45 rule, cage combinations and every other technique. Daily puzzle, five levels, endless shareable puzzles.',
    h1: 'Killer Sudoku with hints that teach',
    lead: 'HAP is a free killer sudoku. When you are stuck, the hint shows why a digit goes there, one logical step at a time, instead of just filling it in.',
    play: 'Play now', daily: "Today's puzzle",
    rulesTitle: 'How to play killer sudoku',
    rules: [
      'Fill every row, column and 3×3 box with 1 to 9, each digit once.',
      'There are no starting digits. Dashed cages show a sum instead.',
      'The digits in a cage add up to its sum and never repeat inside the cage.',
    ],
    featTitle: 'What makes HAP different',
    feats: [
      ['Hints that explain', 'Cage combinations, the 45 rule (innies and outies), hidden pairs, X-wing and more: 19 techniques, shown step by step.'],
      ['Fair puzzles', 'Every puzzle has one solution you can reach by logic alone. Difficulty follows the hardest technique needed.'],
      ['Daily and endless', 'A new daily puzzle, five levels from Starter to Hardcore, and endless puzzles you can share with a code.'],
      ['No sign-up', 'Runs in the browser and works offline. Install it to your home screen if you like.'],
    ],
    faqTitle: 'Questions',
    faq: [
      ['Is it free?', 'Yes. Basic hints are free, and you get free detailed explanations every day.'],
      ['I have never played killer sudoku.', 'Start with the Starter level. Its hints are fully free and the guide explains each technique with an example.'],
      ['Which languages?', 'English, Korean, Japanese, German, French and Spanish.'],
    ],
    langName: 'English', privacy: 'Privacy', terms: 'Terms', guideLink: 'All solving techniques, explained →',
  },
  ko: {
    title: '합 · 풀이법을 알려 주는 무료 킬러 스도쿠',
    desc: '브라우저에서 바로 하는 무료 킬러 스도쿠. 45 규칙, 케이지 조합 등 풀이 기법을 단계별로 설명하는 힌트, 오늘의 퍼즐, 5단계 난이도, 코드로 공유하는 무한 퍼즐.',
    h1: '풀이법을 알려 주는 킬러 스도쿠',
    lead: '합은 무료 킬러 스도쿠예요. 막혔을 때 힌트가 숫자를 그냥 채워 주지 않고, 왜 그 숫자가 들어가는지 한 단계씩 논리로 보여 줘요.',
    play: '바로 플레이', daily: '오늘의 퍼즐',
    rulesTitle: '킬러 스도쿠 규칙',
    rules: [
      '모든 행, 열, 3×3 박스에 1부터 9까지 한 번씩 넣어요.',
      '처음부터 놓인 숫자가 없어요. 대신 점선 케이지에 합이 적혀 있어요.',
      '케이지 안 숫자의 합은 적힌 합과 같고, 케이지 안에서 같은 숫자는 쓸 수 없어요.',
    ],
    featTitle: '합이 다른 점',
    feats: [
      ['설명해 주는 힌트', '케이지 조합, 45 규칙(안쪽·바깥쪽 칸), 숨은 쌍, X-Wing 등 19가지 기법을 단계별로 보여 줘요.'],
      ['공정한 퍼즐', '모든 퍼즐은 논리만으로 풀리고 답이 하나예요. 난이도는 필요한 가장 어려운 기법으로 정해요.'],
      ['오늘의 퍼즐과 무한 퍼즐', '매일 새 퍼즐, 입문부터 하드코어까지 5단계, 친구에게 코드로 보내는 무한 퍼즐.'],
      ['가입 없이', '브라우저에서 바로 하고 오프라인에서도 돼요. 원하면 홈 화면에 설치할 수 있어요.'],
    ],
    faqTitle: '자주 묻는 질문',
    faq: [
      ['무료인가요?', '네. 기본 힌트는 무료이고, 자세한 설명도 매일 무료로 몇 번 볼 수 있어요.'],
      ['킬러 스도쿠가 처음이에요.', '입문 단계부터 시작해 보세요. 입문 힌트는 모두 무료이고, 가이드가 기법마다 예시로 설명해요.'],
      ['어떤 언어를 지원하나요?', '한국어, 영어, 일본어, 독일어, 프랑스어, 스페인어예요.'],
    ],
    langName: '한국어', privacy: '개인정보처리방침', terms: '이용약관', guideLink: '풀이 기법 전체 보기 →',
  },
  ja: {
    title: 'HAP · 解き方を教えてくれる無料キラーナンプレ（キラー数独）',
    desc: 'ブラウザですぐ遊べる無料のキラーナンプレ。45の法則やケージの組み合わせなど、解き方を一歩ずつ説明するヒント。今日のパズル、5段階の難易度、コードで共有できる無限パズル。',
    h1: '解き方を教えてくれるキラーナンプレ',
    lead: 'HAPは無料のキラーナンプレ（キラー数独）です。行き詰まったとき、ヒントは答えを埋めるだけでなく、なぜその数字になるのかを一歩ずつ説明します。',
    play: '今すぐ遊ぶ', daily: '今日のパズル',
    rulesTitle: 'キラーナンプレのルール',
    rules: [
      '各行・各列・各3×3ブロックに1〜9を1回ずつ入れます。',
      '最初から置かれた数字はありません。代わりに点線のケージに合計が書かれています。',
      'ケージ内の数字の合計は書かれた数と等しく、ケージ内で同じ数字は使えません。',
    ],
    featTitle: 'HAPの特徴',
    feats: [
      ['説明してくれるヒント', 'ケージの組み合わせ、45の法則、隠れペア、X-Wingなど19のテクニックを一歩ずつ表示します。'],
      ['フェアなパズル', 'すべてのパズルは論理だけで解け、答えは一つ。難易度は必要な最も難しいテクニックで決まります。'],
      ['毎日と無限', '毎日の新しいパズル、入門からハードコアまで5段階、コードで友達に送れる無限パズル。'],
      ['登録不要', 'ブラウザですぐ遊べ、オフラインでも動きます。ホーム画面に追加もできます。'],
    ],
    faqTitle: 'よくある質問',
    faq: [
      ['無料ですか？', 'はい。基本のヒントは無料で、詳しい説明も毎日数回無料で見られます。'],
      ['キラーナンプレは初めてです。', '入門レベルから始めてください。入門のヒントはすべて無料で、ガイドが各テクニックを例で説明します。'],
      ['対応言語は？', '日本語、英語、韓国語、ドイツ語、フランス語、スペイン語です。'],
    ],
    langName: '日本語', privacy: 'プライバシー', terms: '利用規約', guideLink: '解き方・テクニックをすべて見る →',
  },
  de: {
    title: 'HAP · Kostenloses Killer-Sudoku mit Tipps, die erklären',
    desc: 'Killer-Sudoku kostenlos im Browser. Schritt-für-Schritt-Tipps erklären die 45er-Regel, Käfigkombinationen und jede andere Technik. Tagesrätsel, fünf Stufen, endlose teilbare Rätsel.',
    h1: 'Killer-Sudoku mit Tipps, die erklären',
    lead: 'HAP ist ein kostenloses Killer-Sudoku. Wenn du feststeckst, zeigt der Tipp Schritt für Schritt, warum eine Ziffer dorthin gehört, statt sie einfach einzutragen.',
    play: 'Jetzt spielen', daily: 'Tagesrätsel',
    rulesTitle: 'So spielst du Killer-Sudoku',
    rules: [
      'Jede Zeile, Spalte und jeder 3×3-Block enthält die Ziffern 1 bis 9 genau einmal.',
      'Es gibt keine Startziffern. Gestrichelte Käfige zeigen stattdessen eine Summe.',
      'Die Ziffern eines Käfigs ergeben seine Summe und wiederholen sich darin nicht.',
    ],
    featTitle: 'Was HAP anders macht',
    feats: [
      ['Tipps, die erklären', 'Käfigkombinationen, die 45er-Regel, versteckte Paare, X-Wing und mehr: 19 Techniken, Schritt für Schritt.'],
      ['Faire Rätsel', 'Jedes Rätsel hat genau eine Lösung, die nur mit Logik erreichbar ist.'],
      ['Täglich und endlos', 'Ein neues Tagesrätsel, fünf Stufen und endlose Rätsel, die du per Code teilen kannst.'],
      ['Ohne Anmeldung', 'Läuft im Browser und offline. Auf Wunsch auf dem Startbildschirm installierbar.'],
    ],
    faqTitle: 'Fragen',
    faq: [
      ['Ist es kostenlos?', 'Ja. Einfache Tipps sind kostenlos, ausführliche Erklärungen gibt es täglich mehrmals gratis.'],
      ['Ich kenne Killer-Sudoku noch nicht.', 'Fang mit der Stufe „Einstieg“ an. Dort sind alle Tipps kostenlos.'],
    ],
    langName: 'Deutsch', privacy: 'Datenschutz', terms: 'Nutzungsbedingungen', guideLink: 'Alle Lösungstechniken erklärt →',
  },
  fr: {
    title: 'HAP · Sudoku killer gratuit avec des indices qui expliquent',
    desc: 'Jouez au sudoku killer gratuitement dans votre navigateur. Des indices pas à pas expliquent la règle du 45, les combinaisons de cages et toutes les techniques. Grille du jour, cinq niveaux, grilles infinies à partager.',
    h1: 'Le sudoku killer qui vous apprend à le résoudre',
    lead: 'HAP est un sudoku killer gratuit. Quand vous bloquez, l’indice montre pourquoi un chiffre va à cet endroit, étape par étape, au lieu de simplement le remplir.',
    play: 'Jouer', daily: 'Grille du jour',
    rulesTitle: 'Règles du sudoku killer',
    rules: [
      'Chaque ligne, colonne et bloc 3×3 contient les chiffres de 1 à 9 une seule fois.',
      'Aucun chiffre n’est donné au départ. Les cages en pointillés indiquent une somme.',
      'Les chiffres d’une cage font sa somme et ne s’y répètent pas.',
    ],
    featTitle: 'Ce qui rend HAP différent',
    feats: [
      ['Des indices qui expliquent', 'Combinaisons de cages, règle du 45, paires cachées, X-Wing… 19 techniques, étape par étape.'],
      ['Des grilles justes', 'Chaque grille a une seule solution, atteignable par la logique seule.'],
      ['Quotidien et infini', 'Une grille du jour, cinq niveaux et des grilles infinies à partager avec un code.'],
      ['Sans inscription', 'Fonctionne dans le navigateur, même hors ligne.'],
    ],
    faqTitle: 'Questions',
    faq: [
      ['C’est gratuit ?', 'Oui. Les indices simples sont gratuits et des explications détaillées sont offertes chaque jour.'],
      ['Je débute au sudoku killer.', 'Commencez par le niveau Initiation : tous ses indices sont gratuits.'],
    ],
    langName: 'Français', privacy: 'Confidentialité', terms: 'Conditions', guideLink: 'Toutes les techniques expliquées →',
  },
  es: {
    title: 'HAP · Sudoku killer gratis con pistas que enseñan',
    desc: 'Juega al sudoku killer gratis en tu navegador. Pistas paso a paso que explican la regla del 45, las combinaciones de jaulas y todas las técnicas. Puzle diario, cinco niveles y puzles infinitos para compartir.',
    h1: 'Sudoku killer con pistas que enseñan',
    lead: 'HAP es un sudoku killer gratuito. Cuando te atascas, la pista muestra por qué va ese número, paso a paso, en lugar de rellenarlo sin más.',
    play: 'Jugar ahora', daily: 'Puzle de hoy',
    rulesTitle: 'Cómo se juega al sudoku killer',
    rules: [
      'Cada fila, columna y caja de 3×3 lleva los números del 1 al 9 una sola vez.',
      'No hay números iniciales. Las jaulas punteadas muestran una suma.',
      'Los números de una jaula suman su total y no se repiten dentro de ella.',
    ],
    featTitle: 'Qué hace diferente a HAP',
    feats: [
      ['Pistas que explican', 'Combinaciones de jaulas, regla del 45, parejas ocultas, X-Wing y más: 19 técnicas, paso a paso.'],
      ['Puzles justos', 'Cada puzle tiene una única solución a la que se llega solo con lógica.'],
      ['Diario e infinito', 'Un puzle nuevo cada día, cinco niveles y puzles infinitos para compartir con un código.'],
      ['Sin registro', 'Funciona en el navegador, también sin conexión.'],
    ],
    faqTitle: 'Preguntas',
    faq: [
      ['¿Es gratis?', 'Sí. Las pistas básicas son gratis y cada día tienes explicaciones detalladas gratuitas.'],
      ['Nunca he jugado al sudoku killer.', 'Empieza por el nivel Inicio: todas sus pistas son gratis.'],
    ],
    langName: 'Español', privacy: 'Privacidad', terms: 'Términos', guideLink: 'Todas las técnicas explicadas →',
  },
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Absolute when the site URL is known (link previews need it), relative otherwise. */
const abs = (site: string, p: string, rel: string) => (site ? site + p : rel);

export function landingPage(lang: L, site: string): string {
  const c = C[lang];
  const alt = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(site, `${l}/`, `../${l}/`)}">`).join('\n');
  const others = LANGS.filter((l) => l !== lang).map((l) => `<a href="../${l}/" hreflang="${l}">${C[l].langName}</a>`).join(' · ');
  const faqLd = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: c.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  });
  const appLd = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'VideoGame', name: 'HAP', alternateName: c.h1, description: c.desc,
    genre: 'Puzzle', gamePlatform: 'Web browser', inLanguage: LANGS, isAccessibleForFree: true,
    url: site || undefined, image: site ? `${site}og/og-${lang}.png` : undefined,
  });
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.title)}</title>
<meta name="description" content="${esc(c.desc)}">
${site ? `<link rel="canonical" href="${site}${lang}/">` : ''}
${alt}
<link rel="alternate" hreflang="x-default" href="${abs(site, '', '../')}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(c.title)}">
<meta property="og:description" content="${esc(c.desc)}">
<meta property="og:image" content="${abs(site, `og/og-${lang}.png`, `../og/og-${lang}.png`)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
${site ? `<meta property="og:url" content="${site}${lang}/">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f7f5f1">
<link rel="icon" type="image/svg+xml" href="../favicon.svg">
<script type="application/ld+json">${appLd}</script>
<script type="application/ld+json">${faqLd}</script>
<style>
:root{--bg:#f7f5f1;--ink:#2a2d35;--muted:#666a75;--line:#dedad2;--accent:#4563c4;--card:#fdfcfa}
@media (prefers-color-scheme:dark){:root{--bg:#15171c;--ink:#dfe2e8;--muted:#989eab;--line:#30343d;--accent:#8ea3ea;--card:#1d2026}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 system-ui,-apple-system,'Segoe UI','Apple SD Gothic Neo','Hiragino Sans',sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:760px;margin:0 auto;padding:28px 20px 48px}
header{display:flex;align-items:center;gap:10px;font-weight:600}header img{width:32px;height:32px}
h1{font-size:clamp(28px,6vw,42px);line-height:1.2;margin:28px 0 12px;font-weight:600}
h2{font-size:22px;margin:40px 0 12px;font-weight:600}
.lead{font-size:18px;color:var(--muted);margin:0 0 22px}
.cta{display:flex;gap:10px;flex-wrap:wrap}
.cta a{display:inline-block;padding:13px 22px;border-radius:14px;text-decoration:none;font-weight:600}
.cta .p{background:var(--accent);color:var(--bg)}.cta .s{border:1px solid var(--line);color:var(--ink);background:var(--card)}
.shot{display:block;width:100%;height:auto;border-radius:18px;margin:28px 0 0;border:1px solid var(--line)}
ol,ul{padding-left:22px}li{margin:6px 0}
.f{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;list-style:none;padding:0}
.f li{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin:0}
.f b{display:block;margin-bottom:4px}
dt{font-weight:600;margin-top:14px}dd{margin:4px 0 0;color:var(--muted)}
footer{margin-top:48px;padding-top:18px;border-top:1px solid var(--line);color:var(--muted);font-size:14px}
footer a{color:var(--muted)}
</style>
</head>
<body><main>
<header><img src="../favicon.svg" alt="" width="32" height="32">HAP</header>
<h1>${esc(c.h1)}</h1>
<p class="lead">${esc(c.lead)}</p>
<p class="cta"><a class="p" href="../?lang=${lang}&ref=landing-${lang}">${esc(c.play)}</a><a class="s" href="../?lang=${lang}&ref=landing-${lang}#daily">${esc(c.daily)}</a></p>
<img class="shot" src="../og/og-${lang}.png" alt="${esc(c.h1)}" width="1200" height="630" loading="lazy">
<h2>${esc(c.rulesTitle)}</h2>
<ol>${c.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>
<h2>${esc(c.featTitle)}</h2>
<ul class="f">${c.feats.map(([t, d]) => `<li><b>${esc(t)}</b>${esc(d)}</li>`).join('')}</ul>
<p><a href="guide/">${esc(c.guideLink)}</a></p>
<h2>${esc(c.faqTitle)}</h2>
<dl>${c.faq.map(([q, a]) => `<dt>${esc(q)}</dt><dd>${esc(a)}</dd>`).join('')}</dl>
<p class="cta"><a class="p" href="../?lang=${lang}&ref=landing-${lang}">${esc(c.play)}</a></p>
<footer>${others}<br><a href="../privacy.html">${esc(c.privacy)}</a> · <a href="../terms.html">${esc(c.terms)}</a></footer>
</main></body></html>
`;
}

export function robots(site: string): string {
  return `User-agent: *\nAllow: /\nDisallow: /stats/\n${site ? `Sitemap: ${site}sitemap.xml\n` : ''}`;
}

export function sitemap(site: string, extra: string[] = []): string {
  const urls = ['', ...LANGS.map((l) => `${l}/`)];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map((u) => `  <url><loc>${site}${u}</loc>${u ? LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${site}${l}/"/>`).join('') : ''}</url>`).join('\n')}
${extra.map((u) => `  <url><loc>${site}${u}</loc></url>`).join('\n')}
</urlset>
`;
}
