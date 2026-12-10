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

  // The page opens in the game itself: the Abyss, looping.
  const film = await page.evaluate(() => {
    const v = document.querySelector('[data-hero-video]');
    return { loop: v.loop, src: v.currentSrc.split('/').pop() };
  });
  check('the hero is the looping Abyss', film.loop && /^hero-/.test(film.src), JSON.stringify(film));
  // Nothing on the page says where a picture comes from, and no picture carries a caption or a number.
  const labels = await page.evaluate(() => ({
    tags: document.querySelectorAll('.tag, .hero__tag, .fall__tag, .foe__tag, .foe__num, .harrowing__tag, .trailer__tag, .world__caption, .world__name').length,
    words: (document.body.textContent.match(/in-engine|cinematic/gi) || []).length,
  }));
  check('no source labels or captions anywhere on the page', labels.tags === 0 && labels.words === 0, JSON.stringify(labels));
  // The story order: the fall, Corvus, the four deeds, what waits below, the world, the trailer.
  const order = await page.evaluate(() => ({
    sections: [...document.querySelectorAll('main > section')].map((x) => x.id).join(','),
    nav: [...document.querySelectorAll('.nav__links a')].map((a) => a.getAttribute('href')).join(','),
  }));
  check('the four deeds come straight after Corvus, before the enemies and the world',
    order.sections === 'top,descent,corvus,harrowing,below,world,trailer,join' && order.nav === '#descent,#harrowing,#below,#world,#trailer,#join', JSON.stringify(order));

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

  // What Waits Below: the goat demon, Anathema with its fire directly under it, and St. Michael.
  const origins = await page.evaluate(() => ({
    foes: [...document.querySelectorAll('[data-foe]')].map((f) => {
      const then = f.querySelector('[data-foe-then] img');
      return `${f.querySelector('.foe__name').textContent.trim()}: ${f.dataset.image}${then ? ` + ${then.getAttribute('src').match(/img\/(.+?)-\d+\./)[1]}` : ''}`;
    }),
    old: /battle angel/i.test(document.querySelector('main').textContent) || Boolean(document.querySelector('main img[src*="battle-angel"]')),
  }));
  check('What Waits Below: goat demon, Anathema and its fire, St. Michael; the Battle Angel is gone',
    origins.foes.join(' | ') === 'Goat Demon: goat-08 | Anathema: anathema + anathema-16 | St. Michael: st-michael-shrine' && !origins.old, JSON.stringify(origins));
  // Show, don't tell: no title names an enemy or Corvus. The names are there for screen readers only.
  const titles = await page.evaluate(() => [...document.querySelectorAll('.foe__name, #corvus-title')].map((el) => { const r = el.getBoundingClientRect(); return `${el.textContent.trim()}:${Math.round(r.width)}x${Math.round(r.height)}`; }));
  check('no title card names an enemy or Corvus (names are for screen readers)', titles.length === 4 && titles.every((t) => /:1x1$/.test(t)), titles.join(' '));
  // No picture is used twice on the page.
  const twice = await page.evaluate(() => {
    const names = [...document.querySelectorAll('main img')].map((i) => (i.getAttribute('src').match(/img\/(.+?)-\d+\./) || [])[1]).filter(Boolean);
    return names.filter((x, i) => names.indexOf(x) !== i);
  });
  check('no picture appears twice on the page', twice.length === 0, twice.join(', '));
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
    return { left: Math.round(m.left), width: Math.round(m.width), vw: document.documentElement.clientWidth, src: v.currentSrc.split('/').pop().split('?')[0], soon: document.querySelector('.trailer__soon, .trailer__play')?.textContent.trim() };
  });
  check('the trailer fills the width behind its title', tr.left === 0 && tr.width === tr.vw && /^trailer-/.test(tr.src) && Boolean(tr.soon), JSON.stringify(tr));

  // The Harrowing: each of the four deeds takes the stage in turn over its own picture; the last one stays.
  const hb = await page.evaluate(() => { const r = document.querySelector('#harrowing').getBoundingClientRect(); return { top: r.top + scrollY, travel: r.height - innerHeight }; });
  const deedAt = async (f) => {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(hb.top + hb.travel * f));
    await page.waitForTimeout(1500);
    return page.evaluate(() => {
      const op = (el) => Number(getComputedStyle(el).opacity) * (getComputedStyle(el).visibility === 'hidden' ? 0 : 1);
      const layers = [...document.querySelectorAll('.harrowing__layer')].map(op);
      const up = [...document.querySelectorAll('.deed')].map((d) => Math.abs(new DOMMatrix(getComputedStyle(d.querySelector('.deed__name .mask__in')).transform).m42) < 1 && op(d.querySelector('.deed__line')) > 0.9);
      const tick = [...document.querySelectorAll('.deeds__ticks li')].map((t) => t.classList.contains('is-on'));
      return {
        layer: layers.lastIndexOf(Math.max(...layers.filter((o) => o > 0.9))),
        deed: up.map((on, i) => (on ? i : '')).join(''), tick: tick.map((on, i) => (on ? i : '')).join(''),
        name: document.querySelectorAll('.deed__name')[up.indexOf(true)]?.textContent.trim(),
      };
    });
  };
  const deeds = [await deedAt(0.12), await deedAt(0.37), await deedAt(0.62), await deedAt(0.9), await deedAt(1)];
  check('the Harrowing: one deed on stage at a time, each over its own picture, and the last one stays',
    deeds.map((d) => `${d.layer}${d.deed}${d.tick}`).join(' ') === '000 111 222 333 333' && /^Battle demons$/i.test(deeds[0].name) && /^Conquer Hell/i.test(deeds[4].name), JSON.stringify(deeds));

  // Shared by the pinned sections: go to a share of a section's pinned travel and let the scrub settle.
  const travel = async (sel) => page.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { top: r.top + scrollY, travel: r.height - innerHeight }; }, sel);
  const goTo = async (box, f) => {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(box.top + box.travel * f));
    await page.waitForTimeout(1600);
  };

  // The World: no boxes and no captions. One full-screen picture at a time, changed by scrolling, and the
  // page's closing verse over the last one.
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
        i, shown: on.filter((o) => o > 0.9).length,
        pinned: Math.round(stage.top) === 0 && Math.round(stage.height) === innerHeight,
        covers: plate.left <= 0.5 && plate.top <= 0.5 && plate.right >= stage.right - 0.5 && plate.bottom >= stage.bottom - 0.5,
        words: shots[i].textContent.trim(),
        tick: [...document.querySelectorAll('.world__ticks li')].findIndex((t) => t.classList.contains('is-on')),
        verse: op(document.querySelector('.world__verse p')), cite: op(document.querySelector('.world__verse cite')),
        light: op(document.querySelector('.world__light')),
      };
    });
  };
  const n = await page.evaluate(() => document.querySelectorAll('[data-shot]').length);
  const units = n + 1.2;   // a unit of scrolling per picture, then the closing verse (TAIL in world.js)
  const seen = [await shotAt(0.5 / units), await shotAt(2.5 / units), await shotAt((n - 0.5) / units)];
  check('the World is a pinned sequence: one full-screen picture at a time, with nothing written on it',
    n === 5 && wb.travel > 2500 && seen.every((x) => x.pinned && x.covers && x.shown === 1 && x.words === '' && x.verse < 0.05)
      && seen.map((x) => `${x.i}${x.tick}`).join(',') === `00,22,${n - 1}${n - 1}`,
    JSON.stringify({ travel: Math.round(wb.travel), seen }));
  const close = await shotAt((n + 0.9) / units);
  const verse = await page.evaluate(() => document.querySelector('.world__verse').textContent.replace(/\s+/g, ' ').trim());
  check('the World closes on the verse: light over the last picture, and the words alone',
    close.i === n - 1 && close.pinned && close.verse > 0.95 && close.cite > 0.95 && close.light > 0.95 && /^O death, where is thy sting\?.*1 Corinthians 15:55$/.test(verse),
    JSON.stringify({ close, verse }));
  const boxes = await page.evaluate(() => document.querySelectorAll('.shot, [data-lightbox], [data-lightbox-open]').length);
  check('no boxed gallery or lightbox is left on the page', boxes === 0, String(boxes));

  // Corvus: three scenes, each a picture and one line. The portrait, the lightning scroll (a clip that plays
  // while its line is up), then the Lost Soul. No gear list and nothing labelled.
  const cb = await travel('#corvus');
  const sceneAt = async (f) => {
    await goTo(cb, f);
    return page.evaluate(() => {
      const op = (el) => Number(getComputedStyle(el).opacity) * (getComputedStyle(el).visibility === 'hidden' ? 0 : 1);
      const on = (list) => list.map((el, i) => (op(el) > 0.9 ? i : '')).join('');
      const clip = document.querySelector('video[data-clip]');
      return {
        scene: on([...document.querySelectorAll('[data-scene]')]), line: on([...document.querySelectorAll('.corvus__line')]),
        playing: !clip.paused && clip.readyState > 2, clip: clip.currentSrc.split('/').pop().split('?')[0],
        scale: new DOMMatrix(getComputedStyle(document.querySelector('.corvus__scene--portrait .corvus__plate')).transform).a,
      };
    });
  };
  const said = [await sceneAt(0.05), await sceneAt(0.43), await sceneAt(0.9)];
  const cor = await page.evaluate(() => ({
    lines: [...document.querySelectorAll('.corvus__line')].map((l) => l.textContent.trim()),
    scenes: [...document.querySelectorAll('[data-scene]')].map((x) => x.dataset.scene).join(','),
    third: document.querySelector('[data-scene="lost-soul"] img').getAttribute('src'),
    gear: document.querySelectorAll('.gear-label, .gear-mark, .corvus__gear').length,
  }));
  check('Corvus: three scenes, one on stage at a time, each with its own line, and no gear list',
    said.map((x) => `${x.scene}${x.line}`).join(' ') === '00 11 22' && cor.scenes === 'corvus-01,lightning,lost-soul' && cor.lines.length === 3
      && /^Play as Corvus/.test(cor.lines[0]) && /power of prayer/.test(cor.lines[1]) && /^Face demons of the deep/.test(cor.lines[2])
      && /img\/lost-soul-\d/.test(cor.third) && cor.gear === 0 && said[0].scale > 1.03, JSON.stringify({ said, cor }));
  check('Corvus: the lightning clip plays while its line is up, and only then',
    /^lightning-\d+\./.test(said[1].clip) && said[1].playing && !said[0].playing && !said[2].playing, JSON.stringify(said));

  // Anathema: the screen holds while the fire takes the portrait's place, with no words over it.
  const pb = await travel('.foe--pair');
  const pairAt = async (f) => {
    await goTo(pb, f);
    return page.evaluate(() => {
      const op = (el) => Number(getComputedStyle(el).opacity) * (getComputedStyle(el).visibility === 'hidden' ? 0 : 1);
      const pair = document.querySelector('.foe--pair');
      const stage = pair.querySelector('.foe__stage').getBoundingClientRect();
      const then = pair.querySelector('[data-foe-then]');
      const r = then.getBoundingClientRect();
      return { pinned: Math.round(stage.top) === 0, words: op(pair.querySelector('.foe__text')), fire: op(then), over: Math.round(r.top) === 0 && Math.round(r.height) === innerHeight };
    });
  };
  const pair = [await pairAt(0.1), await pairAt(0.85)];
  check('Anathema: the portrait and its line, then the fire takes the whole screen in its place',
    pair[0].pinned && pair[0].words > 0.95 && pair[0].fire < 0.05 && pair[1].pinned && pair[1].words < 0.05 && pair[1].fire > 0.95 && pair[1].over, JSON.stringify(pair));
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
      arrival: op('.fall__arrival'),
      place: Math.abs(y(document.querySelector('.fall__place .mask__in'))) < 1,
      lines: [...document.querySelectorAll('.fall__line .mask__in')].filter((el) => Math.abs(y(el)) < 1).length,
    };
  });
  check('end of the fall: the Abyss and its name, and no line of the fall left over it',
    end.arrival > 0.98 && end.place && end.lines === 0, JSON.stringify(end));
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
    // Without motion every pinned sequence is laid out down the page, with all of its words in place.
    scenes: [...document.querySelectorAll('[data-scene]')].map((sc) => {
      const st = getComputedStyle(sc); const line = getComputedStyle(sc.querySelector('.corvus__line'));
      return st.position !== 'absolute' && st.visibility === 'visible' && st.opacity === '1' && line.opacity === '1' && sc.offsetHeight >= innerHeight;
    }),
    clip: Boolean(document.querySelector('video[data-clip]').dataset.loaded || document.querySelector('video[data-clip]').currentSrc),
    fire: (() => { const st = getComputedStyle(document.querySelector('[data-foe-then]')); return st.visibility === 'visible' && st.opacity === '1' && st.position !== 'sticky'; })(),
    foeLines: [...document.querySelectorAll('.foe__line .mask__in')].every((el) => getComputedStyle(el).transform === 'none'),
    shots: [...document.querySelectorAll('[data-shot]')].filter((sh) => { const st = getComputedStyle(sh); return st.visibility === 'visible' && st.opacity === '1' && st.position !== 'absolute'; }).length,
    verse: getComputedStyle(document.querySelector('.world__verse p')).opacity + getComputedStyle(document.querySelector('.world__verse cite')).opacity,
    deeds: [...document.querySelectorAll('.deed__line')].filter((el) => getComputedStyle(el).opacity === '1').length,
    ticks: [...document.querySelectorAll('.ticks')].map((t) => getComputedStyle(t).display).join(','),
  }));
  check('reduced motion: no smooth scroll', !s.lenis && !s.motion, JSON.stringify({ lenis: s.lenis, motion: s.motion }));
  check('reduced motion: hero video not autoplayed, control offers Play', !s.videoSrc && s.toggle === 'Play background video', `${s.videoSrc} / ${s.toggle}`);
  check('reduced motion: wordmark, button visible at once; no dark intro', s.letters === '1' && s.cta === '1' && s.dark === '0', `${s.letters} ${s.cta} ${s.dark}`);
  check('reduced motion: embers off, and no grain layer on the page', s.embers === 'none' && s.grain === null, `${s.embers} ${s.grain}`);
  check('reduced motion: no veils; the fall is a storyboard of stills with its lines in place',
    s.veil === 'none' && !s.fallLive && s.fallCanvas === 'none' && s.fallStills === 3 && s.line === 'none',
    `${s.veil} ${s.fallLive} ${s.fallCanvas} ${s.fallStills} ${s.line}`);
  check('reduced motion: stills stay still (no depth canvases)', s.depthCanvases === 0, String(s.depthCanvases));
  check('reduced motion: Corvus is three full pictures down the page, each with its line; the clip is not fetched',
    s.scenes.length === 3 && s.scenes.every(Boolean) && !s.clip, JSON.stringify({ scenes: s.scenes, clip: s.clip }));
  check('reduced motion: the deeds, the enemies with the fire, the world and its verse are all laid out, with no progress marks',
    s.deeds === 4 && s.fire && s.foeLines && s.shots === 5 && s.verse === '11' && s.ticks === 'none,none',
    JSON.stringify({ deeds: s.deeds, fire: s.fire, foeLines: s.foeLines, shots: s.shots, verse: s.verse, ticks: s.ticks }));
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
