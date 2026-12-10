# DESCENSUS: official site

Vite + vanilla JS, GSAP/ScrollTrigger, Lenis. Two pages: `/` and `/press/`.

## Edit words and links

Everything a visitor reads lives in **`content.js`**: tagline, story lines, enemy lines, the closing verse, the Steam URL,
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

Masters are never in this repo (it is public): the 4K in-engine captures and the cinematic clips live in Drive.
Only the optimized results in `public/` are committed. The home page does not label its pictures (the owner had
the Cinematic / In-engine tags removed); `docs/REDESIGN.md` records where each one comes from, and the press kit
holds in-engine captures only.

| Script | Makes | Needs |
|---|---|---|
| `node scripts/build-images.mjs [images posters press brand]` | AVIF/WebP/JPG srcsets up to 3840 px for every screenshot and the two St. Michael stills, poster frames, 4K press JPGs + ZIP (in-engine screenshots only), logo, share image, favicon, fonts. Writes `src/generated/images.json`. Run one stage at a time; `ONLY=slug,slug` limits the `images` stage to some pictures. The `press` stage rebuilds `public/press/screenshots/` and the ZIP from `PRESS_SHOTS` and needs every one of those masters. | `SRC=<folder with the PNG masters>` |
| `sh scripts/build-video.sh [hero harrowing lightning trailer press]` | `hero` = the Abyss loop at the top (Pan_2; 1440/1080/720), `harrowing` = the torch-lit passage behind The Harrowing (Pan_1 at half speed), `lightning` = Corvus using the lightning scroll (two trailer clips joined), `trailer` = the placeholder loop (the storm from the trailer's opening), `press` = the download. AV1, VP9 and H.264 each. Also writes the poster frames `build-images.mjs posters` picks up. | `SRC=<Pan_1..4.mp4>`, `CINE=<cinematic clips>` |
| `node scripts/build-sequence.mjs --clips <folder>` (or `SEQ_CLIPS=<folder> npm run seq`) | The fall: the frames the page plays by scroll position (`public/seq/fall/`: a 1920 and a 1280 set, a portrait set for phones, stills, `manifest.json`). The cut is `scripts/build-sequence.config.json`: clips, in and out points, which frames to keep. | the cinematic clips, ffmpeg |
| `python3 -I scripts/build-depth.py --masters <dir> --model <model.onnx>` | Depth maps (`public/img/depth/<slug>.webp`) that let a still move a little through its own depth. A still without a map simply stays still. | the PNG masters named `<slug>.png`, Depth Anything V2 small (ONNX) |

Order when a master changes: video (it writes poster frames), then images, then depth. `npm run media` runs images
and video with the default paths.

How the page uses them:

- **Hero**: `media/hero-*` (the in-engine Abyss, looping), chosen by screen size and codec support in
  `src/js/hero.js` and `src/js/media.js`.
- **The fall** (`#descent`): `src/js/sequence.js` draws the frame set that fits the screen into a canvas;
  `src/js/fall.js` ties it to the scroll and times the lines from the manifest's segments. To change which line sits
  over which shot, edit `FALL_CUES` in `src/templates/home.js`. With reduced motion, Save-Data or no script the
  section is a storyboard of the stills instead.
- **Stills** (Corvus, enemies, the Abyss): `src/js/depth.js`, only where WebGL runs on a real GPU. Open
  any page with `?soft=1` to force it in a headless or remote browser.
- **Corvus**, **The Harrowing** and **The World** are pinned: the section is several screens tall, its stage
  sticks, and a scrubbed timeline does the rest. `src/js/corvus.js`: one scene per entry in `content.js` ->
  `corvus.scenes`, each a picture (`image`) or a clip (`video` and `poster`) and one line, with `place` saying
  where the line sits (`left`, `right` or `foot`); a clip plays only while its scene is on stage. `src/js/world.js`:
  one full-screen picture per entry in `world.shots`, with a camera move that pans on tall screens, then the
  verse in `closing` over the last one. Each scene or picture adds about three quarters of a screen of scrolling.
  With reduced motion or no script the scenes, deeds and pictures run down the page and no clip is fetched.
- **What Waits Below**: `src/js/below.js`. An enemy with a `then` picture in `content.js` holds the screen while
  that picture takes the first one's place.
- **The Harrowing**: `media/harrowing-*` through `src/js/loops.js`, which plays a loop only while it is on screen.
- **Sound**: `media/ambience.mp3` through `src/js/sound.js`, only after someone presses a sound button. It is a
  loop with a quarter second of itself repeated at each end; `content.js` -> `hero.ambienceLoop` says where the
  loop starts and how long it is. Empty `hero.ambience` to remove the buttons.
- **Cache**: `/img`, `/media` and `/seq` are cached for a year, so every URL to them carries `?v=` and a hash of
  all the media (worked out at build time in `vite.config.js`). Nothing to do by hand: re-encode a file, build,
  and visitors get it.
- **St. Michael** (`st-michael`, `st-michael-shrine`): stills from the cinematics. They are not in the press kit.

## Checks

```bash
node scripts/shoot.mjs screenshots/out 1440 900   # section-by-section screenshots (dev server running)
node scripts/check.mjs                            # first screen, media versions, keyboard, sound, no labels, section order, every pinned sequence, reduced motion, the fall, menu, signup (preview server running)
```

Both use the Playwright Chromium already on this machine.
