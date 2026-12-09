#!/usr/bin/env node
/**
 * Cuts the scroll sequence (the fall) from the trailer's cinematic clips.
 *
 *   node scripts/build-sequence.mjs --clips /path/to/clips [--config scripts/build-sequence.config.json] [--only 1920,p1080]
 *
 * The clips are not in the repo (public): pass the folder that holds the files named in the config, or set
 * SEQ_CLIPS. Output goes to public/seq/<name>/ (wiped first): one folder of frames per set, stills for reduced
 * motion and Save-Data, and manifest.json, which src/js/sequence.js reads.
 *
 * Config (build-sequence.config.json):
 *   fps                     frame rate of the clips and of the timeline
 *   master                  size every clip is scaled to first (never above a clip's own size: no upscaling)
 *   segments[]              in order: file, in/out (seconds), step (keep every Nth frame), blendIn (frames of
 *                           cross-dissolve with the previous segment, baked into the frames), phoneFocus [x at the
 *                           start, x at the end] (0..1, where the portrait crop sits), still (seconds, the picture
 *                           shown instead of the sequence)
 *   sets[]                  id, width, height, format (avif|webp|jpg), quality; crop: "phone" takes a portrait
 *                           window around phoneFocus at full master height instead of scaling the whole frame
 *   stills                  widths and formats (with quality) for the stills
 *
 * Needs ffmpeg on PATH and sharp (devDependency).
 */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync, statSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import sharp from 'sharp';

const root = resolve(import.meta.dirname, '..');
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const config = JSON.parse(readFileSync(resolve(arg('config', join(import.meta.dirname, 'build-sequence.config.json'))), 'utf8'));
const clips = arg('clips', process.env.SEQ_CLIPS);
if (!clips) {
  console.error('Pass --clips <folder with the source clips> (or set SEQ_CLIPS).');
  process.exit(1);
}
const only = arg('only', '') ? arg('only').split(',') : null;
const out = join(root, 'public/seq', config.name);
const { fps } = config;
const M = config.master;

sharp.concurrency(2);
const smooth = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------------- timeline ---------------- */

// Cuts are frame-exact: a segment starts on the first frame at or after `in` and stops before `out`, so a clip
// split into consecutive segments (to change the step part way) joins without a repeated or missing frame.
const frameAt = (sec) => Math.ceil(sec * fps - 1e-6);
const segs = config.segments.map((s) => ({ ...s, first: frameAt(s.in), frames: frameAt(s.out) - frameAt(s.in) }));
let cursor = 0;
for (const s of segs) {
  s.blendIn = s.blendIn || 0;
  s.start = cursor - s.blendIn; // timeline frame of this segment's first frame
  cursor = s.start + s.frames;
  s.end = cursor; // exclusive
}
segs.forEach((s, i) => (s.blendOut = segs[i + 1] ? segs[i + 1].blendIn : 0));
const length = cursor;

// A timeline frame belongs to the latest segment that covers it, so a blended frame belongs to the incoming one.
const owner = (t) => {
  for (let i = segs.length - 1; i >= 0; i--) if (t >= segs[i].start) return i;
  return 0;
};
const kept = [];
for (let t = 0; t < length; t++) {
  const s = segs[owner(t)];
  if ((t - s.start) % s.step === 0 || t === length - 1) kept.push(t);
}
const keptIndex = new Map(kept.map((t, i) => [t, i]));

/* ---------------- frames from ffmpeg ---------------- */

/** Streams a segment as raw RGB frames at master size, BT.709 limited range in, full range out. */
async function* readSegment(s) {
  const file = join(clips, s.file);
  if (!existsSync(file)) throw new Error(`Missing clip: ${file}`);
  const scale = `scale=w='min(${M.width},iw)':h='min(${M.height},ih)':force_original_aspect_ratio=decrease:in_color_matrix=bt709:in_range=tv:out_range=pc:flags=lanczos`;
  const trim = `trim=start_frame=${s.first}:end_frame=${s.first + s.frames},setpts=PTS-STARTPTS`;
  const ff = spawn('ffmpeg', ['-v', 'error', '-i', file, '-an',
    '-vf', `${trim},${scale},format=rgb24`, '-f', 'rawvideo', 'pipe:1'], { stdio: ['ignore', 'pipe', 'inherit'] });
  const size = M.width * M.height * 3;
  let buf = Buffer.alloc(0);
  let n = 0;
  for await (const chunk of ff.stdout) {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= size) {
      yield buf.subarray(0, size);
      buf = Buffer.from(buf.subarray(size));
      n++;
    }
  }
  if (n !== s.frames) throw new Error(`${s.file}: expected ${s.frames} frames at ${M.width}x${M.height}, got ${n} (is the clip smaller than master?)`);
}

/** Master frame -> raw RGB at the set's size. */
async function forSet(raw, set, seg, k) {
  let img = sharp(raw, { raw: { width: M.width, height: M.height, channels: 3 } });
  if (set.crop === 'phone') {
    const w = Math.round((set.width / set.height) * M.height);
    const [a, b] = seg.phoneFocus || [0.5, 0.5];
    const fx = lerp(a, b, seg.frames > 1 ? k / (seg.frames - 1) : 0);
    const left = Math.max(0, Math.min(M.width - w, Math.round(fx * M.width - w / 2)));
    img = img.extract({ left, top: 0, width: w, height: M.height });
  }
  return img.resize(set.width, set.height, { kernel: 'lanczos3' }).raw().toBuffer();
}

