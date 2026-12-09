// Behaviour checks: keyboard paths, reduced motion, mobile menu, signup states.
//   node scripts/check.mjs [baseUrl]
// The signup endpoint (/api/subscribe) is mocked, so nothing is sent to the mailing list.
import { chromium } from 'playwright';

const BASE = process.argv[2] || 'http://localhost:4183';
const results = [];
const check = (name, ok, detail = '') => results.push({ ok: !!ok, name, detail });
// CHROMIUM=/path/to/chromium uses a browser other than the one this Playwright version downloads.
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

// ---------- Keyboard + lightbox (desktop) ----------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForTimeout(4200);

  await page.keyboard.press('Tab');
  await page.waitForTimeout(450); // it slides in over 0.3s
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

  // The opening film plays once (about four seconds) and holds on its last frame.
  const film = await page.evaluate(() => {
    const v = document.querySelector('[data-hero-video]');
    return { loop: v.loop, src: v.currentSrc.split('/').pop(), ended: v.ended };
  });
  check('the hero film is the rift, and it does not loop', !film.loop && /^rift-/.test(film.src), JSON.stringify(film));

  await page.keyboard.press('Tab');
  const ctrl = await page.evaluate(() => ({ label: document.activeElement.getAttribute('aria-label'), pressed: document.activeElement.getAttribute('aria-pressed') }));
  check('then the film control, labelled for what it will do', /^(Pause|Play) the opening film$/.test(ctrl.label), JSON.stringify(ctrl));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({ paused: document.querySelector('[data-hero-video]').paused, pressed: document.querySelector('[data-video-toggle]').getAttribute('aria-pressed') }));
  check('Enter flips the control, and the film follows it', after.pressed !== ctrl.pressed && after.paused === (after.pressed === 'true'), JSON.stringify({ before: ctrl, after }));

  // Tab forward to the first gallery image and open it
  let opened = false;
  for (let i = 0; i < 20 && !opened; i++) {
    await page.keyboard.press('Tab');
    opened = await page.evaluate(() => document.activeElement.hasAttribute('data-lightbox-open'));
  }
  check('gallery images are reachable by keyboard', opened);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  const lb = await page.evaluate(() => ({ open: document.querySelector('[data-lightbox]').open, cap: document.querySelector('[data-lightbox-caption]').textContent }));
  check('Enter opens the lightbox on that image', lb.open && lb.cap === 'Lost Soul', JSON.stringify(lb));
  await page.keyboard.press('ArrowRight');
  const cap2 = await page.evaluate(() => document.querySelector('[data-lightbox-caption]').textContent);
  check('Arrow Right steps to the next image', cap2 === 'Battle Angel', cap2);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  const back = await page.evaluate(() => ({ open: document.querySelector('[data-lightbox]').open, focus: document.activeElement.getAttribute('data-lightbox-open') }));
  check('Escape closes it and returns focus to the image', !back.open && back.focus === '0', JSON.stringify(back));

  // Nav shows after the hero; in-page link moves focus to the section
  await page.evaluate(() => window.scrollTo(0, innerHeight * 1.2));
  await page.waitForTimeout(1200);
  const navShown = await page.evaluate(() => document.querySelector('[data-nav]').classList.contains('nav--visible'));
  check('sticky nav appears after scrolling past the hero', navShown);
  await page.click('.nav__links a[href="#trailer"]');
  await page.waitForTimeout(2600);
  const landed = await page.evaluate(() => ({ focus: document.activeElement.id, top: Math.round(document.querySelector('#trailer').getBoundingClientRect().top) }));
  check('nav link scrolls to its section and moves focus there', landed.focus === 'trailer' && Math.abs(landed.top) < 4, JSON.stringify(landed));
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
    descentHeight: document.querySelector('#descent').offsetHeight,
    line: getComputedStyle(document.querySelector('.descent__line .mask__in')).transform,
  }));
  check('reduced motion: no smooth scroll', !s.lenis && !s.motion, JSON.stringify({ lenis: s.lenis, motion: s.motion }));
  check('reduced motion: hero video not autoplayed, control offers Play', !s.videoSrc && s.toggle === 'Play the opening film', `${s.videoSrc} / ${s.toggle}`);
  check('reduced motion: wordmark, button visible at once; no dark intro', s.letters === '1' && s.cta === '1' && s.dark === '0', `${s.letters} ${s.cta} ${s.dark}`);
  check('reduced motion: embers off, and no grain layer on the page', s.embers === 'none' && s.grain === null, `${s.embers} ${s.grain}`);
  check('reduced motion: no veils, Descent not pinned, lines in place', s.veil === 'none' && s.descentHeight <= 900 && s.line === 'none', `${s.veil} ${s.descentHeight} ${s.line}`);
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
