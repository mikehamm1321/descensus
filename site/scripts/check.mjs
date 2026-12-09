// Behaviour checks: keyboard paths, the pinned sections, reduced motion, mobile menu, signup states.
//   node scripts/check.mjs [baseUrl]
// The signup endpoint (/api/subscribe) is mocked, so nothing is sent to the mailing list.
import { chromium } from 'playwright';

const BASE = process.argv[2] || 'http://localhost:4183';
const results = [];
const check = (name, ok, detail = '') => results.push({ ok: !!ok, name, detail });
// CHROMIUM=/path/to/chromium uses a browser other than the one this Playwright version downloads.
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

// ---------- Keyboard and the pinned sections (desktop) ----------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const requested = [];
  page.on('request', (r) => requested.push(new URL(r.url()).pathname + new URL(r.url()).search));
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForTimeout(4200);

  // The first screen is the picture alone: the tagline, the two buttons, and no strip of facts under it.
  const first = await page.evaluate(() => {
    const r = document.querySelector('.hero').getBoundingClientRect();
    return {
      tagline: document.querySelector('.hero__tagline').textContent.trim(),
      facts: document.querySelectorAll('.facts, .hero dl').length,
      top: Math.round(r.top), height: Math.round(r.height), vh: innerHeight,
    };
  });
  check('first screen: the new tagline, the hero fills it, and there is no facts strip',
    /^Follow Christ into the underworld/.test(first.tagline) && first.facts === 0 && first.top === 0 && first.height === first.vh, JSON.stringify(first));
  // Media carries the build's version, so a changed picture never comes back stale from a browser cache.
  const media = requested.filter((u) => /^\/(img|media|seq)\//.test(u));
  const version = await page.evaluate(() => document.querySelector('meta[name="asset-version"]')?.content);
  check('every picture, video and frame is requested with the build version', Boolean(version) && media.length > 3 && media.every((u) => u.endsWith(`?v=${version}`)), JSON.stringify({ version, bad: media.filter((u) => !u.endsWith(`?v=${version}`)).slice(0, 3) }));
  // Before any scrolling only the coarse pass of the fall is fetched, not the whole film.
  const frames = requested.filter((u) => /^\/seq\/fall\/\d/.test(u)).length;
  check('before scrolling, only a coarse pass of the fall is fetched', frames > 0 && frames < 90, String(frames));

  await page.keyboard.press('Tab');
  // It slides in over 0.3s; wait for it to arrive instead of a fixed time, so a busy machine does not fail this.
  await page.waitForFunction(() => document.activeElement.getBoundingClientRect().top >= 0, null, { timeout: 3000 }).catch(() => {});
  const skip = await page.evaluate(() => ({ cls: document.activeElement.className, top: document.activeElement.getBoundingClientRect().top }));
  check('first Tab lands on the visible skip link', skip.cls === 'skip' && skip.top >= 0, JSON.stringify(skip));

  await page.keyboard.press('Tab');
  const second = await page.evaluate(() => {
    const el = document.activeElement;
    return { text: el.textContent.trim(), outline: getComputedStyle(el).outlineStyle, color: getComputedStyle(el).outlineColor };
  });
  check('next Tab reaches the first hero button with a visible focus ring', /Wishlist|release news/i.test(second.text) && second.outline !== 'none', JSON.stringify(second));

  await page.keyboard.press('Tab');
  const begin = await page.evaluate(() => document.activeElement.getAttribute('href'));
  check('then the second hero button, which leads into the descent', begin === '#descent', begin);

  const navHidden = await page.evaluate(() => getComputedStyle(document.querySelector('[data-nav]')).visibility);
  check('hidden nav is out of the tab order while over the hero', navHidden === 'hidden', navHidden);

  // The page opens in the game itself: the in-engine Abyss, looping, labelled as such.
  const film = await page.evaluate(() => {
    const v = document.querySelector('[data-hero-video]');
    return { loop: v.loop, src: v.currentSrc.split('/').pop(), tag: document.querySelector('.hero__tag').textContent.trim() };
  });
  check('the hero is the looping in-engine Abyss, labelled In-engine', film.loop && /^hero-/.test(film.src) && film.tag === 'In-engine', JSON.stringify(film));

  await page.keyboard.press('Tab');
  const ctrl = await page.evaluate(() => ({ label: document.activeElement.getAttribute('aria-label'), pressed: document.activeElement.getAttribute('aria-pressed') }));
  check('then the video control, labelled for what it will do', /^(Pause|Play) background video$/.test(ctrl.label), JSON.stringify(ctrl));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({ paused: document.querySelector('[data-hero-video]').paused, pressed: document.querySelector('[data-video-toggle]').getAttribute('aria-pressed') }));
  check('Enter flips the control, and the video follows it', after.pressed !== ctrl.pressed && after.paused === (after.pressed === 'true'), JSON.stringify({ before: ctrl, after }));

  // Sound: off until asked for, and the file is not fetched before then.
  await page.keyboard.press('Tab');
  const quiet = await page.evaluate(() => ({ sound: document.activeElement.hasAttribute('data-sound'), label: document.activeElement.getAttribute('aria-label'), pressed: document.activeElement.getAttribute('aria-pressed') }));
  check('then the sound control: off, and its file not fetched', quiet.sound && quiet.label === 'Turn sound on' && quiet.pressed === 'false' && !requested.some((u) => u.includes('ambience')), JSON.stringify(quiet));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1200);
  const loud = await page.evaluate(() => [...document.querySelectorAll('[data-sound]')].map((b) => `${b.getAttribute('aria-pressed')}:${b.getAttribute('aria-label')}`));
  check('Enter turns it on: the file is fetched and all three buttons say so',
    loud.length === 3 && loud.every((x) => x === 'true:Turn sound off') && requested.some((u) => u.includes('ambience')), JSON.stringify(loud));
  await page.keyboard.press('Enter');
  const hush = await page.evaluate(() => document.activeElement.getAttribute('aria-pressed'));
  check('and Enter again turns it off', hush === 'false', hush);

  // Every still says where it comes from: St. Michael is from the cinematics, the rest is the game.
  const origins = await page.evaluate(() => ({
    foes: [...document.querySelectorAll('[data-foe]')].map((f) => `${f.querySelector('.foe__name').textContent.trim()}: ${f.querySelector('.foe__tag').textContent.trim()}`),
    old: /battle angel/i.test(document.querySelector('main').textContent) || Boolean(document.querySelector('main img[src*="battle-angel"]')),
  }));
  check('What Waits Below: three in-engine enemies, St. Michael is Cinematic, and the Battle Angel is gone',
    origins.foes.join(' | ') === 'Lost Soul: In-engine | Goat Demon: In-engine | Anathema: In-engine | St. Michael: Cinematic' && !origins.old, JSON.stringify(origins));
  // Show, don't tell: no title names an enemy or Corvus. The names are there for screen readers only.
  const titles = await page.evaluate(() => [...document.querySelectorAll('.foe__name, #corvus-title')].map((el) => { const r = el.getBoundingClientRect(); return `${el.textContent.trim()}:${Math.round(r.width)}x${Math.round(r.height)}`; }));
  check('no title card names an enemy or Corvus (names are for screen readers)', titles.length === 5 && titles.every((t) => /:1x1$/.test(t)), titles.join(' '));
  // No picture on the page is missing: every <img> that has loaded has real pixels.
  const broken = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('main img')];
    imgs.forEach((i) => { i.loading = 'eager'; });
    await Promise.all(imgs.map((i) => i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })));
    return imgs.filter((i) => !i.naturalWidth).map((i) => i.currentSrc || i.src);
  });
  check('every picture on the page loads', broken.length === 0, broken.slice(0, 4).join(', '));

  // Nav shows after the hero; in-page link moves focus to the section
  await page.evaluate(() => window.scrollTo(0, innerHeight * 1.2));
  await page.waitForTimeout(1200);
  const navShown = await page.evaluate(() => document.querySelector('[data-nav]').classList.contains('nav--visible'));
  check('sticky nav appears after scrolling past the hero', navShown);
  await page.click('.nav__links a[href="#trailer"]');
  await page.waitForTimeout(2600);
  const landed = await page.evaluate(() => ({ focus: document.activeElement.id, top: Math.round(document.querySelector('#trailer').getBoundingClientRect().top) }));
  check('nav link scrolls to its section and moves focus there', landed.focus === 'trailer' && Math.abs(landed.top) < 4, JSON.stringify(landed));
  // The trailer is one full-bleed picture, not a box: edge to edge, no border, its loop playing.
  await page.waitForTimeout(1500);
  const tr = await page.evaluate(() => {
    const m = document.querySelector('.trailer__media').getBoundingClientRect();
    const v = document.querySelector('.trailer__video');
    return { left: Math.round(m.left), width: Math.round(m.width), vw: document.documentElement.clientWidth, src: v.currentSrc.split('/').pop().split('?')[0], soon: document.querySelector('.trailer__soon, .trailer__play')?.textContent.trim(), tag: document.querySelector('.trailer__tag').textContent.trim() };
  });
  check('the trailer fills the width behind its title, labelled Cinematic', tr.left === 0 && tr.width === tr.vw && /^trailer-/.test(tr.src) && Boolean(tr.soon) && tr.tag === 'Cinematic', JSON.stringify(tr));

  // The Harrowing: each of the four deeds has its own picture behind it, and the label follows.
  const hb = await page.evaluate(() => { const r = document.querySelector('#harrowing').getBoundingClientRect(); return { top: r.top + scrollY, travel: r.height - innerHeight }; });
  const deedAt = async (f) => {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(hb.top + hb.travel * f));
    await page.waitForTimeout(1500);
    return page.evaluate(() => {
      const op = (el) => Number(getComputedStyle(el).opacity) * (getComputedStyle(el).visibility === 'hidden' ? 0 : 1);
      const layers = [...document.querySelectorAll('.harrowing__layer')].map(op);
      const tags = [...document.querySelectorAll('.harrowing__tag')];
      return { top: layers.lastIndexOf(Math.max(...layers.filter((o) => o > 0.9))), tag: tags.filter((t) => op(t) > 0.9).map((t) => t.textContent.trim()).join('+') };
    });
  };
  const deeds = [await deedAt(0.06), await deedAt(0.36), await deedAt(0.58), await deedAt(0.86)];
  check('the Harrowing shows a picture per deed: in-engine, cinematic, in-engine, in-engine',
    deeds.map((d) => `${d.top}:${d.tag}`).join(' ') === '0:In-engine 1:Cinematic 2:In-engine 3:In-engine', JSON.stringify(deeds));

  // Shared by the pinned sections: go to a share of a section's pinned travel and let the scrub settle.
  const travel = async (sel) => page.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { top: r.top + scrollY, travel: r.height - innerHeight }; }, sel);
  const goTo = async (box, f) => {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(box.top + box.travel * f));
    await page.waitForTimeout(1600);
  };

  // The World: no boxes. One full-screen picture at a time, changed by scrolling, with its small caption.
  const wb = await travel('#world');
  const shotAt = async (f) => {
    await goTo(wb, f);
    return page.evaluate(() => {
      const op = (el) => Number(getComputedStyle(el).opacity) * (getComputedStyle(el).visibility === 'hidden' ? 0 : 1);
      const shots = [...document.querySelectorAll('[data-shot]')];
      const on = shots.map(op);
      const i = on.lastIndexOf(Math.max(...on));
      const stage = document.querySelector('.world__stage').getBoundingClientRect();
      const plate = shots[i].querySelector('.world__plate').getBoundingClientRect();
      return {
        i, count: shots.length, shown: on.filter((o) => o > 0.9).length,
        pinned: Math.round(stage.top) === 0 && Math.round(stage.height) === innerHeight,
        covers: plate.left <= 0.5 && plate.top <= 0.5 && plate.right >= stage.right - 0.5 && plate.bottom >= stage.bottom - 0.5,
        name: shots[i].querySelector('.world__name').textContent.trim(),
        tag: shots[i].querySelector('.tag').textContent.trim(),
        capOn: op(shots[i].querySelector('.world__caption')) > 0.9,
      };
    });
  };
  const n = await page.evaluate(() => document.querySelectorAll('[data-shot]').length);
  const seen = [await shotAt(0.5 / n), await shotAt(2.5 / n), await shotAt((n - 0.5) / n)];
  check('the World is a pinned sequence: one full-screen picture at a time, each with its caption',
    wb.travel > 2500 && seen.every((x) => x.pinned && x.covers && x.shown === 1 && x.capOn && x.tag === 'In-engine')
      && seen.map((x) => x.i).join(',') === `0,2,${n - 1}` && seen[0].name === 'The burning quarter',
    JSON.stringify({ travel: Math.round(wb.travel), seen }));
  const boxes = await page.evaluate(() => document.querySelectorAll('.shot, [data-lightbox], [data-lightbox-open]').length);
  check('no boxed gallery or lightbox is left on the page', boxes === 0, String(boxes));

  // Corvus: his lines take the stage one at a time over the portrait; no gear list and no labels on the picture.
  const cb = await travel('#corvus');
  const lineAt = async (f) => {
    await goTo(cb, f);
    return page.evaluate(() => [...document.querySelectorAll('.corvus__line')].map((l) => Number(getComputedStyle(l).opacity) > 0.9).map((on, i) => (on ? i : '')).join(''));
  };
  const said = [await lineAt(0.1), await lineAt(0.45), await lineAt(0.95)];
  const cor = await page.evaluate(() => ({
    lines: [...document.querySelectorAll('.corvus__line')].map((l) => l.textContent.trim()),
    gear: document.querySelectorAll('.gear-label, .gear-mark, .corvus__gear').length,
    scale: new DOMMatrix(getComputedStyle(document.querySelector('.corvus__plate')).transform).a,
  }));
  check('Corvus: three lines, one on stage at a time, the camera pushed in, and no gear list',
    said.join(' ') === '0 1 2' && cor.lines.length === 3 && /^Play as Corvus/.test(cor.lines[0]) && cor.gear === 0 && cor.scale > 1.08, JSON.stringify({ said, cor }));
  await page.close();
}

