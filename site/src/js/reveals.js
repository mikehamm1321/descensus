import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const ASH = '#8c8079';

/** Darkness parts top and bottom, like a door opening onto the image. */
function openVeil(veil, opts = {}) {
  const tl = gsap.timeline(opts);
  tl.to(veil.querySelector('.veil__top'), { yPercent: -101, duration: 1.9, ease: 'power3.inOut' }, 0)
    .to(veil.querySelector('.veil__bottom'), { yPercent: 101, duration: 1.9, ease: 'power3.inOut' }, 0)
    .set(veil, { display: 'none' });
  return tl;
}

export function initReveals() {
  // Section titles rise from behind their mask.
  gsap.utils.toArray('[data-rise]').forEach((el) => {
    gsap.fromTo(el, { yPercent: 110 }, {
      yPercent: 0, duration: 1.5, ease: 'expo.out',
      scrollTrigger: { trigger: el.closest('.section-head') || el, start: 'top 82%', once: true },
    });
  });

  // Stills drift against the scroll, never more than ~8% of their height.
  gsap.utils.toArray('[data-parallax]').forEach((el) => {
    const frame = el.parentElement;
    gsap.fromTo(el, { yPercent: -6 }, {
      yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  // Gallery: each frame opens as it arrives.
  gsap.utils.toArray('.shot').forEach((shot) => {
    const veil = shot.querySelector('.veil');
    ScrollTrigger.create({ trigger: shot, start: 'top 80%', once: true, onEnter: () => openVeil(veil) });
  });

  // Enemies: the image opens, then the name, then the line.
  gsap.utils.toArray('[data-foe]').forEach((foe) => {
    const veil = foe.querySelector('.veil');
    const [name, line] = foe.querySelectorAll('.mask__in');
    gsap.set([name, line], { yPercent: 110 });
    ScrollTrigger.create({
      trigger: foe, start: 'top 62%', once: true,
      onEnter: () => {
        openVeil(veil);
        gsap.to(name, { yPercent: 0, duration: 1.8, ease: 'expo.out', delay: 0.7 });
        gsap.to(line, { yPercent: 0, duration: 1.6, ease: 'expo.out', delay: 1.05 });
      },
    });
  });

  initDescent();
}

/** The Descent: the still is pinned (CSS sticky) and the lines arrive with the scroll. */
function initDescent() {
  const section = document.querySelector('[data-descent]');
  if (!section) return;
  const img = section.querySelector('.descent__img img');
  const lines = gsap.utils.toArray(section.querySelectorAll('.descent__line'));
  const inner = lines.map((l) => l.querySelector('.mask__in'));
  gsap.set(inner, { yPercent: 110 });

  const tl = gsap.timeline({
    defaults: { ease: 'power3.out' },
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 1.2 },
  });
  tl.fromTo(img, { scale: 1.16 }, { scale: 1, ease: 'none', duration: 1 }, 0);
  inner.forEach((el, i) => {
    const at = 0.08 + i * 0.26;
    tl.to(el, { yPercent: 0, duration: 0.16 }, at);
    if (i > 0) tl.to(lines[i - 1], { color: ASH, duration: 0.16, ease: 'none' }, at);
  });
}
