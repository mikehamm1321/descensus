# Site redesign brief (December 2026)

One brief for every session working on the redesign. The lead session owns the art direction, reviews every
branch in a real browser and merges into `claude/site-aaa`. Nothing goes to `main` (production) without the
owner's approval.

## The idea

**The page is the descent.** It opens on where you are going, then a visitor falls there with Corvus:

| Act | What you see | Source | Colour |
|---|---|---|---|
| I. The Abyss | The burning tree over the chasm, the name of the game | In-engine loop | ember red on black |
| II. The fall | He waits in the rift, then steps off; you go over the edge after Him. The scroll is the fall | Cinematic (trailer opening) | gold light, black, then fire |
| III. Hades | The Abyss, Corvus, the four things you do, what waits below, the world | In-engine captures; St. Michael is a cinematic still and the lightning scroll a trailer clip | ember red, cold blue |
| IV. Light | Trailer, sign-up | Cinematic (the storm from the trailer's opening) and type | angelic gold |

## Decisions

- **Stack stays**: Vite, vanilla JS modules, GSAP/ScrollTrigger, Lenis. No framework, no 3D models in the browser.
  Text, links and buttons stay in the DOM; canvases only draw pictures.
- **Each visual feature owns one small canvas** that exists only while its section is near the viewport. No
  page-wide WebGL layer.
- **Sources.** In-engine screenshots and camera pans are the base. From the trailer only the cinematic opening may
  be used (Jerusalem, the cross, the light, the rift, the edge, the fall, the Abyss). Never the trailer's gameplay
  cuts, the running crowd, or the angel and demon fights: they are not final. The site must not rest on trailer
  material alone. One exception, asked for by name by the owner (Dec 10): the clip of Corvus using the lightning
  scroll, behind his second line.
- **Honesty.** The home page carries no `Cinematic` / `In-engine` tags any more: the owner had them removed as
  "bland definition notes" (Dec 10), so the page no longer says which pictures are captured in the game. This
  file's tables are the record of where each picture comes from. The press kit still holds in-engine captures
  only and says so.
- **Sharpness.** No grain or noise layer over the page. Never draw a picture larger than its pixels: no zooms or
  overscan beyond what the chosen source can cover at device pixel ratio 2. No AI upscaling of in-engine captures.
  One cinematic still is restored, not captured: see "St. Michael" under As built.
- **Motion.** Slow and heavy, one idea per section. Everything works with JavaScript off, with
  `prefers-reduced-motion` (stills, no canvases), on touch, and with Save-Data (no video, no sequences).
  Audio only after a click.
- **Budgets.** Largest Contentful Paint 2.5 s or better on a mid laptop; 60 fps on desktop while scrolling; canvas
  pixel ratio capped at 2 (1.5 on phones); canvases and videos pause when off screen or when the tab is hidden;
  nothing heavy loads before the hero has painted.
- **Controls.** Buttons and other controls are designed objects (forged metal, lit edge, a real pressed state),
  never flat default pills.

## As built (Dec 10, 2026)

Both helper branches are merged into `claude/site-aaa`; the branch awaits the owner's look at the Vercel preview.
The rows are in page order.

| Section | What it is | Files |
|---|---|---|
| Hero | The Abyss with the burning leaves (in-engine loop, the owner's choice for the top of the page); lit wordmark; two forged buttons. The picture fills the first screen; there is no strip of facts under it (the owner had it removed) | `src/js/hero.js`, `media/hero-*` |
| Sound | One ambience loop, off until someone presses a sound button (hero corner, top bar, phone menu); the file is not fetched before that | `src/js/sound.js`, `media/ambience.mp3` |
| The fall (`#descent`) | Pinned stage, frames drawn by scroll position: Christ floats in the golden rift as the first line rises, He steps off, the centurion follows, the chasm, the burning city, then a dissolve into the in-engine Abyss with its name. Three lines, one at a time. A hairline gauge on the right shows the depth. Only a coarse pass of the frames loads with the page; the rest starts on the first scroll | `src/js/fall.js`, `src/js/sequence.js`, `src/css/sections/fall.css`, `public/seq/fall/`, cut in `scripts/build-sequence.config.json` |
| Corvus | Pinned, three scenes, each a full-screen picture and one line of the owner's copy: the in-engine portrait (the camera pushes in on his face); the lightning scroll, a clip from the trailer that starts from its first frame each time its line comes on; the Lost Soul (in-engine). The line sits where the picture leaves room: left, foot, right; at the foot on a phone. No title, no labels | `src/js/corvus.js`, `src/css/sections/corvus.css`, `content.js` -> `corvus.scenes`, `media/lightning-*` |
| The Harrowing | The four deeds, I to IV, one at a time, each over its own picture (Anathema fight, St. Michael, the statue cavern, then the torch-lit passage running in-engine). Straight after Corvus: the owner calls these the best shots and most of the story. The last deed stays on stage as light comes down | `src/js/harrowing.js`, `src/css/sections/harrowing.css`, `media/harrowing-*` |
| What waits below | Three full-bleed entries, each a picture and one line with no name or number on screen: Goat Demon, Anathema (in-engine) and St. Michael (cinematic). Anathema holds the screen while its fire (the beam, `anathema-16`) takes the portrait's place, with no words over it | `src/js/below.js`, `content.js` -> `below.enemies` (`then` = the second picture) |
| The World | Five in-engine captures, pinned, cold to fire: one fills the screen at a time, scrolling dissolves to the next, and each is a slow camera move (on a phone it pans across the picture). Nothing is written on a picture. It closes the page's story: the last picture darkens, light comes down and the verse (1 Corinthians 15:55) stands alone | `src/js/world.js`, `src/css/sections/world.css`, `content.js` -> `world.shots`, `closing` |
| Trailer, Join | The trailer is one full-bleed picture that fades into the page above and below it (the storm over Golgotha from the trailer's opening, until the film exists; with a YouTube ID the player opens over it), then the sign-up in gold | `src/js/trailer.js`, `src/js/signup.js` |

Second pass, same day (owner approved the plan after a review of the first build):

- **Combat captures.** The Drive folder "Screenshots Combat" holds 38 more in-engine captures at 5102 x 2942. Eleven
  are on the site (`scripts/build-images.mjs` -> `SHOTS`; the slug keeps the file's own number). The goat enemy is
  named "Goat Demon" on the page until the team gives it a name.
- **Battle Angel is gone everywhere**, including the press kit, which now lists ten in-engine screenshots
  (`PRESS_SHOTS`, same order as `content.js` -> `press.screenshots`).
- **Press downloads.** `public/press/screenshots/` was ignored by git (a bare `screenshots` line in `.gitignore`),
  so the single "Download JPG" links were 404 on the live site while the ZIP worked. The folder is tracked now.
- **Stale media.** `/img`, `/media` and `/seq` are served as immutable for a year, and file names do not change when
  a picture is re-encoded. Every such URL now carries `?v=<hash of all media>` (`vite.config.js` -> `mediaVersion`,
  `asset()` in `src/templates/partials.js` and `src/js/media.js`), so a returning visitor always gets the new file.
- **Ambience.** `media/ambience.mp3` is mixed from the trailer's own sound files (the score bed, wind, embers and
  a low drone) into a 37 s seamless loop. The file repeats a quarter second of itself at each end and is played
  through Web Audio between those points (`data-loop`), because an MP3 in `<audio loop>` leaves a gap.
- **A 404 page** in the site's look (`public/404.html`).
- **Show, don't tell** (owner, after seeing this pass): no title card names an enemy or Corvus. Each enemy is
  its picture, a numeral and its one line; Corvus is his portrait with "You are Corvus" as a small line above
  the words. The names stay in `content.js` for screen readers (visually hidden headings) and the press kit.
  Do not bring the big name titles back.

Third pass, same day (the owner, after walking the preview on his phone):

- **No facts strip.** The genre, platform, engine and release line under the hero is gone; the hero fills the
  first screen again. The press kit keeps its fact sheet.
- **The World is a pinned sequence, not a gallery.** He asked for "the cinematic scroll like the last section"
  in place of "boxes with static photos". Six shots, not eight: each adds three quarters of a screen of
  scrolling, and two of the eight repeated a neighbour (goat-03, anathema-17; their files stay for the press kit
  and for a swap in `content.js`). The lightbox went with the boxes: every picture is already full screen.
  The pinned shots do not use the depth effect (six WebGL canvases on one stage would cost too much); the
  scripted camera move replaces it.
- **Corvus speaks in sentences.** The gear list and call-outs ("a laundry list of info") are gone. His copy is
  the owner's, with punctuation only: play as Corvus, a first-century Roman centurion; overcome the darkness of
  Hades and the darkness within; face the demons and your inner shadow to redeem yourself and others. "Legionary"
  became "centurion" wherever the page describes him. Do not bring labels or lists back onto the picture.
- The small name at the head of a pinned stage (`.pin-title` in `base.css`) is shared by The World and The Harrowing.

Fourth pass, Dec 10 (the owner, after walking the third pass on a desktop):

- **No source tags, no captions.** "Cinematic" in the corner and "anywhere there are bland definition notes like
  that" are gone: the `Cinematic` / `In-engine` tags everywhere, the captions in The World (no invented place
  names either), and the numerals on the enemies, which would have fought with I to IV. Do not bring them back.
  The pinned sequences show where you are with small marks instead (`.ticks` in `base.css`).
- **A picture per line for Corvus.** His second line ("using the power of prayer") plays the clip of him using
  the lightning scroll; his third ("Face demons of the deep") shows the Lost Soul, which left What Waits Below
  with its own line.
- **The order follows the story.** The I to IV sequence moved from the foot of the page to straight after
  Corvus. Anathema's fire sits directly under the first Anathema picture, as one pinned dissolve.
- **No picture twice, and no dull ones.** The goat demons in the street (`goat-04`) had been used twice and is
  now nowhere on the home page; the cold courtyard (`goat-01`) is deleted. The World got the goat hurling fire
  (`goat-14`) and the street in flames (`goat-03`). `scripts/check.mjs` fails if a picture is used twice.
- **The verse closes the story.** It moved from the Harrowing (now mid-page) to the end of The World, the last
  thing before the trailer. This was the lead's call, not the owner's; it is one key in `content.js` (`closing`).
- The marks and the clip follow the timeline, not the scroll: a scrubbed timeline trails the scroll, so reading
  its time in ScrollTrigger's `onUpdate` leaves them one step behind when the scrolling stops. Use the timeline's
  own `onUpdate`.

**St. Michael** replaced the earlier Battle Angel on the home page (owner's direction, Dec 9). There is no in-engine
capture of him yet, so both pictures come from the cinematics:

- `st-michael` (The Harrowing, "Summon angels"): the frame at 3.6 s of `michael_close_ue_t1.mp4` (trailer clips folder) at its native
  2560 x 1440, untouched.
- `st-michael-shrine` (What Waits Below): the frame at 3.0 s of `michael_shrine_ue_t2.mp4`, which is only
  1920 x 1080. It was restored to
  3840 x 2160 with an image model (Seedream 5.5 on Higgsfield), given the frame and the close-up as the reference
  for his face and armor and told to change nothing. Checked against the source at full size: same composition,
  lion breastplate, gold-tipped wings, sword and pose; the face is sharper and the halo reads as his ring instead of
  a glow. A plain 4K upscaler was tried first and rejected: it redrew his face and the lion.
- An in-engine capture of St. Michael should replace both when one exists. He is not in the press kit, which
  holds in-engine captures only.

**The lightning scroll** (`media/lightning-*`, Corvus's second line) is two trailer clips joined with a half-second
dissolve: the cast (`cast_minimax_h3_t1.mp4`, 2560 x 1440, its first 3.25 s) and the strike
(`strike_seedance_2_5_t1.mp4`, 1920 x 1080, from 0.17 s to 3.6 s, enlarged to match). Built by
`scripts/build-video.sh lightning`; its poster is the cast at 2.25 s. Both clips were made with video models
(their file names say which), not captured in the game, and this is the only place the page uses the trailer
beyond its opening.

Known limits: the cinematic clips are 1080p (1440p for the chasm), so the fall is softer than the 4K stills on a
dense screen; nothing is enlarged in the build except the strike half of the lightning clip. The fall needs AVIF (Safari 16+); older browsers get
the storyboard. One shot of the trailer's fall has a glitch in its first second (the shield turns into a white
sheet), so the cut enters that clip at 1.15 s.

## Who owns what

| Part | Branch | Files it may touch |
|---|---|---|
| Lead: art direction, tokens, hero, the fall's choreography, every section's layout and copy, media pipeline | `claude/site-aaa` | everything not listed below |
| Depth stills (pictures that move through their own depth) | `claude/depth-stills` | `src/js/depth.js`, `scripts/build-depth.*`, `public/img/depth/`, `dev/depth.html` |
| Scroll sequence engine (frames drawn to a canvas by scroll position) | `claude/fall-sequence` | `src/js/sequence.js`, `scripts/build-sequence.*`, `public/seq/`, `dev/sequence.html` |

A helper session creates only the files in its row. It does not edit `main.css`, `base.css`, the templates,
`content.js`, `main.js` or `package.json` scripts; if it needs a change there, it says so in its report and the
lead makes it. New dependencies need a reason in the report.

## Module contracts

### `src/js/depth.js`

```js
import { initDepth } from './depth.js';
const stop = initDepth(document, { reduced });   // returns a function that tears everything down
```

- Finds every element with `data-depth="/img/depth/<slug>.webp"` that wraps a `<picture>`. The `<img>` stays in
  the page for layout, alt text and fallback.
- When the element comes within one viewport of the screen, and the device can do it, it lays a canvas exactly over
  the image (same `object-fit: cover` and `object-position`), draws the image's `currentSrc` displaced by the depth
  map, then fades the canvas in. Near things move more than far things.
- Movement comes from three inputs, all small and eased: the pointer, the scroll position of the element in the
  viewport, and a slow idle drift. `data-depth-strength` (default 1) scales it. The picture never shows an edge
  and never tears: keep the shift under about 1.5% of the width and soften the depth map at silhouettes.
- No canvas at all when: reduced motion, Save-Data, no WebGL, or the image has not loaded. Stops drawing when off
  screen or the tab is hidden. Releases its textures when the element is two viewports away.
- `scripts/build-depth.*` makes the depth maps from the full-size masters (near = white), about 1024 px wide,
  8-bit, small files. Document the exact command at the top of the script.

### `src/js/sequence.js`

```js
import { createSequence } from './sequence.js';
const seq = createSequence(canvas, { manifest: '/seq/fall/manifest.json', focus: [0.5, 0.5] });
seq.load();              // starts fetching; resolves seq.ready when enough frames are in to scrub
seq.setProgress(0.42);   // 0..1 across the whole sequence; call from a ScrollTrigger onUpdate
seq.destroy();
```

- The manifest lists the frame files for each width, the frame count and the frame rate they were made at.
- Draws cover-fit with a focal point, at the canvas's real pixel size (pixel ratio capped as above), and redraws on
  resize. Picks the width that covers the canvas without upscaling when one exists.
- Loads coarse to fine (every 8th frame, then 4th, then all), nearest frames to the current position first, and
  always draws the nearest loaded frame so the picture never goes blank. Optional cross-blend between neighbouring
  frames so fewer frames still look fluid.
- Memory stays bounded: do not hold hundreds of decoded bitmaps.
- `scripts/build-sequence.*` cuts frames from clips given as `file`, `in` and `out` seconds, at each width, and
  writes the manifest. Measure and report bytes per width, decode time per frame and frames per second while
  scrubbing.

## Checks before pushing

- `npm run build` passes in `site/`.
- The dev page for the module works at 1440 x 900 at pixel ratio 2, at 390 x 844 touch, and with reduced motion
  (headless Chromium is installed; pass `executablePath` if the project's Playwright wants another build).
- Screenshots of the result are in the report, not in git.

## How to report

Push the branch, then send the lead one message: what was built, the numbers measured, what does not work yet,
and anything that needs a change in a file the lead owns.
