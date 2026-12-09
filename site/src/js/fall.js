import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createSequence } from './sequence.js';
import { afterLoad, saveData } from './media.js';

// The film takes this share of the pinned scroll; the rest is the arrival in the Abyss.
const FILM = 0.86;

/**
 * The fall. Pins the stage and plays the cinematic frames by scroll position (sequence.js), passes the lines
 * one at a time on their cues, then dissolves into the in-engine Abyss and names it.
 * With reduced motion or Save-Data, or if the frames can't be used, the storyboard in the page stays as it is.
 */
export function initFall({ reduced }) {
  const section = document.querySelector('[data-fall]');
  if (!section || reduced || saveData()) return;
  const canvas = section.querySelector('[data-fall-canvas]');
  if (!canvas || !canvas.getContext) return;

  section.classList.add('fall--live');
  // Two coarse levels (an eighth of the frames) are enough to scrub; the rest waits for the first scroll.
  const seq = createSequence(canvas, { manifest: section.dataset.manifest, focus: [0.5, 0.5], eager: 2 });
  const film = { p: 0 };

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
  });
  // The film rides the same smoothed timeline as the words, so they can't drift apart.
  tl.to(film, { p: 1, duration: FILM, onUpdate: () => seq.setProgress(film.p) }, 0);

  section.querySelectorAll('.fall__beat').forEach((beat) => {
    const line = beat.querySelector('.mask__in');
    const from = Number(beat.dataset.from) * FILM;
    const to = Number(beat.dataset.to) * FILM;
    tl.fromTo(line, { yPercent: 112 }, { yPercent: 0, duration: 0.035, ease: 'power3.out' }, from)
      .to(line, { yPercent: -112, duration: 0.03, ease: 'power3.in' }, to - 0.03);
  });

  // The gauge: the mark sinks the length of its hairline over the fall, and turns to ember on arrival.
  const gauge = section.querySelector('.fall__gauge');
  const mark = section.querySelector('.fall__gauge-mark');
  if (gauge && mark) {
    tl.fromTo(mark, { y: 0 }, { y: () => gauge.offsetHeight, duration: FILM + 0.05, ease: 'none' }, 0)
      .to(mark, { backgroundColor: '#e65a25', boxShadow: '0 0 12px rgba(230, 90, 37, 0.7)', duration: 0.04 }, FILM);
  }

  // Arrival: the film gives way to the game. The tag changes with the picture.
  const place = section.querySelector('.fall__place .mask__in');
  tl.to(section.querySelector('.fall__arrival'), { opacity: 1, duration: 0.07, ease: 'power1.inOut' }, FILM - 0.02)
    .to(section.querySelector('.fall__tag--cine'), { opacity: 0, duration: 0.02 }, FILM + 0.015)
    .to(section.querySelector('.fall__tag--engine'), { opacity: 1, duration: 0.02 }, FILM + 0.035)
    .fromTo(section.querySelector('.fall__kicker'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.025, ease: 'power2.out' }, FILM + 0.045)
    .fromTo(place, { yPercent: 112 }, { yPercent: 0, duration: 0.04, ease: 'power3.out' }, FILM + 0.055)
    .to({}, { duration: 0.07 });   // hold on the Abyss before the page moves on

  // Start fetching once the page itself has loaded: the fall is the first thing below the hero.
  afterLoad(() => seq.load().catch(() => {}));   // a failure is handled below, through ready
  // The full set follows as soon as the visitor starts down (or lands part-way down the page).
  const all = () => {
    if (scrollY < innerHeight * 0.08) return;
    removeEventListener('scroll', all);
    seq.loadAll();
  };
  addEventListener('scroll', all, { passive: true });
  all();
  seq.ready.then(
    () => canvas.classList.add('is-ready'),
    () => {
      // No usable frames (old browser, offline): put the storyboard back.
      tl.scrollTrigger.kill();
      tl.kill();
      gsap.set(section.querySelectorAll('.mask__in, .fall__arrival, .fall__tag, .fall__kicker, .fall__gauge-mark'), { clearProps: 'all' });
      section.classList.remove('fall--live');
      ScrollTrigger.refresh();
    },
  );
}