// ---------- The fall (scroll-driven film) ----------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const box = await page.evaluate(() => {
    const r = document.querySelector('#descent').getBoundingClientRect();
    return { top: r.top + scrollY, travel: r.height - innerHeight, live: document.querySelector('#descent').classList.contains('fall--live') };
  });
  check('the fall is pinned for a long scroll', box.live && box.travel > 3000, JSON.stringify(box));
  const to = async (f) => {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(box.top + box.travel * f));
    await page.waitForTimeout(1800);
  };
  await to(0.3);
  const ready = await page.waitForSelector('[data-fall-canvas].is-ready', { timeout: 20000 }).then(() => true, () => false);
  check('its frames load and the canvas takes over from the still', ready);
  const mid = await page.evaluate(() => {
    const c = document.querySelector('[data-fall-canvas]');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let lit = 0;
    for (let i = 0; i < d.length; i += 4 * 97) if (d[i] + d[i + 1] + d[i + 2] > 24) lit++;
    const y = (el) => new DOMMatrix(getComputedStyle(el).transform).m42;
    const lines = [...document.querySelectorAll('.fall__line .mask__in')].map((el) => Math.abs(y(el)) < 1);
    return { lit, lines, arrival: getComputedStyle(document.querySelector('.fall__arrival')).opacity };
  });
  check('mid-fall: a frame is drawn, exactly one line is up, the Abyss has not arrived',
    mid.lit > 50 && mid.lines.filter(Boolean).length === 1 && Number(mid.arrival) < 0.05, JSON.stringify(mid));
  await to(1);
  const end = await page.evaluate(() => {
    const op = (sel) => Number(getComputedStyle(document.querySelector(sel)).opacity);
    const y = (el) => new DOMMatrix(getComputedStyle(el).transform).m42;
    return {
      arrival: op('.fall__arrival'), cine: op('.fall__tag--cine'), engine: op('.fall__tag--engine'),
      place: Math.abs(y(document.querySelector('.fall__place .mask__in'))) < 1,
      lines: [...document.querySelectorAll('.fall__line .mask__in')].filter((el) => Math.abs(y(el)) < 1).length,
    };
  });
  check('end of the fall: the in-engine Abyss, its name, and the tag now says In-engine',
    end.arrival > 0.98 && end.cine < 0.05 && end.engine > 0.95 && end.place && end.lines === 0, JSON.stringify(end));
  await page.close();
}