function blend(a, b, w) {
  const o = Buffer.allocUnsafe(a.length);
  for (let i = 0; i < a.length; i++) o[i] = a[i] + (b[i] - a[i]) * w + 0.5;
  return o;
}

function encoder(img, format, quality) {
  if (format === 'avif') return img.avif({ quality, effort: 5 });
  if (format === 'webp') return img.webp({ quality, effort: 6, smartSubsample: true });
  return img.jpeg({ quality, mozjpeg: true });
}

/* ---------------- build ---------------- */

const sets = config.sets.filter((s) => !only || only.includes(s.id));
rmSync(out, { recursive: true, force: true });
for (const set of sets) mkdirSync(join(out, set.id), { recursive: true });
mkdirSync(join(out, 'stills'), { recursive: true });

const pad = (i) => String(i).padStart(4, '0');
const pending = new Set();
async function queue(job) {
  const p = job().finally(() => pending.delete(p));
  pending.add(p);
  if (pending.size >= 6) await Promise.race(pending);
}

async function emit(t, parts) {
  // parts: [{ raw, seg, k, w }] with weights summing to 1 (one part, or two inside a blend)
  const i = keptIndex.get(t);
  if (i === undefined) return;
  for (const set of sets) {
    await queue(async () => {
      const bufs = await Promise.all(parts.map((p) => forSet(p.raw, set, p.seg, p.k)));
      const px = bufs.length === 1 ? bufs[0] : blend(bufs[0], bufs[1], parts[1].w);
      await encoder(sharp(px, { raw: { width: set.width, height: set.height, channels: 3 } }), set.format, set.quality)
        .toFile(join(out, set.id, `${pad(i)}.${set.format}`));
    });
  }
}

const stills = [];
async function still(seg, raw) {
  const entry = { segment: seg.name, t: seg.start + frameAt(seg.still) - seg.first, sources: {} };
  for (const [format, quality] of Object.entries(config.stills.formats)) {
    entry.sources[format] = [];
    for (const w of config.stills.widths) {
      const h = Math.round((w * M.height) / M.width);
      const file = `stills/${seg.name}-${w}.${format}`;
      await encoder(sharp(raw, { raw: { width: M.width, height: M.height, channels: 3 } }).resize(w, h, { kernel: 'lanczos3' }), format, quality)
        .toFile(join(out, file));
      entry.sources[format].push([w, file]);
    }
  }
  stills.push(entry);
}

const t0 = Date.now();
let tail = []; // the previous segment's last frames, waiting to blend with this one
for (const [si, seg] of segs.entries()) {
  const stillK = seg.still == null ? -1 : frameAt(seg.still) - seg.first;
  const prev = segs[si - 1];
  const nextTail = [];
  let k = 0;
  for await (const frame of readSegment(seg)) {
    const raw = Buffer.from(frame);
    const t = seg.start + k;
    if (k === stillK) await still(seg, raw);
    if (k < seg.blendIn) {
      const w = smooth((k + 1) / (seg.blendIn + 1));
      const pk = prev.frames - seg.blendIn + k;
      await emit(t, [{ raw: tail[k], seg: prev, k: pk }, { raw, seg, k, w }]);
    } else if (k >= seg.frames - seg.blendOut) {
      nextTail.push(raw);
    } else {
      await emit(t, [{ raw, seg, k }]);
    }
    k++;
  }
  tail = nextTail;
  console.log(`${seg.name}: ${seg.file} ${seg.in}-${seg.out}s, ${seg.frames} frames, timeline ${seg.start}-${seg.end}`);
}
await Promise.all(pending);

/* ---------------- manifest ---------------- */

const manifest = {
  version: 1,
  name: config.name,
  fps,
  length, // timeline frames at fps
  frames: kept, // timeline frame of each file, in order: file i shows timeline frame frames[i]
  segments: segs.map(({ name, file, in: i, out: o, step, blendIn, start, end }) => ({ name, file, in: i, out: o, step, blendIn, start, end })),
  sets: sets.map((set) => {
    let bytes = 0;
    kept.forEach((_, i) => (bytes += statSync(join(out, set.id, `${pad(i)}.${set.format}`)).size));
    return { id: set.id, width: set.width, height: set.height, ...(set.crop && { crop: set.crop }), format: set.format, path: `${set.id}/{i}.${set.format}`, digits: 4, bytes };
  }),
  stills,
};
// One line per entry keeps the manifest small and readable.
const json = JSON.stringify(manifest, null, 1).replace(/\[\s+([^\[\]{}]*?)\s+\]/g, (_, body) => `[${body.replace(/\s+/g, ' ')}]`);
writeFileSync(join(out, 'manifest.json'), json + '\n');

console.log(`\n${kept.length} files over ${length} timeline frames (${(length / fps).toFixed(2)} s) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
for (const s of manifest.sets) console.log(`  ${s.id.padEnd(6)} ${s.width}x${s.height} ${s.format}: ${(s.bytes / 1048576).toFixed(2)} MB, ${(s.bytes / kept.length / 1024).toFixed(1)} KB/frame`);
