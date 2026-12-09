import { gsap } from 'gsap';

/**
 * The Harrowing: the stage is pinned (CSS sticky) while the four deeds take it in turn, each over its own
 * picture, then light comes down and the verse stands alone. Scrubbed, so it runs both ways.
 */
export function initHarrowing() {
  const section = document.querySelector('[data-harrowing]');
  if (!section) return;
  const deeds = gsap.utils.toArray(section.querySelectorAll('.deed'));
  const ticks = gsap.utils.toArray(section.querySelectorAll('.deeds__ticks li'));
  const verse = section.querySelector('.verse');
  const light = section.querySelector('.harrowing__light');
  const layers = gsap.utils.toArray(section.querySelectorAll('.harrowing__layer'));
  const tags = gsap.utils.toArray(section.querySelectorAll('.harrowing__tag'));
  const n = deeds.length;

  // One unit of timeline per deed, one more for the verse.
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.9,
      onUpdate: () => {
        const on = Math.min(n - 1, Math.floor(tl.time() + 0.2));
        ticks.forEach((t, i) => t.classList.toggle('is-on', i === on && tl.time() < n - 0.2));
      },
    },
  });

  // Pictures: each one dissolves in just before its deed and drifts back a little while it is on stage.
  layers.forEach((layer, i) => {
    const img = layer.querySelector('.harrowing__img');
    if (i) {
      tl.fromTo(layer, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.34, ease: 'power1.inOut' }, i - 0.24)
        .to(tags[i - 1], { autoAlpha: 0, duration: 0.1, ease: 'none' }, i - 0.16)
        .fromTo(tags[i], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1, ease: 'none' }, i - 0.06);
    }
    tl.fromTo(img, { scale: 1.09 }, { scale: 1, duration: i ? 1.3 : 1.06, ease: 'none' }, i ? i - 0.24 : 0);
  });

  deeds.forEach((deed, i) => {
    const num = deed.querySelector('.deed__num');
    const name = deed.querySelector('.deed__name .mask__in');
    const line = deed.querySelector('.deed__line');
    tl.fromTo(num, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out' }, i)
      .fromTo(name, { yPercent: 112 }, { yPercent: 0, duration: 0.3, ease: 'power3.out' }, i + 0.03)
      .fromTo(line, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' }, i + 0.16)
      .to(name, { yPercent: -112, duration: 0.24, ease: 'power3.in' }, i + 0.74)
      .to([num, line], { opacity: 0, y: -14, duration: 0.2, ease: 'power2.in' }, i + 0.74);
  });

  // The last deed is "Conquer Hell and death": the light starts down while it is still on stage.
  tl.fromTo(light, { opacity: 0 }, { opacity: 1, duration: 1.1, ease: 'power1.inOut' }, n - 0.7)
    .to(section.querySelector('.deeds__ticks'), { opacity: 0, duration: 0.2, ease: 'none' }, n - 0.26)
    .fromTo(verse.querySelector('p'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.34, ease: 'power2.out' }, n + 0.06)
    .fromTo(verse.querySelector('cite'), { opacity: 0 }, { opacity: 1, duration: 0.24, ease: 'none' }, n + 0.3)
    .to({}, { duration: 0.3 });
}