// ---------- Reduced motion ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const s = await page.evaluate(() => ({
    lenis: document.documentElement.classList.contains('lenis'),
    motion: document.documentElement.classList.contains('motion'),
    videoSrc: document.querySelector('[data-hero-video]').getAttribute('src'),
    toggle: document.querySelector('[data-video-toggle]').getAttribute('aria-label'),
    letters: getComputedStyle(document.querySelector('.wordmark__l')).opacity,
    cta: getComputedStyle(document.querySelector('.hero__cta')).opacity,
    dark: getComputedStyle(document.querySelector('.hero__dark')).opacity,
    embers: getComputedStyle(document.querySelector('[data-embers]')).display,
    grain: document.querySelector('.grain'),
    veil: getComputedStyle(document.querySelector('.veil')).display,
    fallLive: document.querySelector('#descent').classList.contains('fall--live'),
    fallCanvas: getComputedStyle(document.querySelector('[data-fall-canvas]')).display,
    fallStills: [...document.querySelectorAll('.fall__beat picture img')].length,
    line: getComputedStyle(document.querySelector('.fall__line .mask__in')).transform,
    depthCanvases: document.querySelectorAll('[data-depth] canvas').length,
  }));
  check('reduced motion: no smooth scroll', !s.lenis && !s.motion, JSON.stringify({ lenis: s.lenis, motion: s.motion }));
  check('reduced motion: hero video not autoplayed, control offers Play', !s.videoSrc && s.toggle === 'Play background video', `${s.videoSrc} / ${s.toggle}`);
  check('reduced motion: wordmark, button visible at once; no dark intro', s.letters === '1' && s.cta === '1' && s.dark === '0', `${s.letters} ${s.cta} ${s.dark}`);
  check('reduced motion: embers off, and no grain layer on the page', s.embers === 'none' && s.grain === null, `${s.embers} ${s.grain}`);
  check('reduced motion: no veils; the fall is a storyboard of stills with its lines in place',
    s.veil === 'none' && !s.fallLive && s.fallCanvas === 'none' && s.fallStills === 3 && s.line === 'none',
    `${s.veil} ${s.fallLive} ${s.fallCanvas} ${s.fallStills} ${s.line}`);
  check('reduced motion: stills stay still (no depth canvases)', s.depthCanvases === 0, String(s.depthCanvases));
  await ctx.close();
}

