// Walks the page section by section and saves viewport screenshots for review.
//   node scripts/shoot.mjs <outDir> [width] [height] [baseUrl]
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const [OUT = 'screenshots', W = '1440', H = '900', BASE = 'http://localhost:5183'] = process.argv.slice(2);
const width = +W, height = +H;
const mobile = width < 768;
await mkdir(OUT, { recursive: true });

// CHROMIUM=/path/to/chromium uses a browser other than the one this Playwright version downloads.
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({
  viewport: { width, height },
  deviceScaleFactor: mobile ? 3 : 1,
  isMobile: mobile,
  hasTouch: mobile,
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

const snap = (name) => page.screenshot({ path: `${OUT}/${width}-${name}.png` });
const top = (sel, frac = 0) => page.evaluate(([s, f]) => {
  const el = document.querySelector(s);
  return Math.round(el.getBoundingClientRect().top + scrollY + f * (el.offsetHeight - innerHeight));
}, [sel, frac]);
const go = async (y, wait = 2600) => {
  const from = await page.evaluate(() => scrollY);
  for (let i = 1; i <= 14; i++) {
    await page.evaluate((v) => window.scrollTo(0, v), Math.round(from + ((y - from) * i) / 14));
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(wait);
};

await page.goto(BASE + '/', { waitUntil: 'load' });
await page.waitForTimeout(4500);
await snap('01-hero');
await go(await top('#descent', 0.12)); await snap('02-descent-a');
await go(await top('#descent', 0.92)); await snap('03-descent-b');
await go(await top('#world')); await snap('04-world-a');
await go((await top('.shot--angel')) - height * 0.12); await snap('05-world-b');
await go(await top('#below')); await snap('06-below-title');
await go(await top('.foe--left')); await snap('07-anathema');
await go(await top('.foe--right')); await snap('08-lost-soul');
await go(await top('#trailer')); await snap('09-trailer');
await go(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)); await snap('10-join-footer');

await page.goto(BASE + '/press/', { waitUntil: 'load' });
await page.waitForTimeout(800);
await snap('11-press');
await page.screenshot({ path: `${OUT}/${width}-12-press-full.png`, fullPage: true });

await browser.close();
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors');
