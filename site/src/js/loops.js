import { loadVideo, play, isMobile, saveData } from './media.js';

/**
 * Background loops: <video data-loop data-base="/media/name" data-heights="1440,1080">.
 * Each loads when it is about to come on screen and plays only while it is there.
 * With reduced motion or Save-Data the poster picture stays and nothing is fetched.
 */
export function initLoops({ reduced }) {
  if (reduced || saveData()) return;
  document.querySelectorAll('video[data-loop]').forEach((video) => {
    const heights = video.dataset.heights.split(',').map(Number).sort((a, b) => b - a);
    const pick = () => {
      if (isMobile()) return heights[heights.length - 1];
      const cover = Math.max(innerWidth, innerHeight * (16 / 9)) * Math.min(devicePixelRatio || 1, 2);
      return heights.find((h, i) => i === heights.length - 1 || cover > heights[i + 1] * (16 / 9) * 1.15);
    };
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        loadVideo(video, pick());
        play(video);
      } else if (video.dataset.loaded) video.pause();
    }, { rootMargin: '300px 0px' }).observe(video.parentElement);
  });
}
