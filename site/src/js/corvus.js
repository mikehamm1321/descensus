import { gsap } from 'gsap';
import { loadVideo, play, fitHeight, saveData } from './media.js';

const LEAD = 0.5;    // the timeline starts when the section is half-way up the screen, before it pins
const BEAT = 0.85;   // screens of scrolling per scene; keep in step with the section's height in corvus.css
const MIX = 0.16;    // how long before a scene's line its picture starts to take the screen

/**
 * Corvus: the stage is pinned (CSS sticky) while his scenes take it in turn. Each is a picture and one
 * line: the portrait, with the camera pushing in on his face, then a picture or a clip for every line
 * after it. Scrubbed, so it runs both ways. The first line comes up as he arrives.
 */
export function initCorvus() {
  const section = document.querySelector('[data-corvus]');
  if (!section) return;
  const scenes = gsap.utils.toArray(section.querySelectorAll('[data-scene]'));
  const n = scenes.length;
  if (!n) return;

  const total = LEAD + n * BEAT;
  const span = (total - 0.1) / n;
  const at = (i) => 0.1 + i * span;   // when scene i's line comes up

  // A clip plays only while its scene is on stage, and from its first frame each time it comes on.
  const clip = section.querySelector('video[data-clip]');
  const clipAt = clip ? scenes.indexOf(clip.closest('[data-scene]')) : -1;
  let on = 0;
  const stage = (i) => {
    if (i === on) return;
    on = i;
    if (!clip || !clip.dataset.loaded) return;
    if (i === clipAt) { clip.currentTime = 0; play(clip); } else clip.pause();
  };

  // The timeline's own onUpdate, not the scroll's: the scrub trails the scroll, and the scene on stage is
  // wherever the timeline has got to, including after the scrolling has stopped.
  const tl = gsap.timeline({
    onUpdate: () => stage(gsap.utils.clamp(0, n - 1, Math.floor((tl.time() - at(0) + MIX) / span))),
    scrollTrigger: {
      trigger: section, start: `top ${LEAD * 100}%`, end: 'bottom bottom', scrub: 0.9,
      // Off stage altogether: stop the clip; back on stage: carry on where the scroll is.
      onToggle: (self) => {
        if (!clip || !clip.dataset.loaded) return;
        if (self.isActive && on === clipAt) play(clip); else clip.pause();
      },
    },
  });

  scenes.forEach((scene, i) => {
    const plate = scene.querySelector('.corvus__plate');
    const line = scene.querySelector('.corvus__line');
    if (i) {
      // The next picture dissolves in over the last, drifts back a little while it holds the stage,
      // and once it covers the last one that one is no longer painted.
      tl.fromTo(scene, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'power1.inOut' }, at(i) - MIX)
        .fromTo(plate, { scale: 1.08 }, { scale: 1, duration: span + 0.3, ease: 'none' }, at(i) - MIX)
        .set(scenes[i - 1], { autoAlpha: 0 }, at(i) + MIX);
    } else {
      tl.fromTo(plate, { scale: 1 }, { scale: 1.14, duration: at(1) + MIX, ease: 'none' }, 0);
    }
    tl.fromTo(line, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, at(i) + (i ? 0.06 : 0));
    // The last line stays; the section carries it away.
    if (i < n - 1) tl.to(line, { opacity: 0, y: -18, duration: 0.2, ease: 'power2.in' }, at(i + 1) - MIX - 0.16);
  });

  if (!clip || saveData()) return;   // with Save-Data the poster stands in for the clip
  // Fetch the clip a screen before the section arrives. Its first 'playing' fades it in over the poster,
  // so let that happen out of sight: play it once, and stop it there unless its scene is already on stage.
  const io = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    io.disconnect();
    clip.addEventListener('playing', () => { if (on !== clipAt) clip.pause(); }, { once: true });
    loadVideo(clip, fitHeight(clip.dataset.heights.split(',').map(Number)));
    play(clip);
  }, { rootMargin: '100% 0px' });
  io.observe(section);
}
