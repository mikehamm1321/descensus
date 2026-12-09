# DESCENSUS: official site

Vite + vanilla JS, GSAP/ScrollTrigger, Lenis. Two pages: `/` and `/press/`.

## Edit words and links

Everything a visitor reads lives in **`content.js`**: tagline, story lines, enemy lines, captions, the Steam URL,
the YouTube trailer ID, the signup endpoint, social links, the press fact sheet and contact email.
Save the file and the dev server reloads. The HTML is generated from it at build time.

Placeholders still to swap:

| What | Key in `content.js` |
|---|---|
| Steam store link | `wishlist.url` |
| Trailer (paste the YouTube ID; the "coming soon" loop is replaced by a click-to-play player) | `trailer.youtubeId` |
| Signup endpoint (Formspree or Buttondown; field name is `email`) | `join.formEndpoint` |
| Instagram / YouTube / TikTok / Reddit | `join.social` |
| Press contact | `press.contactEmail` |
| Public domain (share previews, sitemap) | `site.url` |
| Optional ambience track for the sound toggle (hidden while empty) | `hero.ambience` |

## Run

```bash
npm install
npm run dev        # http://localhost:5183
npm run build      # outputs dist/, ready for any static host
npm run preview    # serves dist/ on http://localhost:4183
```

## Media

All imagery and video come from `../Descensus Assets` (in-engine captures only).
`npm run media` regenerates everything in `public/`:

- `scripts/build-video.sh`: hero loop from Pan_2 (1.5s dissolve seam, 30fps, 1080p + 1440p in AV1, VP9, H.264),
  trailer placeholder from Pan_3 (cut at 5.35s, before the whip into the candles), press flythrough from Pan_1.
- `scripts/build-images.mjs`: AVIF/WebP srcsets for every screenshot, poster frames, 4K press JPGs + ZIP,
  typeset logo (SVG/PNG), share image, favicon, grain tile, self-hosted fonts.

## Checks

```bash
node scripts/shoot.mjs screenshots/out 1440 900   # section-by-section screenshots (dev server running)
node scripts/check.mjs                            # keyboard, reduced motion, menu, signup (preview server running)
```

Both scripts use the Chromium revision pinned by Playwright. After `npm ci`, run `npx playwright install chromium` if that revision is missing from the browser cache.
