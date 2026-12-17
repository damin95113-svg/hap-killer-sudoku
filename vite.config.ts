import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };
import { LANGS, landingPage, robots, sitemap } from './site/landing.ts';
import { TECHS, guideIndex, guidePaths, techniquePage } from './site/guide.ts';

/** Landing pages per language, robots.txt, sitemap.xml and absolute link-preview tags. */
function site(url: string): Plugin {
  return {
    name: 'hap-site',
    transformIndexHtml(html) {
      const og = url ? `${url}og/og-en.png` : './og/og-en.png';
      const tags = [
        `<meta property="og:image" content="${og}" />`,
        '<meta property="og:image:width" content="1200" />',
        '<meta property="og:image:height" content="630" />',
        '<meta name="twitter:card" content="summary_large_image" />',
        url ? `<meta property="og:url" content="${url}" />` : '',
        url ? `<link rel="canonical" href="${url}" />` : '',
        ...LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${url ? url : './'}${l}/" />`),
      ].filter(Boolean);
      return html.replace('</head>', `    ${tags.join('\n    ')}\n  </head>`);
    },
    generateBundle() {
      for (const l of LANGS) {
        this.emitFile({ type: 'asset', fileName: `${l}/index.html`, source: landingPage(l, url) });
        this.emitFile({ type: 'asset', fileName: `${l}/guide/index.html`, source: guideIndex(l, url) });
        for (const t of TECHS) this.emitFile({ type: 'asset', fileName: `${l}/guide/${t.slug}/index.html`, source: techniquePage(l, t.slug, url) });
      }
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots(url) });
      if (url) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(url, guidePaths()) });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const url = (env.VITE_SITE_URL || '').trim().replace(/\/?$/, '/').replace(/^\/$/, '');
  return {
    base: './',
    plugins: [react(), site(url)],
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
    build: { target: 'es2020' },
  };
});
