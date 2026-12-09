# Site redesign brief (December 2026)

One brief for every session working on the redesign. The lead session owns the art direction, reviews every
branch in a real browser and merges into `claude/site-aaa`. Nothing goes to `main` (production) without the
owner's approval.

## The idea

**The page is the descent.** A visitor falls with Corvus, in the order the story happens:

| Act | What you see | Source | Colour |
|---|---|---|---|
| I. Above | Golgotha under the storm, the light | Cinematic (trailer opening) | storm grey, gold light |
| II. The fall | The earth opens; you go over the edge after Him. The scroll is the fall | Cinematic | black, lightning, then fire |
| III. Hades | The Abyss, Corvus, what waits below, the four things you do | In-engine captures | ember red, cold blue |
| IV. Light | Trailer, sign-up | In-engine and type | angelic gold |

## Decisions

- **Stack stays**: Vite, vanilla JS modules, GSAP/ScrollTrigger, Lenis. No framework, no 3D models in the browser.
  Text, links and buttons stay in the DOM; canvases only draw pictures.
- **Each visual feature owns one small canvas** that exists only while its section is near the viewport. No
  page-wide WebGL layer.
- **Sources.** In-engine screenshots and camera pans are the base. From the trailer only the cinematic opening may
  be used (Jerusalem, the cross, the light, the rift, the edge, the fall, the Abyss). Never the trailer's gameplay
  cuts, the running crowd, or the angel and demon fights: they are not final. The site must not rest on trailer
  material alone.
- **Honesty.** Every moving or still picture is tagged `Cinematic` or `In-engine` where a visitor could mistake one
  for the other. Nothing generated is presented as gameplay.
- **Sharpness.** No grain or noise layer over the page. Never draw a picture larger than its pixels: no zooms or
  overscan beyond what the chosen source can cover at device pixel ratio 2. No AI upscaling of in-engine captures.
- **Motion.** Slow and heavy, one idea per section. Everything works with JavaScript off, with
  `prefers-reduced-motion` (stills, no canvases), on touch, and with Save-Data (no video, no sequences).
  Audio only after a click.
- **Budgets.** Largest Contentful Paint 2.5 s or better on a mid laptop; 60 fps on desktop while scrolling; canvas
  pixel ratio capped at 2 (1.5 on phones); canvases and videos pause when off screen or when the tab is hidden;
  nothing heavy loads before the hero has painted.
- **Controls.** Buttons and other controls are designed objects (forged metal, lit edge, a real pressed state),
  never flat default pills.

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
