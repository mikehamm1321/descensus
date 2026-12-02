// Slow embers rising over the page. One 2D canvas, a pre-rendered glow sprite,
// a handful of particles. They thicken slightly the deeper you scroll.

const EMBER = [230, 90, 37];
const HALO = [217, 180, 106];

function sprite(rgb) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255, 228, 190, 1)');
  grad.addColorStop(0.18, `rgba(${rgb}, 0.95)`);
  grad.addColorStop(0.45, `rgba(${rgb}, 0.28)`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return c;
}

export function initEmbers(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const small = matchMedia('(max-width: 760px)').matches;
  const MIN = small ? 10 : 24;
  const MAX = small ? 14 : 36;
  const sprites = [sprite(EMBER), sprite(HALO)];
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  let w = 0, h = 0, depth = 0, last = 0, raf = 0;

  const resize = () => {
    w = innerWidth;
    h = innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
  };

  const spawn = (p, fresh) => {
    p.x = Math.random() * w;
    p.y = fresh ? Math.random() * h : h + 20 + Math.random() * 60;
    p.vy = -(14 + Math.random() * 38);         // px/s, slow rise
    p.vx = (Math.random() - 0.5) * 8;
    p.sway = 6 + Math.random() * 18;
    p.freq = 0.3 + Math.random() * 0.7;
    p.phase = Math.random() * Math.PI * 2;
    p.size = 3 + Math.random() * 7;            // sprite size, px
    p.life = 0;
    p.ttl = 6 + Math.random() * 9;              // seconds
    p.peak = 0.35 + Math.random() * 0.55;
    p.s = Math.random() < 0.18 ? 1 : 0;         // a few catch gold light
    return p;
  };

  const pool = Array.from({ length: MAX }, () => spawn({}, true));

  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    depth = max > 0 ? Math.min(1, scrollY / max) : 0;
  };

  const frame = (t) => {
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    ctx.clearRect(0, 0, w, h);
    const count = Math.round(MIN + (MAX - MIN) * depth);
    for (let i = 0; i < count; i++) {
      const p = pool[i];
      p.life += dt;
      if (p.life > p.ttl || p.y < -30) { spawn(p, false); continue; }
      p.y += p.vy * dt;
      p.x += (p.vx + Math.sin(t / 1000 * p.freq + p.phase) * p.sway) * dt;
      const k = p.life / p.ttl;
      const flicker = 0.75 + 0.25 * Math.sin(t / 90 + p.phase * 7);
      ctx.globalAlpha = Math.sin(Math.PI * k) * p.peak * flicker;
      ctx.drawImage(sprites[p.s], p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    raf = requestAnimationFrame(frame);
  };

  const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  resize();
  onScroll();
  addEventListener('resize', resize, { passive: true });
  addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  start();
}
