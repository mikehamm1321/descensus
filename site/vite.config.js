import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';

const root = import.meta.dirname;
const contentFile = resolve(root, 'content.js');
const templateDir = resolve(root, 'src/templates');

// Fresh import on every request, so edits to content.js show up on reload.
const load = async (file) => (await import(pathToFileURL(file).href + '?t=' + Date.now())).default;

/**
 * Renders the page bodies from content.js at build time (and on every dev request),
 * so the shipped HTML is static and complete without JavaScript.
 */
function contentPages() {
  return {
    name: 'descensus-content-pages',
    async transformIndexHtml(html, ctx) {
      const content = await load(contentFile);
      const images = JSON.parse(readFileSync(resolve(root, 'src/generated/images.json'), 'utf8'));
      const page = ctx.path.startsWith('/press') ? 'press' : 'home';
      const render = await load(resolve(templateDir, `${page}.js`));
      const { head, body } = render(content, images);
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
