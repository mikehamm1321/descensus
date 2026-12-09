import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = import.meta.dirname;
const contentFile = resolve(root, 'content.js');
const templateDir = resolve(root, 'src/templates');

// Fresh import on every request, so edits to content.js show up on reload.
const load = async (file) => (await import(pathToFileURL(file).href + '?t=' + Date.now())).default;

/**
 * One short hash of every picture, loop and frame in public/. Their URLs carry it (?v=...), so they can be
 * cached for a year (vercel.json) and still change the moment any of them does.
 */
function mediaVersion() {
  const hash = createHash('sha1');
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const file = resolve(dir, e.name);
      if (e.isDirectory()) walk(file);
      else hash.update(file.slice(root.length)).update(readFileSync(file));
    }
  };
  for (const d of ['img', 'media', 'seq']) {
    const dir = resolve(root, 'public', d);
    if (existsSync(dir)) walk(dir);
  }
  return hash.digest('hex').slice(0, 10);
}

/**
 * Renders the page bodies from content.js at build time (and on every dev request),
 * so the shipped HTML is static and complete without JavaScript.
 */
function contentPages() {
  const v = mediaVersion();
  return {
    name: 'descensus-content-pages',
    async transformIndexHtml(html, ctx) {
      const content = await load(contentFile);
      const images = JSON.parse(readFileSync(resolve(root, 'src/generated/images.json'), 'utf8'));
      const page = ctx.path.startsWith('/press') ? 'press' : 'home';
      const render = await load(resolve(templateDir, `${page}.js`));
      // The fall's frame manifest gives the home page its line cues and stills.
      const seq = resolve(root, 'public/seq/fall/manifest.json');
      const fall = existsSync(seq) ? JSON.parse(readFileSync(seq, 'utf8')) : null;
      // Stills that have a depth map (scripts/build-depth.py) move a little through their own depth.
      const depthDir = resolve(root, 'public/img/depth');
      const depth = existsSync(depthDir) ? readdirSync(depthDir).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)) : [];
      const { head, body } = render(content, images, { fall, depth, v });
      return html.replace('<!--head-->', head).replace('<!--body-->', body);
    },
    async generateBundle() {
      const { site } = await load(contentFile);
      const pages = ['/', '/press/'];
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n` });
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
          pages.map((p) => `  <url><loc>${site.url}${p}</loc></url>`).join('\n') + '\n</urlset>\n',
      });
    },
    handleHotUpdate({ file, server }) {
      if (file === contentFile || file.startsWith(templateDir)) {
        server.ws.send({ type: 'full-reload' });
        return [];
      }
    },
  };
}

export default defineConfig({
  plugins: [contentPages()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        press: resolve(root, 'press/index.html'),
      },
    },
  },
  server: { port: 5183 },
  preview: { port: 4183 },
});
