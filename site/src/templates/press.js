import { esc, picture, head, footer, asset, setVersion } from './partials.js';

export default function press(content, images, { v = '' } = {}) {
  setVersion(v);
  const { site, press: p, wishlist } = content;

  const facts = p.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  const screens = p.screenshots.map(({ image: slug, label }) => `
        <li class="kit-shot">
          <a href="/press/screenshots/descensus-${slug}.jpg" download>
            ${picture(images, slug, { alt: label, sizes: '(min-width: 1100px) 30vw, (min-width: 640px) 46vw, 92vw' })}
            <span class="kit-shot__label">${esc(label)}<span class="kit-shot__dl">${esc(p.downloadJpg)}</span></span>
          </a>
        </li>`).join('');
  const logos = p.logos.map(({ file: name, use }) => `
        <li class="kit-logo kit-logo--${name}">
          <div class="kit-logo__swatch"><img src="/press/descensus-logo-${name}.svg" alt="Descensus logo, ${name}" width="1200" height="240" loading="lazy"></div>
          <p class="kit-logo__use">${esc(use)}</p>
          <p class="kit-logo__files">
            <a href="/press/descensus-logo-${name}.svg" download>SVG</a>
            <a href="/press/descensus-logo-${name}.png" download>PNG</a>
          </p>
        </li>`).join('');
  const footage = p.footage.map((f) => `<li><a href="${esc(asset(f.file))}" download>${esc(f.label)}</a></li>`).join('');

  const body = `
  <a class="skip" href="#main">${esc(site.skipLink)}</a>
  <header class="kit-bar">
    <a class="kit-bar__mark" href="/">${esc(site.name)}</a>
    <a class="kit-bar__back" href="/">${esc(p.back)}</a>
    ${wishlist.url
      ? `<a class="btn btn--ember btn--sm" href="${esc(wishlist.url)}" target="_blank" rel="noopener">${esc(wishlist.label)}</a>`
      : `<a class="btn btn--ember btn--sm" href="/#join">${esc(wishlist.pendingLabel)}</a>`}
  </header>

  <main id="main" class="kit">
    <header class="kit-head">
      <h1 class="kit-title">${esc(p.title)}</h1>
      <p class="kit-intro">${esc(p.intro)}</p>
    </header>

    <section class="kit-grid" aria-label="${esc(p.factsTitle)}">
      <div class="kit-facts">
        <h2 class="kit-h2">${esc(p.factsTitle)}</h2>
        <dl>${facts}<div><dt>${esc(p.websiteLabel)}</dt><dd><a href="${esc(site.url)}">${esc(site.url.replace(/^https?:\/\//, ''))}</a></dd></div></dl>
        <p class="kit-contact">${esc(p.contactNote)} <a href="mailto:${esc(p.contactEmail)}">${esc(p.contactEmail)}</a>.</p>
      </div>
      <div class="kit-about">
        <h2 class="kit-h2">${esc(p.aboutTitle)}</h2>
        ${p.about.map((para) => `<p>${esc(para)}</p>`).join('\n        ')}
      </div>
    </section>

    <section class="kit-section" aria-labelledby="kit-logo">
      <h2 class="kit-h2" id="kit-logo">${esc(p.logoTitle)}</h2>
      <ul class="kit-logos">${logos}
      </ul>
    </section>

    <section class="kit-section" aria-labelledby="kit-shots">
      <div class="kit-section__head">
        <h2 class="kit-h2" id="kit-shots">${esc(p.screenshotsTitle)}</h2>
        <p class="kit-note">${esc(p.screenshotsNote)}</p>
        <a class="btn btn--ember btn--sm" href="/press/descensus-screenshots.zip" download>${esc(p.downloadAll)}</a>
      </div>
      <ul class="kit-shots">${screens}
      </ul>
    </section>

    <section class="kit-section" aria-labelledby="kit-footage">
      <h2 class="kit-h2" id="kit-footage">${esc(p.footageTitle)}</h2>
      <ul class="kit-footage">${footage}</ul>
    </section>
  </main>
  ${footer(content)}`;

  return {
    head: head(content, {
      title: `${p.title} | ${site.name}`,
      description: `${p.intro} ${site.description}`,
      path: '/press/',
    }),
    body,
  };
}
