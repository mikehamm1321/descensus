// Picks the lightest source the browser can decode: AV1, then VP9, then H.264.
const CODECS = [
  ['av1.webm', 'video/webm; codecs="av01.0.08M.10"'],
  ['vp9.webm', 'video/webm; codecs="vp9"'],
  ['h264.mp4', 'video/mp4; codecs="avc1.640028"'],
];

// The build's media version (see vite.config.js): file names stay the same between builds, the URL does not.
const VERSION = document.querySelector('meta[name="asset-version"]')?.content || '';
export const asset = (url) => (VERSION ? `${url}?v=${VERSION}` : url);

export const isMobile = () =>
  matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;

export const saveData = () => Boolean(navigator.connection && navigator.connection.saveData);

/**
 * Which of a loop's encoded heights suits this screen: the smallest on a phone, otherwise the smallest
 * that still covers the screen at its pixel density (capped at 2x) without being stretched more than 15%.
 */
export function fitHeight(heights) {
  const list = [...heights].sort((a, b) => b - a);
  if (isMobile()) return list[list.length - 1];
  const cover = Math.max(innerWidth, innerHeight * (16 / 9)) * Math.min(devicePixelRatio || 1, 2);
  return list.find((h, i) => i === list.length - 1 || cover > list[i + 1] * (16 / 9) * 1.15);
}

/** Sets the best-fitting source on a <video data-base="/media/name"> and starts it. */
export function loadVideo(video, height) {
  if (video.dataset.loaded) return;
  const [file] = CODECS.find(([, type]) => video.canPlayType(type)) || CODECS[2];
  video.src = asset(`${video.dataset.base}-${height}.${file}`);
  video.dataset.loaded = '1';
  video.addEventListener('playing', () => video.classList.add('is-playing'), { once: true });
  video.load();
}

export function play(video) {
  const p = video.play();
  if (p && p.catch) p.catch(() => {});
}

/** Runs fn once the page has finished loading and the main thread is idle. */
export function afterLoad(fn) {
  const go = () => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));
  if (document.readyState === 'complete') go();
  else addEventListener('load', go, { once: true });
}