// ---------- Mobile menu + signup ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  let mode = 'ok';
  await page.route('**/api/subscribe', (route) =>
    mode === 'ok'
      ? route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' })
      : route.fulfill({ status: 422, contentType: 'application/json', body: '{"error":"bad"}' }));
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForTimeout(4200);

  const overflow = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, vw: innerWidth, menuRight: document.querySelector('.nav__menu').getBoundingClientRect().right }));
  check('mobile: no horizontal overflow, menu button on screen', overflow.doc <= overflow.vw && overflow.menuRight <= overflow.vw, JSON.stringify(overflow));
  const firstM = await page.evaluate(() => {
    const c = document.querySelector('.hero__cta').getBoundingClientRect();
    const t = document.querySelector('.hero__controls').getBoundingClientRect();
    return { ctaBottom: Math.round(c.bottom), controlsTop: Math.round(t.top), controlsBottom: Math.round(t.bottom), vh: innerHeight };
  });
  check('mobile: the buttons and the controls fit on the first screen without touching', firstM.controlsBottom <= firstM.vh && firstM.ctaBottom < firstM.controlsTop, JSON.stringify(firstM));
  // A tall screen is narrower than the pictures: in the World the camera pans across each one.
  const pan = await page.evaluate(async () => {
    const r = document.querySelector('#world').getBoundingClientRect();
    const top = r.top + scrollY; const span = r.height - innerHeight;
    const plate = document.querySelector('[data-shot] .world__plate');
    const x = () => new DOMMatrix(getComputedStyle(plate).transform).e;
    window.scrollTo(0, top + span * 0.01); await new Promise((d) => setTimeout(d, 1500)); const a = x();
    window.scrollTo(0, top + span * 0.12); await new Promise((d) => setTimeout(d, 1500)); const b = x();
    window.scrollTo(0, 0); await new Promise((d) => setTimeout(d, 300));
    return { a: Math.round(a), b: Math.round(b), wide: Math.round(plate.offsetWidth), vw: innerWidth };
  });
  check('mobile: a World picture is wider than the screen and pans as you scroll', pan.wide > pan.vw * 2 && Math.abs(pan.a - pan.b) > 20, JSON.stringify(pan));

  await page.evaluate(() => window.scrollTo(0, innerHeight * 1.3));
  await page.waitForTimeout(900);
  await page.click('[data-menu-open]');
  const m = await page.evaluate(() => ({ hidden: document.querySelector('[data-menu]').hidden, focus: document.activeElement.getAttribute('href'), exp: document.querySelector('[data-menu-open]').getAttribute('aria-expanded') }));
  check('mobile menu opens and focuses its first link', !m.hidden && m.focus === '#descent' && m.exp === 'true', JSON.stringify(m));
  await page.keyboard.press('Escape');
  const m2 = await page.evaluate(() => ({ hidden: document.querySelector('[data-menu]').hidden, focus: document.activeElement.hasAttribute('data-menu-open') }));
  check('Escape closes the menu and returns focus to its button', m2.hidden && m2.focus, JSON.stringify(m2));

  const status = () => page.evaluate(() => ({ text: document.querySelector('.signup__status').textContent, invalid: document.querySelector('#signup-email').getAttribute('aria-invalid') }));
  await page.fill('#signup-email', 'not-an-email');
  await page.click('.signup__submit');
  const bad = await status();
  check('signup: bad address gets a clear message and aria-invalid', bad.invalid === 'true' && /email address like/.test(bad.text), JSON.stringify(bad));
  mode = 'fail';
  await page.fill('#signup-email', 'legionary@example.com');
  await page.click('.signup__submit');
  await page.waitForTimeout(500);
  const failed = await status();
  check('signup: provider rejection shows the retry message', /didn't go through/.test(failed.text), JSON.stringify(failed));
  mode = 'ok';
  await page.click('.signup__submit');
  await page.waitForTimeout(500);
  const ok = await status();
  check('signup: success confirms in the same voice', /on the list/.test(ok.text), JSON.stringify(ok));
  await ctx.close();
}

await browser.close();
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : `  ->  ${r.detail}`}`);
const failedCount = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failedCount}/${results.length} passed`);
process.exit(failedCount ? 1 : 0);
