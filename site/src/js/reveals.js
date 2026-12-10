import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Darkness parts top and bottom, like a door opening onto the image. */
export function openVeil(veil, opts = {}) {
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
      // The trigger is the mask, not the line itself: the line starts pushed down out of sight.
      scrollTrigger: { trigger: el.closest('.section-head') || el.parentElement, start: 'top 86%', once: true },
    });
  });

  // Stills drift against the scroll. The element is 110% of its frame (inset: -5%), so 4% of its own height
  // each way stays inside the spare picture and never stretches the image past its pixels.
  gsap.utils.toArray('[data-parallax]').forEach((el) => {
    const frame = el.parentElement;
    gsap.fromTo(el, { yPercent: -4 }, {
      yPercent: 4, ease: 'none',
      scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  // Corvus: the dark parts as he arrives (his scenes are scrubbed by src/js/corvus.js).
  gsap.utils.toArray('[data-corvus]').forEach((section) => {
    ScrollTrigger.create({ trigger: section, start: 'top 62%', once: true, onEnter: () => openVeil(section.querySelector('.veil')) });
  });
}
