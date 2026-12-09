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

  // Gallery: each frame opens as it arrives.
  gsap.utils.toArray('.shot').forEach((shot) => {
    const veil = shot.querySelector('.veil');
    ScrollTrigger.create({ trigger: shot, start: 'top 80%', once: true, onEnter: () => openVeil(veil) });
  });

  // Corvus: the dark parts, then the hairlines run out to his gear (the CSS draws them on .is-shown).
  gsap.utils.toArray('[data-corvus]').forEach((section) => {
    ScrollTrigger.create({
      trigger: section, start: 'top 62%', once: true,
      onEnter: () => {
        openVeil(section.querySelector('.veil'));
        gsap.delayedCall(1.1, () => section.classList.add('is-shown'));
      },
    });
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

}
