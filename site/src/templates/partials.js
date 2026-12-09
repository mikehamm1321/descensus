// Shared markup helpers for the page templates.

export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Pictures, loops and frames keep their file names between builds but are cached for a year, so every
// such URL carries the build's media version (vite.config.js): new media, new URL.
let version = '';
export const setVersion = (v) => { version = v || ''; };
export const asset = (url) => (version && /^\/(img|media|seq)\//.test(url) ? `${url}?v=${version}` : url);

export const ext = (url) => /^https?:/.test(url) ? ' target="_blank" rel="noopener"' : '';

/** <picture> with AVIF + WebP srcsets and a JPG fallback, from the image manifest. */
export function picture(images, slug, { alt = '', sizes = '100vw', loading = 'lazy', priority = false, cls = '' } = {}) {
  const m = images[slug];
  if (!m) return `<!-- missing image: ${slug} (run npm run media) -->`;
  const set = (name, fmt) => images[name].widths.map((w) => `${asset(`/img/${name}-${w}.${fmt}`)} ${w}w`).join(', ');
  const sources = (name) => ['avif', 'webp']
    .map((fmt) => `<source type="image/${fmt}" srcset="${set(name, fmt)}" sizes="${sizes}">`).join('');
  const h = Math.round(m.fallback * m.ratio);
  return `<picture${cls ? ` class="${cls}"` : ''}>` +
    sources(slug) +
    `<img src="${asset(`/img/${slug}-${m.fallback}.jpg`)}" width="${m.fallback}" height="${h}" alt="${esc(alt)}" ` +
    `loading="${priority ? 'eager' : loading}" decoding="${priority ? 'sync' : 'async'}"${priority ? ' fetchpriority="high"' : ''}>` +
    `</picture>`;
}

/** Head tags: title, description, canonical, Open Graph, Twitter, icons, structured data. */
export function head(content, { title, description, path = '/', preload = [] }) {
  const { site } = content;
  const url = site.url + path;
  const og = site.url + '/og-image.jpg';
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: site.name,
    description: site.description,
    url: site.url,
    image: og,
    genre: ['Soulslike', 'Action RPG', 'Dark fantasy', 'Christian'],
    gamePlatform: 'PC',
    author: { '@type': 'Organization', name: site.studio },
  };
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta name="theme-color" content="#0a0807">`,
    `<meta name="asset-version" content="${esc(version)}">`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`,
    `<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(site.name)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(og)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(site.shareImageAlt)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${esc(og)}">`,
    ...preload.map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`),
    `<script type="application/ld+json">${JSON.stringify(ld)}</script>`,
  ].join('\n    ');
}

const stroke = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';

export const icons = {
  Instagram: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" ${stroke}/><circle cx="12" cy="12" r="3.8" ${stroke}/><circle cx="17.1" cy="6.9" r="1" fill="currentColor"/></svg>`,
  YouTube: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="3.5" ${stroke}/><path d="M10.2 9.3v5.4l4.6-2.7z" fill="currentColor"/></svg>`,
  TikTok: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.8 3.5v11.3a3.3 3.3 0 1 1-3.3-3.3" ${stroke}/><path d="M13.8 3.5c.5 2.6 2.3 4.3 5 4.5" ${stroke}/></svg>`,
  Reddit: `<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="14.2" rx="7.6" ry="5.3" ${stroke}/><circle cx="9.2" cy="13.6" r="1" fill="currentColor"/><circle cx="14.8" cy="13.6" r="1" fill="currentColor"/><path d="M9.6 16.5c1.5.9 3.3.9 4.8 0M12 8.9l1.1-4.6 3.5.9" ${stroke}/><circle cx="18.1" cy="5.1" r="1.3" ${stroke}/></svg>`,
  diamond: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l8 8-8 8-8-8z" ${stroke}/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" ${stroke}/><path d="M16 9.5l5 5M21 9.5l-5 5" ${stroke}/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" ${stroke}/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" ${stroke}/></svg>`,
  pause: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5v11M15 6.5v11" ${stroke}/></svg>`,
  play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6.2v11.6l9.3-5.8z" ${stroke}/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" ${stroke}/></svg>`,
  prev: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5" ${stroke}/></svg>`,
  next: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5" ${stroke}/></svg>`,
};

export function footer(content, { home = '' } = {}) {
  const { site, footer: f, press } = content;
  return `
  <footer class="footer">
    <div class="footer__inner">
      <a class="footer__mark" href="${home || '/'}">Descensus</a>
      <ul class="footer__links">
        <li><a href="/press/">${esc(f.pressLabel)}</a></li>
        <li><a href="mailto:${esc(press.contactEmail)}">${esc(f.contactLabel)}</a></li>
      </ul>
      <p class="footer__legal">&copy; ${site.year} ${esc(site.studio)}. ${esc(f.rights)}</p>
    </div>
  </footer>`;
}
