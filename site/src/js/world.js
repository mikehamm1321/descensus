import { gsap } from 'gsap';

const PAN = 0.1;   // how far the camera crosses a picture on a tall screen, as a share of the picture's width

/**
 * The World: the stage is pinned (CSS sticky) while one full-screen picture gives way to the next. Each
 * picture is a slow camera move: it settles back a little and, where the screen is narrower than the picture
 * (a phone held upright), pans across it. Scrubbed, so it runs both ways.
 */
export function initWorld() {
  const section = document.querySelector('[data-world]');
  if (!section) return;
  const stage = section.querySelector('.world__stage');
  const shots = gsap.utils.toArray(section.querySelectorAll('[data-shot]'));
  const intro = section.querySelector('.world__intro');
  if (!shots.length) return;

  // Where the plate must sit for the point `fx` (0 to 1 across the picture) to be mid-screen, never showing
  // past either edge. On a screen as wide as the picture there is no spare picture and this is always 0.
  const slide = (plate, fx) => {
    const spare = plate.offsetWidth - stage.clientWidth;
    if (spare <= 0) return 0;
    return gsap.utils.clamp(-spare, 0, stage.clientWidth / 2 - fx * plate.offsetWidth);
  };

  // One unit of timeline per picture.
  const tl = gsap.timeline({
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.9, invalidateOnRefresh: true },
  });

  shots.forEach((shot, i) => {
    const plate = shot.querySelector('.world__plate');
    const caption = shot.querySelector('.world__caption');
    const focus = (parseFloat(shot.dataset.focus) || 50) / 100;
    const dir = i % 2 ? -1 : 1;   // alternate the way the camera travels
    const from = i ? i - 0.22 : 0;
    const to = i + 1.1;

    if (i) {
      tl.fromTo(shot, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.34, ease: 'power1.inOut' }, from)
        .fromTo(caption, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out' }, i + 0.06);
    }
    tl.fromTo(plate,
      { scale: 1.1, x: () => slide(plate, focus - dir * PAN) },
      { scale: 1, x: () => slide(plate, focus + dir * PAN), duration: to - from, ease: 'none' }, from);
    // Once the next picture covers this one, stop painting it.
    if (i < shots.length - 1) tl.set(shot, { autoAlpha: 0 }, i + 1.14);
  });

  if (intro) tl.to(intro, { opacity: 0, y: -16, duration: 0.25, ease: 'power2.in' }, 0.5);
  tl.to({}, { duration: 0.01 }, shots.length - 0.01);
}
