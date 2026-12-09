/**
 * Scroll sequence: frames drawn to one canvas by scroll position.
 *
 *   const seq = createSequence(canvas, { manifest: '/seq/fall/manifest.json', focus: [0.5, 0.5] });
 *   seq.load();              // starts fetching; seq.ready resolves once the sequence can be scrubbed
 *   seq.setProgress(0.42);   // 0..1 across the whole sequence (call from a ScrollTrigger onUpdate)
 *   seq.destroy();
 *
 * - Picks the frame set (see scripts/build-sequence.mjs) that covers the canvas with the least upscaling, then
 *   the fewest pixels; re-picks on resize. The canvas's backing store is never larger than the frames (the
 *   browser scales the rest), with pixel ratio capped at 2, or 1.5 on phones.
 * - Loads coarse to fine (every 16th file, then 8th, 4th, 2nd, all), the files next to the current position
 *   first. Keeps the compressed files (a few MB) and only a handful of decoded bitmaps, nearest first.
 *   With options.eager = n only the first n of those levels load (plus the files around the position) until
 *   seq.loadAll() is called: the first screen of a page should not pay for a film nobody has scrolled to yet.
 * - Draws the two loaded files around the position and dissolves between them by the fraction, so missing or
 *   skipped frames read as a dissolve, never as a blank or a jump. Joins between clips are dissolves baked into
 *   the frames by the build.
 * - Draws nothing while the canvas is off screen or the tab is hidden, and stops fetching while hidden.
 */

const LEVELS = [16, 8, 4, 2, 1];
const FETCHES = 6;
const DECODES = 2;
const DECODED_BYTES = 100 * 1024 * 1024; // decoded bitmaps held at once (RGBA)

const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;

