import { loadVideo, play, isMobile, saveData } from './media.js';

export function initTrailer({ reduced }) {
  const frame = document.querySelector('[data-trailer]');
  if (!frame) return;
  const video = frame.querySelector('video');
  const playBtn = frame.querySelector('[data-trailer-play]');
  const animate = !reduced && !saveData();

  // The placeholder loop only loads when you're about to reach it.
  if (animate && video) {
    let visible = false;
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        loadVideo(video, isMobile() ? 720 : 1080);
        play(video);
      } else if (video.dataset.loaded) video.pause();
    }, { rootMargin: '300px 0px' }).observe(frame);
  }

  // With a YouTube ID set, the frame is a click-to-load facade: no YouTube scripts until you ask.
  playBtn?.addEventListener('click', () => {
    const id = frame.dataset.youtubeId;
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
    iframe.title = frame.dataset.title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    video?.pause();
    frame.querySelectorAll('.trailer__veil, .trailer__tag, [data-trailer-play], video, picture').forEach((n) => n.remove());
    frame.append(iframe);
    iframe.focus();
  });
}
