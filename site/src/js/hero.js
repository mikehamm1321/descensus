import { gsap } from 'gsap';
import { loadVideo, play, afterLoad, isMobile, saveData } from './media.js';

const root = document.documentElement;

export function initHero({ reduced }) {
  const hero = document.querySelector('.hero');
  const video = document.querySelector('[data-hero-video]');
  const toggle = document.querySelector('[data-video-toggle]');
  const sound = document.querySelector('[data-sound]');
  if (!hero || !video) return;

  // The opening film is a 1080p master; phones get the 720p cut.
  const height = () => (isMobile() ? 720 : 1080);

  // The film plays once and holds on its last frame: He has reached the edge and waits there.
  // It starts only when motion is welcome and data isn't being saved.
  let userPaused = reduced || saveData();
  let inView = true;
  let ended = false;
  const setPausedUI = (paused) => {
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', paused ? toggle.dataset.labelPlay : toggle.dataset.labelPause);
  };
  setPausedUI(userPaused);

  video.addEventListener('ended', () => {
    ended = true;
    setPausedUI(true);
  });

  if (!userPaused) {
    afterLoad(() => {
      loadVideo(video, height());
      if (inView) play(video);
    });
  }

  toggle.addEventListener('click', () => {
    // After the film has finished, the button plays it again from the top.
    userPaused = ended ? false : !userPaused;
    ended = false;
    setPausedUI(userPaused);
    if (userPaused) video.pause();
    else {
      loadVideo(video, height());
      play(video);
    }
  });

  // Don't decode a film nobody can see; pick it up where it stopped when the hero returns.
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!video.dataset.loaded || userPaused || ended) return;
    if (inView) play(video);
    else video.pause();
  }).observe(hero);

  // Optional ambience track (content.js -> hero.ambience).
  if (sound && sound.dataset.src) {
    let audio;
    sound.addEventListener('click', () => {
      audio = audio || Object.assign(new Audio(sound.dataset.src), { loop: true, volume: 0 });
      const on = sound.getAttribute('aria-pressed') !== 'true';
      sound.setAttribute('aria-pressed', String(on));
      sound.setAttribute('aria-label', on ? sound.dataset.labelOff : sound.dataset.labelOn);
      if (on) {
        audio.play().catch(() => {});
        gsap.to(audio, { volume: 0.6, duration: 2, ease: 'power2.out' });
      } else {
        gsap.to(audio, { volume: 0, duration: 0.8, ease: 'power2.out', onComplete: () => audio.pause() });
      }
    });
  }

  intro({ reduced });

  if (!reduced) {
    // Leaving the hero: the inscription sinks back into the dark more slowly than the page.
    gsap.timeline({
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    })
      .to('.hero__content', { yPercent: -18, opacity: 0, ease: 'none' }, 0)
      .to('.hero__media', { yPercent: 14, ease: 'none' }, 0);
  }
}

function intro({ reduced }) {
  root.classList.add('intro-on');
  const letters = gsap.utils.toArray('.wordmark__l');
  const lintels = gsap.utils.toArray('.lintel');
  const rest = ['.wordmark__sub', '.hero__tagline .mask__in', '.hero__cta', '.hero__controls', '.hero__tag'];

  // Late script (slow connection) or reduced motion: show everything, no sequence.
  if (reduced || performance.now() > 3200) {
    gsap.set([...letters, ...rest], { opacity: 1 });
    gsap.set(lintels, { opacity: (i, el) => getComputedStyle(el).getPropertyValue('--o') || 1 });
    gsap.set('.hero__dark', { opacity: 0 });
    return;
  }

  const size = parseFloat(getComputedStyle(document.querySelector('.wordmark')).fontSize);
  const mid = (letters.length - 1) / 2;

  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .fromTo('.hero__dark', { opacity: 1 }, { opacity: 0, duration: 2.8, ease: 'power2.inOut' }, 0)
    .fromTo(letters,
      { opacity: 0, x: (i) => (i - mid) * size * 0.34 },
      { opacity: 1, x: 0, duration: 2.6, stagger: { each: 0.07, from: 'center' } }, 0.45)
    .fromTo(lintels,
      { opacity: 0, scaleX: 0 },
      { opacity: (i, el) => getComputedStyle(el).getPropertyValue('--o'), scaleX: 1, duration: 2 }, 1.2)
    .fromTo('.wordmark__sub', { opacity: 0, letterSpacing: '0.6em' }, { opacity: 1, letterSpacing: '0.34em', duration: 2.2 }, 1.5)
    .fromTo('.hero__tagline .mask__in', { opacity: 1, yPercent: 110 }, { yPercent: 0, duration: 1.6 }, 1.9)
    .fromTo('.hero__cta',
      { opacity: 1, y: 14, clipPath: 'inset(0% 0% 100% 0%)' },
      { y: 0, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power3.out', clearProps: 'clipPath' }, 2.2)
    .fromTo(['.hero__controls', '.hero__tag'], { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power2.out' }, 2.6);
}
