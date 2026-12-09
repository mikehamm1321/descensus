// Depth stills: an in-engine screenshot moves a little through its own depth, like a slow camera.
//
//   import { initDepth } from './depth.js';
//   const stop = initDepth(document, { reduced });
//
// Every element with data-depth="/img/depth/<slug>.webp" that wraps a <picture> gets, while it is near the
// viewport, one small WebGL canvas laid exactly over its <img> (same box, object-fit: cover, object-position,
// transform and filter). The canvas draws the image's currentSrc displaced by the depth map (near = white) and
// fades in over the identical still, then the motion eases in. The <img> stays in the page for layout, alt text
// and as the fallback. data-depth-strength (default 1) scales the motion.
//
// No canvas with reduced motion, Save-Data, no WebGL (or software-only WebGL, unless allowSoftware), or before
// the image has loaded. Draws only while on screen and the tab is visible. Releases the GL context and textures
// when the element is two viewports away.

const MAX_SHIFT = 0.011;   // largest relative shift between near and far, as a fraction of the box width
const PIVOT = 0.45;        // depth that stays put; nearer moves with the camera offset, farther against it
const DOLLY = 0.006;       // scroll push-in, scaled by depth
const FADE_MS = 700;
const RAMP_S = 2.2;        // motion eases in after the fade, so the canvas never pops against the still

