// Converts the in-engine screenshots and video posters into responsive AVIF/WebP,
// builds the press-kit downloads, and typesets the logo, share image and favicon.
//
//   node scripts/build-images.mjs                 (everything)
//   node scripts/build-images.mjs posters brand   (only some stages: images, posters, press, brand)
//   SRC=/path/to/masters node scripts/build-images.mjs images
//   ONLY=st-michael,st-michael-shrine SRC=... node scripts/build-images.mjs images   (only some pictures)
//   ONLY=trailer-poster node scripts/build-images.mjs posters                        (only one poster)
import { mkdir, readFile, writeFile, copyFile, access, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import sharp from 'sharp';
import opentype from 'opentype.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = process.env.SRC || path.resolve(ROOT, '../Descensus Assets');
const IMG = path.join(ROOT, 'public/img');
const PRESS = path.join(ROOT, 'public/press');
const FONTS = path.join(ROOT, 'public/fonts');
const MANIFEST = path.join(ROOT, 'src/generated/images.json');

// 3840 is for full-bleed frames on high-density screens: a 1440 px wide laptop at 2x asks for 2880 px,
// and the old 2560 px ceiling was being stretched.
const WIDTHS = [640, 1024, 1600, 2560, 3840];
const FALLBACK_WIDTH = 1600;

// slug -> source file in "Descensus Assets" (the name in Drive first, then the name an older download had)
const SHOTS = {
  'abyss': ['Descensus_Screenshot_Abyss.png', 'Descensus_Screenshot_Abyss(4).png'],
  'anathema': ['Descensus_Screenshot_Anathema.png', 'Descensus_Screenshot_Anathema(1).png'],
  'corvus-01': ['Descensus_Screenshot_Corvus_Armor_01.png'],
  'corvus-02': ['Descensus_Screenshot_Corvus_Armor_02.png'],
  'lost-soul': ['Descensus_Screenshot_Lost_Soul_01.png'],
  // From the "Screenshots Combat" folder in Drive (same 5102 x 2942 captures); the number is the file's own.
  'anathema-06': ['Combat_Anathema_06.png'],
  'anathema-07': ['Combat_Anathema_07.png'],
  'anathema-16': ['Combat_Anathema_16.png'],
  'anathema-17': ['Combat_Anathema_17.png'],
  'goat-02': ['Combat_Goat_Enemy_02.png'],
  'goat-03': ['Combat_Goat_Enemy_03.png'],
  'goat-04': ['Combat_Goat_Enemy_04.png'],
  'goat-08': ['Combat_Goat_Enemy_08.png'],
  'goat-14': ['Combat_Goat_Enemy_14.png'],
  'lost-soul-05': ['Combat_Lost_Soul_05.png'],
  'lost-soul-06': ['Combat_Lost_Soul_06.png'],
};

// The press kit's screenshots, in the order of content.js -> press.screenshots (all in-engine).
const PRESS_SHOTS = ['abyss', 'anathema', 'goat-08', 'lost-soul', 'anathema-06', 'goat-04', 'goat-02', 'anathema-17', 'corvus-01', 'corvus-02'];

// Stills from the cinematics, not captured in-engine. The page labels them "Cinematic", and they stay out
// of the press kit, whose screenshots are all in-engine.
//   st-michael         a frame of the St. Michael close-up clip (2560 x 1440), untouched
//   st-michael-shrine  a frame of the shrine clip (1920 x 1080) restored to 3840 x 2160; see docs/REDESIGN.md
const CINEMATIC = {
  'st-michael': ['Descensus_Cinematic_St_Michael.png'],
  'st-michael-shrine': ['Descensus_Cinematic_St_Michael_Shrine.png'],
};
const SOURCES = { ...SHOTS, ...CINEMATIC };

// Dark, smooth frames show compression first. Measured on these captures at 2560 px against the masters:
// AVIF quality 52 with 4:2:0 colour gave 37 to 40 dB; quality 70 with full-resolution colour gives 42 to 44 dB.
// The 3840 px files are only fetched by dense screens, where a slightly lower quality is not visible.
const QUALITY = { avif: 70, avifLarge: 64, webp: 84, jpg: 84 };

const POSTERS = {
  // First frames of the loops: the picture each video fades in over.
  'hero-poster': { file: path.join(ROOT, 'scripts/.hero-poster.png'), widths: [960, 1600, 2560] },
  'harrowing-poster': { file: path.join(ROOT, 'scripts/.harrowing-poster.png'), widths: [960, 1600, 2560] },
  // Not a first frame: the sword raised with lightning on it, standing in for the lightning clip.
  'lightning-poster': { file: path.join(ROOT, 'scripts/.lightning-poster.png'), widths: [960, 1600, 2560] },
  // Full-bleed since the trailer section lost its frame, so it goes up to the clip's own 1920 px.
  'trailer-poster': { file: path.join(ROOT, 'scripts/.trailer-poster.png'), widths: [960, 1600, 1920] },
};

const exists = (p) => access(p).then(() => true, () => false);

async function master(slug) {
  for (const name of SOURCES[slug]) {
    const file = path.join(SRC, name);
    if (await exists(file)) return file;
  }
  throw new Error(`No master for "${slug}" in ${SRC} (looked for ${SOURCES[slug].join(', ')})`);
}

async function loadManifest() {
  try { return JSON.parse(await readFile(MANIFEST, 'utf8')); } catch { return {}; }
}

async function responsive(slug, input, widths, q = QUALITY) {
  const meta = await sharp(input).metadata();
  const ratio = meta.height / meta.width;
  const out = [];
  for (const w of widths.filter((w) => w <= meta.width)) {
    const base = sharp(input).resize({ width: w, kernel: 'lanczos3' });
    // The 3840 px encode is most of the run time; one notch less effort there costs a few percent in bytes.
    const large = w > 2560;
    await base.clone().avif({ quality: large ? q.avifLarge : q.avif, effort: large ? 4 : 6, chromaSubsampling: '4:4:4' }).toFile(path.join(IMG, `${slug}-${w}.avif`));
    await base.clone().webp({ quality: q.webp, effort: 5, smartSubsample: true }).toFile(path.join(IMG, `${slug}-${w}.webp`));
    out.push(w);
  }
  const fb = Math.min(FALLBACK_WIDTH, Math.max(...out));
  await sharp(input).resize({ width: fb, kernel: 'lanczos3' }).jpeg({ quality: q.jpg, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(path.join(IMG, `${slug}-${fb}.jpg`));
  return { widths: out, fallback: fb, width: meta.width, height: meta.height, ratio: +ratio.toFixed(4) };
}

const only = (process.env.ONLY || '').split(',').filter(Boolean);

async function stageImages(manifest) {
  for (const slug of Object.keys(SOURCES)) {
    if (only.length && !only.includes(slug)) continue;
    manifest[slug] = await responsive(slug, await master(slug), WIDTHS);
    console.log('img', slug, manifest[slug].widths.join(','));
  }
}

async function stagePosters(manifest) {
  for (const [slug, { file, widths }] of Object.entries(POSTERS)) {
    if (only.length && !only.includes(slug)) continue;
    if (!(await exists(file))) { console.warn('skip', slug, '(run build-video.sh first)'); continue; }
    // Dark frames band easily; a touch more quality keeps the gradients smooth.
    manifest[slug] = await responsive(slug, file, widths, { ...QUALITY, avif: 74, webp: 86 });
    console.log('poster', slug, manifest[slug].widths.join(','));
  }
}

async function stagePress() {
  const dir = path.join(PRESS, 'screenshots');
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const files = [];
  for (const slug of PRESS_SHOTS) {
    const name = `descensus-${slug}.jpg`;
    await sharp(await master(slug)).resize({ width: 3840 }).jpeg({ quality: 88, mozjpeg: true }).toFile(path.join(dir, name));
    files.push(name);
  }
  const zip = path.join(PRESS, 'descensus-screenshots.zip');
  await rm(zip, { force: true });
  execFileSync('zip', ['-q', '-j', zip, ...files.map((f) => path.join(dir, f))]);
  console.log('press', files.length, 'screenshots + zip');
}

// ---------------------------------------------------------------------------
// Typeset brand files from the real fonts (no generated imagery).
// ---------------------------------------------------------------------------
const fontFile = (pkg, name) => path.join(ROOT, 'node_modules/@fontsource', pkg, 'files', name);

function textPath(font, text, size, tracking) {
  let x = 0;
  const parts = [];
  for (const ch of text) {
    const glyph = font.charToGlyph(ch);
    parts.push(glyph.getPath(x, 0, size).toPathData(2));
    x += (glyph.advanceWidth / font.unitsPerEm) * size + tracking * size;
  }
  const advance = x - tracking * size; // no tracking after the last letter
  const box = font.getPath(text, 0, 0, size).getBoundingBox();
  return { d: parts.join(''), width: advance, top: box.y1, bottom: box.y2 };
}

export const LOGO_WEIGHT = 700;

async function stageBrand() {
  await mkdir(PRESS, { recursive: true });
  const cinzel = opentype.parse((await readFile(fontFile('cinzel', `cinzel-latin-${LOGO_WEIGHT}-normal.woff`))).buffer);
  const spectral = opentype.parse((await readFile(fontFile('spectral', 'spectral-latin-300-italic.woff'))).buffer);

  // Logo: DESCENSUS, tracked like the hero inscription.
  const size = 200;
  const mark = textPath(cinzel, 'DESCENSUS', size, 0.2);
  const pad = 40;
  const w = Math.ceil(mark.width + pad * 2);
  const h = Math.ceil(mark.bottom - mark.top + pad * 2);
  const logoSvg = (fill) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><title>Descensus</title>` +
    `<path fill="${fill}" transform="translate(${pad} ${pad - mark.top})" d="${mark.d}"/></svg>`;
  for (const [name, fill] of [['bone', '#e8dfd2'], ['black', '#0a0807'], ['ember', '#e65a25']]) {
    const svg = logoSvg(fill);
    await writeFile(path.join(PRESS, `descensus-logo-${name}.svg`), svg);
    await sharp(Buffer.from(svg), { density: 72 * (4000 / w) }).resize({ width: 4000 }).png().toFile(path.join(PRESS, `descensus-logo-${name}.png`));
  }

  // Share image: Anathema screenshot + wordmark + tagline, 1200x630.
  const W = 1200, H = 630;
  const og = textPath(cinzel, 'DESCENSUS', 92, 0.2);
  const tag = textPath(spectral, 'The Harrowing of Hades', 40, 0);
  const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0a0807" stop-opacity=".15"/>
        <stop offset=".45" stop-color="#0a0807" stop-opacity=".35"/>
        <stop offset="1" stop-color="#0a0807" stop-opacity=".92"/>
      </linearGradient>
      <radialGradient id="vig" cx=".5" cy=".45" r=".75">
        <stop offset=".55" stop-color="#0a0807" stop-opacity="0"/>
        <stop offset="1" stop-color="#0a0807" stop-opacity=".85"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#fade)"/>
    <rect width="100%" height="100%" fill="url(#vig)"/>
    <path fill="#e8dfd2" transform="translate(${(W - og.width) / 2} ${470 - og.bottom})" d="${og.d}"/>
    <rect x="${W / 2 - 120}" y="492" width="240" height="1" fill="#d9b46a" opacity=".8"/>
    <path fill="#cfc4b5" transform="translate(${(W - tag.width) / 2} 552)" d="${tag.d}"/>
  </svg>`;
  await sharp(await master('anathema'))
    .resize(W, H, { fit: 'cover', position: 'attention' })
    .modulate({ brightness: 0.9 })
    .composite([{ input: Buffer.from(ogSvg) }])
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(path.join(ROOT, 'public/og-image.jpg'));

  // Favicon: a carved D on the void.
  const d = textPath(cinzel, 'D', 46, 0);
  const favSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0a0807"/>` +
    `<path fill="#e8dfd2" transform="translate(${(64 - d.width) / 2} ${32 - (d.top + d.bottom) / 2})" d="${d.d}"/>` +
    `<rect x="14" y="52" width="36" height="2" fill="#e65a25"/></svg>`;
  await writeFile(path.join(ROOT, 'public/favicon.svg'), favSvg);
  await sharp(Buffer.from(favSvg), { density: 72 * 3 }).resize(180, 180).png().toFile(path.join(ROOT, 'public/apple-touch-icon.png'));
  await sharp(Buffer.from(favSvg), { density: 72 }).resize(32, 32).png().toFile(path.join(ROOT, 'public/favicon-32.png'));

  // Self-host the exact font files the CSS asks for, so the wordmark face can be preloaded.
  await mkdir(FONTS, { recursive: true });
  const fonts = [
    ['cinzel', `cinzel-latin-${LOGO_WEIGHT}-normal.woff2`],
    ['cinzel', 'cinzel-latin-500-normal.woff2'],
    ['cinzel', 'cinzel-latin-900-normal.woff2'],
    ['spectral', 'spectral-latin-300-normal.woff2'],
    ['spectral', 'spectral-latin-300-italic.woff2'],
  ];
  for (const [pkg, f] of fonts) await copyFile(fontFile(pkg, f), path.join(FONTS, f));
  console.log('brand: logo, og-image, favicon, fonts');
}

const stages = { images: stageImages, posters: stagePosters, press: stagePress, brand: stageBrand };
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(stages);
await mkdir(IMG, { recursive: true });
await mkdir(path.dirname(MANIFEST), { recursive: true });
const manifest = await loadManifest();
for (const s of wanted) await stages[s](manifest);
await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
