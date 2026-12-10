import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { openVeil } from './reveals.js';

/**
 * What Waits Below. Each picture opens like a door, then its hairline is drawn and its one line comes up.
 * No name on screen: the picture introduces it. Where an enemy has a second picture, the screen holds
 * (CSS sticky) and that picture takes the first one's place as you scroll on, with no words over it.
 */
export function initBelow() {
  gsap.utils.toArray('[data-foe]').forEach((foe) => {
    const line = foe.querySelector('.foe__line .mask__in');
    const rule = foe.querySelector('.foe__rule');
    gsap.set(line, { yPercent: 110 });
    gsap.set(rule, { scaleX: 0 });
    ScrollTrigger.create({
      trigger: foe, start: 'top 62%', once: true,
      onEnter: () => {
        openVeil(foe.querySelector('.veil'));
        gsap.to(rule, { scaleX: 1, duration: 1.2, ease: 'power2.out', delay: 0.7 });
        gsap.to(line, { yPercent: 0, duration: 1.6, ease: 'expo.out', delay: 0.85 });
      },
    });

    const then = foe.querySelector('[data-foe-then]');
    if (!then) return;
    gsap.timeline({ scrollTrigger: { trigger: foe, start: 'top top', end: 'bottom bottom', scrub: 0.9 } })
      .to(foe.querySelector('.foe__text'), { opacity: 0, y: -16, duration: 0.12, ease: 'power2.in' }, 0.3)
      .fromTo(then, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.24, ease: 'power1.inOut' }, 0.36)
      .fromTo(then.querySelector('.foe__then-img'), { scale: 1.14 }, { scale: 1, duration: 0.64, ease: 'none' }, 0.36);
  });
}