export function createSequence(canvas, options = {}) {
  const { focus = [0.5, 0.5], blend = true } = options;
  let maxLevel = Number.isFinite(options.eager) ? options.eager - 1 : LEVELS.length - 1;
  const ctx = canvas.getContext('2d', { alpha: false });
  const abort = new AbortController();

  let resolveReady, rejectReady;
  const ready = new Promise((res, rej) => { resolveReady = res; rejectReady = rej; });
  ready.catch(() => {}); // callers who never await it should not see an unhandled rejection

  let manifest = null;
  let base = '';
  let query = ''; // the manifest's own query string (the media version), passed on to every frame
  let set = null;
  let times = []; // timeline frame of each file
  let level = []; // loading level of each file
  let blobs = []; // compressed files, by index
  let failed = [];
  let inflight = new Set();
  const decoded = new Map(); // index -> ImageBitmap
  const decoding = new Set();
  let shown = null; // { a, b, w } last drawn
  let fallback = null; // a bitmap from a previous set, drawn until the new set has something
  let progress = 0;
  let position = 0; // timeline frames
  let direction = 1;
  let raf = 0;
  let onScreen = true;
  let started = false;
  let destroyed = false;
  let isReady = false;
  let generation = 0; // bumps when the set changes, so stale fetches are dropped

  const stats = { set: null, frame: 0, files: 0, loaded: 0, decoded: 0, bytes: 0, draw: 0, decode: 0, ready: false };

  /* ---------- sizes ---------- */

  function cssSize() {
    const r = canvas.getBoundingClientRect();
    return [Math.max(1, r.width), Math.max(1, r.height)];
  }
  const ratio = () => Math.min(devicePixelRatio || 1, isPhone() ? 1.5 : 2);

  function pickSet() {
    const [w, h] = cssSize();
    const dpr = ratio();
    const need = (s) => Math.max((w * dpr) / s.width, (h * dpr) / s.height); // > 1 means upscaled
    return manifest.sets
      .filter((s) => supported.has(s.format))
      .map((s) => ({ s, up: Math.max(1, need(s)), px: s.width * s.height }))
      // Within 5% of the same upscaling, fewer pixels win (a phone gets the portrait crop, not the 1920 set).
      .sort((a, b) => (Math.abs(a.up - b.up) > 0.05 ? a.up - b.up : a.px - b.px))[0]?.s;
  }

  /** Backing store: the canvas at the capped pixel ratio, but never more pixels than the frames hold. */
  function sizeCanvas() {
    const [w, h] = cssSize();
    const dpr = ratio();
    let bw = w * dpr;
    let bh = h * dpr;
    if (set) {
      const cover = Math.max(bw / set.width, bh / set.height);
      if (cover > 1) { bw /= cover; bh /= cover; }
    }
    bw = Math.round(bw);
    bh = Math.round(bh);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
      shown = null;
      return true;
    }
    return false;
  }

  /* ---------- formats ---------- */

  const supported = new Set(['jpg', 'jpeg']);
  const PROBES = {
    // 1x1 images made with sharp; decoding one proves the format works in this browser.
    avif: 'data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAAA5waXRtAAAAAAABAAAAImlsb2MAAAAAREAAAQABAAAAAAD6AAEAAAAAAAAAFwAAACNpaW5mAAAAAAABAAAAFWluZmUCAAAAAAEAAGF2MDEAAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAAfbWRhdBIACgc4AAYQENBpMgoYAAAAQAX172To',
    webp: 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAsBMJaQAA3AA/vgfgAA=',
  };
  async function probe(format) {
    if (supported.has(format) || !PROBES[format]) return;
    try {
      const blob = await (await fetch(PROBES[format])).blob();
      (await createImageBitmap(blob)).close();
      supported.add(format);
    } catch { /* not supported */ }
  }

  /* ---------- loading ---------- */

  function useSet(next) {
    if (set && next.id === set.id) return;
    generation++;
    // Keep whatever is on screen as a fallback until the new set has frames.
    const keep = shown && (decoded.get(shown.b) || decoded.get(shown.a));
    if (keep) { fallback?.close?.(); fallback = keep; }
    for (const [i, bm] of decoded) if (bm !== fallback) bm.close();
    decoded.clear();
    decoding.clear();
    inflight = new Set();
    set = next;
    blobs = new Array(times.length).fill(null);
    failed = new Array(times.length).fill(0);
    stats.set = `${set.id} (${set.width}x${set.height} ${set.format})`;
    stats.loaded = 0;
    stats.bytes = 0;
    shown = null;
    sizeCanvas();
  }

  const url = (i) => base + set.path.replace('{i}', String(i).padStart(set.digits || 4, '0')) + query;

  /** Index of the file shown at timeline position t: last file at or before t. */
  function indexAt(t) {
    let lo = 0;
    let hi = times.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (times[mid] <= t) lo = mid; else hi = mid - 1;
    }
    return lo;
  }

  function nextToFetch() {
    const here = indexAt(position);
    let best = -1;
    let bestKey = Infinity;
    for (let i = 0; i < times.length; i++) {
      if (blobs[i] || inflight.has(i) || failed[i] > 2) continue;
      const d = Math.abs(i - here) + (Math.sign(i - here) === -direction ? 0.5 : 0);
      if (level[i] > maxLevel && d > 2) continue; // held back until loadAll()
      const key = d <= 2 ? d - 1000 : level[i] * 10000 + d;
      if (key < bestKey) { bestKey = key; best = i; }
    }
    return best;
  }

  function pump() {
    if (destroyed || !started || document.hidden || !set) return;
    while (inflight.size < FETCHES) {
      const i = nextToFetch();
      if (i < 0) break;
      fetchFile(i);
    }
  }

  async function fetchFile(i) {
    const gen = generation;
    inflight.add(i);
    try {
      const res = await fetch(url(i), { signal: abort.signal });
      if (!res.ok) throw new Error(res.status);
      const blob = await res.blob();
      if (gen !== generation) return;
      blobs[i] = blob;
      stats.loaded++;
      stats.bytes += blob.size;
      checkReady();
      schedule();
    } catch (e) {
      if (destroyed || gen !== generation) return;
      failed[i]++;
    } finally {
      if (gen === generation) inflight.delete(i);
      pump();
    }
  }

  function checkReady() {
    if (isReady) return;
    for (let i = 0; i < times.length; i++) if (level[i] === 0 && !blobs[i]) return;
    isReady = true;
    stats.ready = true;
    resolveReady(api);
  }

  /* ---------- decoding ---------- */

  function decode(i) {
    if (decoded.has(i) || decoding.has(i) || !blobs[i] || decoding.size >= DECODES) return;
    const gen = generation;
    decoding.add(i);
    const t0 = performance.now();
    createImageBitmap(blobs[i])
      .then((bm) => {
        if (destroyed || gen !== generation) { bm.close(); return; }
        stats.decode = performance.now() - t0;
        decoded.set(i, bm);
        evict();
        if (fallback && decoded.size) { fallback.close(); fallback = null; }
      })
      .catch(() => { failed[i]++; blobs[i] = failed[i] > 2 ? null : blobs[i]; })
      .finally(() => {
        if (gen === generation) decoding.delete(i);
        schedule();
      });
  }

  function evict() {
    const max = Math.max(4, Math.floor(DECODED_BYTES / (set.width * set.height * 4)));
    if (decoded.size <= max) return;
    const here = indexAt(position);
    const keep = new Set(shown ? [shown.a, shown.b] : []);
    const order = [...decoded.keys()].filter((i) => !keep.has(i)).sort((x, y) => Math.abs(y - here) - Math.abs(x - here));
    while (decoded.size > max && order.length) {
      const i = order.shift();
      decoded.get(i).close();
      decoded.delete(i);
    }
  }

  function dropDecoded() {
    for (const [i, bm] of decoded) if (!shown || (i !== shown.a && i !== shown.b)) { bm.close(); decoded.delete(i); }
  }

  /* ---------- drawing ---------- */

  /** The loaded files on either side of t (the same file when t sits on one, or at the ends). */
  function around(t) {
    const here = indexAt(t);
    let a = -1;
    let b = -1;
    for (let i = here; i >= 0; i--) if (blobs[i]) { a = i; break; }
    for (let i = times[here] === t ? here : here + 1; i < times.length; i++) if (blobs[i]) { b = i; break; }
    if (a < 0) a = b;
    if (b < 0) b = a;
    return [a, b];
  }

  function cover(bm, alpha) {
    const cw = canvas.width;
    const ch = canvas.height;
    const s = Math.max(cw / bm.width, ch / bm.height);
    const dw = bm.width * s;
    const dh = bm.height * s;
    // A set cut around its own focus (the phone crop) is centred horizontally already.
    const fx = set && set.crop ? 0.5 : focus[0];
    ctx.globalAlpha = alpha;
    ctx.drawImage(bm, (cw - dw) * fx, (ch - dh) * focus[1], dw, dh);
  }

  function draw() {
    raf = 0;
    if (destroyed || !set || !onScreen || document.hidden) return;
    const [a, b] = around(position);
    if (a < 0) { if (fallback) { cover(fallback, 1); } return; }
    const w = a === b ? 0 : (position - times[a]) / (times[b] - times[a]);
    // Ask for what this frame needs, then a little ahead in the direction of travel.
    decode(a); decode(b);
    const ahead = indexAt(position) + direction;
    if (ahead >= 0 && ahead < times.length) decode(ahead);

    let A = decoded.get(a);
    let B = decoded.get(b);
    let mix = blend ? w : w < 0.5 ? 0 : 1;
    if (!A && !B) {
      // Not decoded yet: keep the nearest decoded file on screen rather than nothing.
      const near = nearestDecoded(position);
      if (near < 0) { if (fallback && !shown) cover(fallback, 1); return; }
      A = decoded.get(near); B = null; mix = 0;
      if (shown && shown.a === near && shown.b === near) return;
      paint(A, null, 0, near, near);
      return;
    }
    if (!A) { A = B; B = null; mix = 0; }
    else if (!B) { B = null; mix = 0; }
    if (shown && shown.a === a && shown.b === b && Math.abs(shown.w - mix) < 0.004 && shown.bmA === A && shown.bmB === B) return;
    paint(A, B, mix, a, b);
  }

  function paint(A, B, mix, a, b) {
    const t0 = performance.now();
    if (B && mix > 0.004 && mix < 0.996) { cover(A, 1); cover(B, mix); }
    else cover(mix >= 0.996 && B ? B : A, 1);
    ctx.globalAlpha = 1;
    stats.draw = performance.now() - t0;
    stats.frame = mix >= 0.5 ? b : a;
    stats.decoded = decoded.size;
    shown = { a, b, w: mix, bmA: A, bmB: B };
  }

  function nearestDecoded(t) {
    let best = -1;
    let d = Infinity;
    for (const i of decoded.keys()) {
      const di = Math.abs(times[i] - t);
      if (di < d) { d = di; best = i; }
    }
    return best;
  }

  function schedule() {
    if (!raf && !destroyed) raf = requestAnimationFrame(draw);
  }

  /* ---------- lifecycle ---------- */

  const resize = new ResizeObserver(() => {
    if (!manifest) return;
    const next = pickSet();
    if (next && next.id !== set?.id) { useSet(next); pump(); }
    sizeCanvas();
    shown = null;
    schedule();
  });

  const visible = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen) { shown = null; schedule(); } else dropDecoded();
  }, { rootMargin: '25% 0px' });

  const onVisibility = () => { if (!document.hidden) { pump(); shown = null; schedule(); } };

  async function load() {
    if (started) return ready;
    started = true;
    try {
      const src = new URL(options.manifest, location.href);
      manifest = await (await fetch(src, { signal: abort.signal })).json();
      base = new URL('.', src).href;
      query = src.search;
      times = manifest.frames;
      level = times.map((_, i) => (i === times.length - 1 ? 0 : LEVELS.findIndex((n) => i % n === 0)));
      stats.files = times.length;
      await Promise.all([...new Set(manifest.sets.map((s) => s.format))].map(probe));
      const first = pickSet();
      if (!first) throw new Error('No frame set in a format this browser decodes');
      position = progress * (manifest.length - 1);
      useSet(first);
      resize.observe(canvas);
      visible.observe(canvas);
      document.addEventListener('visibilitychange', onVisibility);
      pump();
    } catch (e) {
      if (!destroyed) rejectReady(e);
    }
    return ready;
  }

  /** Lifts the eager limit: every remaining file loads, nearest first. */
  function loadAll() {
    if (maxLevel === LEVELS.length - 1) return;
    maxLevel = LEVELS.length - 1;
    pump();
  }

  function setProgress(p) {
    p = Math.min(1, Math.max(0, Number(p) || 0));
    if (p !== progress) direction = p > progress ? 1 : -1;
    progress = p;
    if (!manifest) return;
    const prev = indexAt(position);
    position = p * (manifest.length - 1);
    if (indexAt(position) !== prev) pump();
    schedule();
  }

  function destroy() {
    destroyed = true;
    abort.abort();
    cancelAnimationFrame(raf);
    resize.disconnect();
    visible.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    for (const bm of decoded.values()) bm.close();
    decoded.clear();
    fallback?.close?.();
    blobs = [];
    rejectReady(new Error('destroyed'));
  }

  const api = {
    load,
    loadAll,
    ready,
    setProgress,
    destroy,
    stats,
    get manifest() { return manifest; },
    get progress() { return progress; },
  };
  return api;
}
