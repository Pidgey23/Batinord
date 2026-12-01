import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import handlebars from 'vite-plugin-handlebars';
import { site, pages } from './site.config.js';

const BASE = '/Batinord/';

export default defineConfig({
  base: BASE,
  plugins: [
    handlebars({
      partialDirectory: resolve(import.meta.dirname, 'partials'),
      context(pagePath) {
        const page = pages[pagePath] ?? {};
        return {
          base: BASE,
          site,
          page,
          estActif: Object.fromEntries([page.actif].filter(Boolean).map((k) => [k, true])),
        };
      },
      helpers: {
        egal: (a, b) => a === b,
        classeSi: (base, cond, extra) => (cond === true ? `${base} ${extra}` : base),
        avisPour: (type) => site.avisCourts[typeof type === 'string' ? type : ''] ?? site.avisCourts.defaut,
        anneesDepuis: (annee) => new Date().getFullYear() - annee,
        options: (texte) => texte.split('|').map((o) => {
          const [v, ...l] = o.split(':');
          return { v, l: l.join(':') };
        }),
      },
    }),
    {
      name: 'sitemap',
      apply: 'build',
      generateBundle() {
        const aujourdhui = new Date().toISOString().slice(0, 10);
        const urls = Object.keys(pages)
          .filter((p) => !['/404.html', '/mentions.html'].includes(p))
          .map((p) => {
            const loc = site.url + (p === '/index.html' ? '' : p.slice(1));
            const priorite = p === '/index.html' ? '1.0' : p.startsWith('/services/') || p === '/devis.html' ? '0.8' : '0.6';
            return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${aujourdhui}</lastmod>\n    <priority>${priorite}</priority>\n  </url>`;
          });
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
        });
      },
    },
  ],
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        Object.keys(pages).map((p) => [p.slice(1, -5).replace('/', '-'), resolve(import.meta.dirname, p.slice(1))]),
      ),
    },
  },
});
