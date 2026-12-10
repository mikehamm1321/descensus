import { gsap } from 'gsap';

const PAN = 0.1;    // how far the camera crosses a picture on a tall screen, as a share of the picture's width
const TAIL = 1.2;   // timeline units the closing verse holds the last picture for (--tail in world.css)

/**
 * The World: the stage is pinned (CSS sticky) while one full-screen picture gives way to the next. Each
 * picture is a slow camera move: it settles back a little and, where the screen is narrower than the picture
 * (a phone held upright), pans across it. Nothing is written on a picture. Where the page has closing words,
 * light comes down over the last picture and they stand alone. Scrubbed, so it runs both ways.
 */
export function initWorld() {
  const section = document.querySelector('[data-world]');
  if (!section) return;
  const stage = section.querySelector('.world__stage');
  const shots = gsap.utils.toArray(section.querySelectorAll('[data-shot]'));
  const ticks = gsap.utils.toArray(section.querySelectorAll('.world__ticks li'));
  const intro = section.querySelector('.world__intro');
  const verse = section.querySelector('.world__verse');
  const n = shots.length;
  if (!n) return;

  // Where the plate must sit for the point `fx` (0 to 1 across the picture) to be mid-screen, never showing
  // past either edge. On a screen as wide as the picture there is no spare picture and this is always 0.
  const slide = (plate, fx) => {
    const spare = plate.offsetWidth - stage.clientWidth;
    if (spare <= 0) return 0;
    return gsap.utils.clamp(-spare, 0, stage.clientWidth / 2 - fx * plate.offsetWidth);
  };

  // One unit of timeline per picture. The marks follow the timeline, which trails the scroll, not the scroll.
  const tl = gsap.timeline({
    onUpdate: () => {
      const on = Math.min(n - 1, Math.floor(tl.time() + 0.22));
      ticks.forEach((t, i) => t.classList.toggle('is-on', i === on));
    },
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.9, invalidateOnRefresh: true },
  });

  shots.forEach((shot, i) => {
    const plate = shot.querySelector('.world__plate');
    const focus = (parseFloat(shot.dataset.focus) || 50) / 100;
    const dir = i % 2 ? -1 : 1;   // alternate the way the camera travels
    const from = i ? i - 0.22 : 0;
    // The last picture keeps moving under the closing words.
    const to = i === n - 1 && verse ? n + TAIL : i + 1.1;

    if (i) tl.fromTo(shot, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.34, ease: 'power1.inOut' }, from);
    tl.fromTo(plate,
      { scale: 1.1, x: () => slide(plate, focus - dir * PAN) },
      { scale: 1, x: () => slide(plate, focus + dir * PAN), duration: to - from, ease: 'none' }, from);
    // Once the next picture covers this one, stop painting it.
    if (i < n - 1) tl.set(shot, { autoAlpha: 0 }, i + 1.14);
  });

  if (intro) tl.to(intro, { opacity: 0, y: -16, duration: 0.25, ease: 'power2.in' }, 0.5);
  if (!verse) { tl.to({}, { duration: 0.01 }, n - 0.01); return; }

  // The close: the last picture darkens, light comes down from above, and the verse stands alone.
  tl.fromTo(section.querySelector('.world__dusk'), { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power1.inOut' }, n - 0.4)
    .fromTo(section.querySelector('.world__light'), { opacity: 0 }, { opacity: 1, duration: 0.9, ease: 'power1.inOut' }, n - 0.3)
    .to([section.querySelector('.world__title'), section.querySelector('.world__ticks')], { opacity: 0, duration: 0.2, ease: 'none' }, n - 0.3)
    .fromTo(verse.querySelector('p'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.34, ease: 'power2.out' }, n + 0.12)
    .fromTo(verse.querySelector('cite'), { opacity: 0 }, { opacity: 1, duration: 0.24, ease: 'none' }, n + 0.38)
    .to({}, { duration: 0.01 }, n + TAIL - 0.01);
}
