// Renders link-preview images (public/og/og-<lang>.png, 1200x630) from the running preview build.
// Usage: npm run build && npx vite preview --port 4173 & node scripts/og.cjs
const { chromium } = require('playwright');
const path = require('path');
const MARK = require('fs').readFileSync(path.join(__dirname, '..', 'public', 'favicon.svg'), 'utf8');
const OUT = path.join(__dirname, '..', 'public', 'og');
const COPY = {
  en: ['Killer Sudoku', 'Hints that teach the technique,\nnot just the answer', 'Daily puzzle · Endless puzzles · Free'],
  ko: ['킬러 스도쿠', '답 대신 풀이법을\n알려 주는 힌트', '오늘의 퍼즐 · 무한 퍼즐 · 무료'],
  ja: ['キラーナンプレ', '答えではなく\n解き方を教えるヒント', '今日のパズル · 無限パズル · 無料'],
  de: ['Killer-Sudoku', 'Tipps, die den Lösungsweg\nerklären', 'Tagesrätsel · Endlos-Rätsel · Kostenlos'],
  fr: ['Sudoku killer', 'Des indices qui expliquent\nla technique', 'Grille du jour · Grilles infinies · Gratuit'],
  es: ['Sudoku killer', 'Pistas que enseñan\nla técnica', 'Puzle diario · Puzles infinitos · Gratis'],
};
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'en-US' });
  await ctx.addInitScript(() => localStorage.setItem('hap.v1.tut', JSON.stringify({ onboarding: 1, game: 1, hint: 1, daily: 1, favorites: 1, endless: 1, install: 1 })));
  const pg = await ctx.newPage();
  await pg.goto('http://localhost:4173/');
  // a game in progress with a hint on screen: shows what the app is about
  await pg.locator('.lv-text').nth(0).click(); // Starter: hints are free
  await pg.waitForSelector('.play .board');
  for (let applied = 0, i = 0; applied < 18 && i < 60; i++) {
    if (await pg.locator('.hint .btn.primary').count()) { await pg.click('.hint .btn.primary'); applied++; }
    else await pg.click('[data-tour=hint]');
    await pg.waitForTimeout(80);
  }
  if (!(await pg.locator('.hint').count())) await pg.click('[data-tour=hint]');
  await pg.waitForTimeout(600);
  const board = (await pg.locator('.play .board-box').screenshot({ type: 'png' })).toString('base64');
  const card = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [lang, [name, line, sub]] of Object.entries(COPY)) {
    await card.setContent(`<!doctype html><html lang="${lang}"><head>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@500;600&family=Noto+Sans+JP:wght@500;600&family=Outfit:wght@500;600&display=swap" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#f7f5f1;font-family:Outfit,'IBM Plex Sans KR','Noto Sans JP',sans-serif;color:#2a2d35;display:flex;align-items:center;gap:56px;padding:0 64px}
.t{flex:1;display:flex;flex-direction:column;gap:22px}
.brand{display:flex;align-items:center;gap:14px;font-weight:600;font-size:30px;color:#2a2d35}
.brand svg{width:52px;height:52px}
h1{font-size:68px;font-weight:600;letter-spacing:-.01em;line-height:1.05}
p{font-size:36px;line-height:1.3;white-space:pre-line;font-weight:500}
small{font-size:24px;color:#666a75;font-weight:500}
img{width:500px;height:500px;border-radius:22px;box-shadow:0 18px 50px rgb(40 36 30/.16)}
</style></head><body><div class="t"><div class="brand">${MARK}HAP</div><h1>${name}</h1><p>${line}</p><small>${sub}</small></div>
<img src="data:image/png;base64,${board}"></body></html>`);
    await card.evaluate(() => document.fonts.ready);
    await card.waitForTimeout(300);
    await card.screenshot({ path: path.join(OUT, `og-${lang}.png`) });
    console.log('og', lang);
  }
  await b.close();
})();