const VERT = `
attribute vec2 aPos;
varying vec2 vBox;
void main() {
  vBox = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

// One pass. Three depth reads (fixed-point search for the source pixel, so near things cover far ones instead of
// smearing) and one colour read per pixel.
const FRAG = `
precision mediump float;
varying vec2 vBox;
uniform sampler2D uColor;
uniform sampler2D uDepth;
uniform vec4 uFit;      // box uv -> image uv: xy scale, zw offset (object-fit: cover + object-position)
uniform vec2 uShift;    // camera offset in image uv per unit of (depth - pivot)
uniform vec2 uFocus;    // dolly centre in image uv
uniform float uDolly;
uniform float uPivot;
vec2 disp(vec2 q, vec2 p) {
  float d = texture2D(uDepth, q).r - uPivot;
  return (uShift + (p - uFocus) * uDolly) * d;
}
void main() {
  vec2 p = vBox * uFit.xy + uFit.zw;
  vec2 q = p - disp(p, p);
  q = p - disp(q, p);
  q = p - disp(q, p);
  gl_FragColor = vec4(texture2D(uColor, clamp(q, 0.0, 1.0)).rgb, 1.0);
}`;

const noop = () => {};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const ease = (cur, target, dt, tau) => cur + (target - cur) * (1 - Math.exp(-dt / tau));

function parsePos(value, free) {
  // object-position component: "45%", "120px" or keywords already resolved by getComputedStyle.
  if (value.endsWith('%')) return parseFloat(value) / 100;
  if (value.endsWith('px')) return free ? parseFloat(value) / free : 0.5;
  return 0.5;
}

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function isSoftware(gl) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

function loadImage(url) {
  const im = new Image();
  im.decoding = 'async';
  im.src = url;
  return im.decode().then(() => im);
}

class Still {
  constructor(el, env) {
    this.el = el;
    this.env = env;
    this.img = el.querySelector('img');
    this.near = false;     // within one viewport: mounted (or mounting)
    this.visible = false;  // on screen: drawing
    this.gl = null;
    this.canvas = null;
    this.failed = false;
    this.cam = { x: 0, y: 0, s: 0 };
    this.onLoad = () => { if (this.gl) this.uploadColor(); else this.maybeMount(); };
    this.img?.addEventListener('load', this.onLoad);
  }

  maybeMount() {
    if (!this.near || this.gl || this.mounting || this.failed || this.env.noGL || !this.img) return;
    if (!this.img.complete || !this.img.naturalWidth) return;  // wait for the 'load' listener
    this.mounting = true;
    loadImage(this.el.dataset.depth)
      .then((depth) => { if (this.near && !this.gl) this.mount(depth); })
      .catch(() => { this.failed = true; })
      .finally(() => { this.mounting = false; });
  }

  mount(depthImg) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'depth-canvas';
    Object.assign(canvas.style, {
      position: 'absolute', display: 'block', pointerEvents: 'none', opacity: '0',
      transition: `opacity ${FADE_MS}ms ease-out`,
    });
    const attrs = {
      alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false,
      preserveDrawingBuffer: false, powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: !this.env.allowSoftware,
    };
    const gl = canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs);
    if (!gl) { this.failed = true; this.env.noGL = true; return; }
    if (!this.env.allowSoftware && isSoftware(gl)) {
      // Chrome does not always honour failIfMajorPerformanceCaveat for SwiftShader; a CPU rasteriser cannot hold
      // 60 fps at these sizes, so the still stays a still.
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      this.failed = true; this.env.noGL = true; return;
    }
    try {
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      this.u = {};
      for (const n of ['uColor', 'uDepth', 'uFit', 'uShift', 'uFocus', 'uDolly', 'uPivot']) this.u[n] = gl.getUniformLocation(prog, n);
      gl.uniform1i(this.u.uColor, 0);
      gl.uniform1i(this.u.uDepth, 1);
      gl.uniform1f(this.u.uPivot, PIVOT);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

      this.gl = gl;
      this.canvas = canvas;
      this.isGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
      this.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      this.texColor = gl.createTexture();
      this.texDepth = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.texDepth);
      this.params(gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, depthImg);
      this.depthSize = [depthImg.naturalWidth, depthImg.naturalHeight];
      this.uploadColor();
    } catch (err) {
      this.failed = true;
      this.gl = null;
      this.canvas = null;
      console.warn('[depth]', err);
      return;
    }

    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.release(); });
    // The <picture> is display: contents in the site's CSS; the canvas sits after it in the host, under any veil.
    this.el.appendChild(canvas);
    if (getComputedStyle(this.el).position === 'static') this.el.style.position = 'relative';
    this.ro = new ResizeObserver(() => { this.dirty = true; });
    this.ro.observe(this.img);
    this.dirty = true;
    this.shown = 0;
    this.amount = 0;
    this.styleCache = {};
    this.cs = getComputedStyle(this.img);
    this.env.wake();
  }

  params(min) {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  uploadColor() {
    const gl = this.gl;
    const img = this.img;
    if (!gl || !img.naturalWidth) return;
    let src = img;
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    if (Math.max(w, h) > this.maxTex) {
      const k = this.maxTex / Math.max(w, h);
      w = Math.floor(w * k); h = Math.floor(h * k);
      src = document.createElement('canvas');
      src.width = w; src.height = h;
      src.getContext('2d').drawImage(img, 0, 0, w, h);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texColor);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);  // throws on a cross-origin image
    if (this.isGL2) { gl.generateMipmap(gl.TEXTURE_2D); this.params(gl.LINEAR_MIPMAP_LINEAR); } else this.params(gl.LINEAR);
    this.texSize = [w, h];
    this.natural = [img.naturalWidth, img.naturalHeight];
    this.src = img.currentSrc;
    this.dirty = true;
  }

  // Reads layout; no writes. Called for every visible still before any write.
  measure(vh) {
    const r = this.el.getBoundingClientRect();
    this.scroll = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
    if (this.dirty) {
      const img = this.img;
      this.box = [img.offsetLeft, img.offsetTop, img.offsetWidth, img.offsetHeight];
      const pos = this.cs.objectPosition.split(' ');
      this.objPos = [pos[0] || '50%', pos[1] || '50%'];
    }
    this.transform = this.cs.transform;
    this.origin = this.cs.transformOrigin;
    this.filter = this.cs.filter;
    if (this.img.currentSrc !== this.src && this.img.complete) this.needUpload = true;
  }

  setStyle(prop, value) {
    if (this.styleCache[prop] !== value) { this.styleCache[prop] = value; this.canvas.style[prop] = value; }
  }

  draw(now, dt, env) {
    const gl = this.gl;
    const c = this.canvas;
    if (this.needUpload) { this.needUpload = false; try { this.uploadColor(); } catch { this.release(); this.failed = true; return; } }
    const [bx, by, bw, bh] = this.box;
    if (!bw || !bh) return;
    if (this.dirty) {
      this.dirty = false;
      Object.assign(c.style, { left: `${bx}px`, top: `${by}px`, width: `${bw}px`, height: `${bh}px` });
      const w = Math.max(1, Math.round(bw * env.dpr));
      const h = Math.max(1, Math.round(bh * env.dpr));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      gl.viewport(0, 0, w, h);
    }
    this.setStyle('transform', this.transform === 'none' ? '' : this.transform);
    this.setStyle('transformOrigin', this.origin);
    this.setStyle('filter', this.filter === 'none' ? '' : this.filter);

    // Motion: pointer (eased by env), scroll position of this still, slow idle drift.
    const strength = clamp(parseFloat(this.el.dataset.depthStrength ?? '1') || 0, 0, 3) * env.strength;
    if (!this.shown) {
      this.shown = now;
      requestAnimationFrame(() => { if (this.canvas) this.canvas.style.opacity = '1'; });
    }
    const since = (now - this.shown) / 1000 - FADE_MS / 1000;
    this.amount = since <= 0 ? 0 : smooth(clamp(since / RAMP_S, 0, 1));
    this.cam.s = ease(this.cam.s, this.scroll, dt, 0.35);
    const t = now / 1000;
    const driftX = 0.55 * Math.sin(t * 0.37) + 0.2 * Math.sin(t * 0.23 + 1.3);
    const driftY = 0.35 * Math.sin(t * 0.29 + 0.7);
    const camX = env.px * 0.7 + driftX * 0.4;                        // about -1..1
    const camY = env.py * 0.35 + this.cam.s * 0.45 + driftY * 0.3;   // about -1..1
    const k = this.amount * strength;

    // object-fit: cover with an overscan just large enough that a shifted pixel never samples past the image.
    const [iw, ih] = this.natural;
    // reach: the largest distance one pixel travels, as a fraction of the box width (camera offset tops out near 1.15).
    const reach = MAX_SHIFT * k * Math.max(PIVOT, 1 - PIVOT) * 1.15 + DOLLY * k * 0.5;
    const cover = Math.max(bw / iw, bh / ih);
    const zoom = Math.max(1, (bw * (1 + 2 * reach)) / (iw * cover), (bh + 2 * reach * bw) / (ih * cover));
    const s = cover * zoom;
    const dw = iw * s;
    const dh = ih * s;
    const px = parsePos(this.objPos[0], bw - dw);
    const py = parsePos(this.objPos[1], bh - dh);
    const ox = (bw - dw) * px;
    const oy = (bh - dh) * py;

    gl.uniform4f(this.u.uFit, bw / dw, bh / dh, -ox / dw, -oy / dh);
    // Pointer right/down -> the camera moves right/down -> near things slide left/up against far ones.
    const shift = MAX_SHIFT * k * bw;  // css px per unit of (depth - pivot)
    gl.uniform2f(this.u.uShift, -camX * shift / dw, -camY * shift / dh);
    gl.uniform2f(this.u.uFocus, 0.5, 0.45);
    gl.uniform1f(this.u.uDolly, -this.cam.s * DOLLY * k);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.zoom = zoom;
  }

  release() {
    if (this.ro) { this.ro.disconnect(); this.ro = null; }
    const gl = this.gl;
    if (gl) {
      gl.deleteTexture(this.texColor);
      gl.deleteTexture(this.texDepth);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    this.canvas?.remove();
    this.gl = null;
    this.canvas = null;
    this.shown = 0;
  }

  destroy() {
    this.release();
    this.img?.removeEventListener('load', this.onLoad);
  }
}

export function initDepth(root = document, { reduced = false, strength = 1, allowSoftware = false } = {}) {
  if (reduced || matchMedia('(prefers-reduced-motion: reduce)').matches) return noop;
  if (navigator.connection?.saveData) return noop;
  if (typeof IntersectionObserver === 'undefined' || typeof ResizeObserver === 'undefined') return noop;
  const hosts = [...root.querySelectorAll('[data-depth]')].filter((el) => el.querySelector('img'));
  if (!hosts.length) return noop;

  const phone = matchMedia('(pointer: coarse) and (max-width: 900px)').matches;
  const env = {
    strength, allowSoftware, noGL: false,
    dpr: Math.min(devicePixelRatio || 1, phone ? 1.5 : 2),
    px: 0, py: 0, tx: 0, ty: 0,
    wake: () => schedule(),
  };
  const stills = hosts.map((el) => new Still(el, env));
  const byEl = new Map(stills.map((s) => [s.el, s]));
  let raf = 0;
  let last = 0;

  function frame(now) {
    raf = 0;
    if (document.hidden) return;
    const dt = last ? clamp((now - last) / 1000, 0, 0.1) : 0;
    last = now;
    env.px = ease(env.px, env.tx, dt, 1.1);
    env.py = ease(env.py, env.ty, dt, 1.1);
    const live = stills.filter((s) => s.visible && s.gl);
    const vh = innerHeight;
    for (const s of live) s.measure(vh);     // all reads first,
    for (const s of live) s.draw(now, dt, env);  // then all writes
    if (live.length) schedule(); else last = 0;
  }
  function schedule() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }

  const nearIO = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const s = byEl.get(e.target);
      if (e.isIntersecting) { s.near = true; s.maybeMount(); }
    }
  }, { rootMargin: '100% 0px' });
  const farIO = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const s = byEl.get(e.target);
      if (!e.isIntersecting) { s.near = false; s.release(); }
    }
  }, { rootMargin: '200% 0px' });
  const seenIO = new IntersectionObserver((entries) => {
    for (const e of entries) byEl.get(e.target).visible = e.isIntersecting;
    schedule();
  });
  for (const s of stills) { nearIO.observe(s.el); farIO.observe(s.el); seenIO.observe(s.el); }

  const onPointer = (e) => {
    if (e.pointerType === 'touch') return;
    env.tx = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1);
    env.ty = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1);
  };
  const onLeave = () => { env.tx = 0; env.ty = 0; };
  const onVis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; last = 0; } else schedule(); };
  const onResize = () => { for (const s of stills) s.dirty = true; };
  addEventListener('pointermove', onPointer, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  document.addEventListener('visibilitychange', onVis);
  addEventListener('resize', onResize);

  return function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    nearIO.disconnect(); farIO.disconnect(); seenIO.disconnect();
    removeEventListener('pointermove', onPointer);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    document.removeEventListener('visibilitychange', onVis);
    removeEventListener('resize', onResize);
    for (const s of stills) s.destroy();
  };
}
