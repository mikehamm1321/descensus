import 'lenis/dist/lenis.css';
import '../css/main.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHero } from './hero.js';
import { initReveals } from './reveals.js';
import { initEmbers } from './embers.js';
import { initDepth } from './depth.js';
import { initFall } from './fall.js';
import { initHarrowing } from './harrowing.js';
import { initWorld } from './world.js';
import { initCorvus } from './corvus.js';
import { initBelow } from './below.js';
import { initLoops } from './loops.js';
import { initNav } from './nav.js';
import { initTrailer } from './trailer.js';
import { initSignup } from './signup.js';
import { initSound } from './sound.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Heavy, unhurried scrolling. Touch keeps native scrolling.
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.08, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  root.classList.add('motion');
}

const lock = (on) => {
  if (lenis) on ? lenis.stop() : lenis.start();
  root.style.overflow = on ? 'hidden' : '';
};

const powerInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function scrollTo(hash) {
  const target = document.querySelector(hash);
  if (!target) return;
  const done = () => {
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  };
  if (lenis) lenis.scrollTo(target, { duration: 1.8, easing: powerInOut, onComplete: done });
  else { target.scrollIntoView(); done(); }
  history.replaceState(null, '', hash);
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.hash.length < 2 || a.closest('[data-menu]')) return;
  e.preventDefault();
  scrollTo(a.hash);
});

initHero({ reduced });
initNav({ scrollTo, lock });
initTrailer({ reduced });
initLoops({ reduced });
initFall({ reduced });
initSignup();
initSound();
// Headless and remote browsers draw WebGL in software; ?soft=1 lets the depth effect run there for a look.
initDepth(document, { reduced, allowSoftware: new URLSearchParams(location.search).has('soft') });

if (!reduced) {
  initReveals();
  initCorvus();
  initHarrowing();
  initBelow();
  initWorld();
  const canvas = document.querySelector('[data-embers]');
  if (canvas) initEmbers(canvas);
}

// Images and fonts change heights; re-measure triggers once everything has settled.
addEventListener('load', () => ScrollTrigger.refresh());
