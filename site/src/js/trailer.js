import { loadVideo, play, isMobile, saveData } from './media.js';

/**
 * The trailer section is one full-bleed picture: the storm loop plays behind the title while it is on screen.
 * With a YouTube ID set (content.js), the play button swaps the title for the player, in a 16:9 frame over
 * the same picture. No YouTube scripts load until someone asks.
 */
export function initTrailer({ reduced }) {
  const section = document.querySelector('[data-trailer]');
  if (!section) return;
  const video = section.querySelector('video');
  const playBtn = section.querySelector('[data-trailer-play]');
  const player = section.querySelector('[data-trailer-player]');
  const animate = !reduced && !saveData();

  // The loop only loads when you're about to reach it.
  if (animate && video) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !section.classList.contains('is-playing')) {
        loadVideo(video, isMobile() ? 720 : 1080);
        play(video);
      } else if (video.dataset.loaded) video.pause();
    }, { rootMargin: '300px 0px' }).observe(section);
  }

  playBtn?.addEventListener('click', () => {
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(section.dataset.youtubeId)}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
    iframe.title = section.dataset.title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    video?.pause();
    section.classList.add('is-playing');
    player.hidden = false;
    player.replaceChildren(iframe);
    iframe.focus();
  });
}
