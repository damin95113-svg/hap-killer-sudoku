import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };
import { LANGS, landingPage, robots, sitemap } from './site/landing.ts';
import { TECHS, guideIndex, guidePaths, techniquePage } from './site/guide.ts';
import { statsPage } from './site/stats.ts';
import { trackScript, withTrack } from './site/track.ts';

/** Landing pages per language, robots.txt, sitemap.xml and absolute link-preview tags. */
function site(url: string, sbUrl: string, sbKey: string): Plugin {
  const tr = trackScript(sbUrl, sbKey);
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
        this.emitFile({ type: 'asset', fileName: `${l}/index.html`, source: withTrack(landingPage(l, url), tr) });
        this.emitFile({ type: 'asset', fileName: `${l}/guide/index.html`, source: withTrack(guideIndex(l, url), tr) });
        for (const t of TECHS) this.emitFile({ type: 'asset', fileName: `${l}/guide/${t.slug}/index.html`, source: withTrack(techniquePage(l, t.slug, url), tr) });
      }
      // the owner's traffic page (password set on first visit)
      this.emitFile({ type: 'asset', fileName: 'stats/index.html', source: statsPage(sbUrl, sbKey) });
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
    plugins: [react(), site(url, (env.VITE_SUPABASE_URL || '').trim(), (env.VITE_SUPABASE_ANON_KEY || '').trim())],
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
    build: { target: 'es2020' },
  };
});
