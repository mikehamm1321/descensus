import { gsap } from 'gsap';

const LEAD = 0.5;    // the timeline starts when the section is half-way up the screen, before it pins
const BEAT = 0.77;   // screens of scrolling per line; keep in step with the section's height in corvus.css

/**
 * Corvus: the stage is pinned (CSS sticky) while his lines take it in turn, one at a time, and the camera
 * pushes slowly in on his face. Scrubbed, so it runs both ways. The first line comes up as he arrives.
 */
export function initCorvus() {
  const section = document.querySelector('[data-corvus]');
  if (!section) return;
  const lines = gsap.utils.toArray(section.querySelectorAll('.corvus__line'));
  const plate = section.querySelector('.corvus__plate');
  const rule = section.querySelector('.corvus__rule');
  if (!lines.length) return;

  const total = LEAD + lines.length * BEAT;
  const span = (total - 0.1) / lines.length;
  const tl = gsap.timeline({
    scrollTrigger: { trigger: section, start: `top ${LEAD * 100}%`, end: 'bottom bottom', scrub: 0.9 },
  });

  tl.fromTo(plate, { scale: 1 }, { scale: 1.15, duration: total, ease: 'none' }, 0);
  if (rule) tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.3, ease: 'power2.out' }, 0.1);
  lines.forEach((line, i) => {
    const at = 0.1 + i * span;
    tl.fromTo(line, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, at);
    // The last line stays; the section carries it away.
    if (i < lines.length - 1) tl.to(line, { opacity: 0, y: -18, duration: 0.2, ease: 'power2.in' }, at + span - 0.2);
  });
}
