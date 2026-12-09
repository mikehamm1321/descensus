/**
 * Ambience: one looping track, any number of buttons ([data-sound], with the file in data-src).
 * Nothing is fetched and nothing plays until someone presses one. Every button shows the same state.
 * The track stops while the tab is hidden and picks up again when it returns.
 *
 * The file is a seamless loop with a quarter second of itself repeated at each end (data-loop="0.25,37":
 * where the loop starts and how long it is, in seconds). Played through Web Audio between those two points
 * it repeats with no gap; an <audio loop> on an MP3 leaves a click of silence at every turn.
 */
const LEVEL = 0.6;

export function initSound() {
  const buttons = [...document.querySelectorAll('[data-sound]')].filter((b) => b.dataset.src);
  if (!buttons.length) return;
  const { src } = buttons[0].dataset;
  const [from, length] = (buttons[0].dataset.loop || '').split(',').map(Number);
  const Ctx = window.AudioContext || window.webkitAudioContext;
  let on = false;
  let ctx = null;      // Web Audio path
  let gain = null;
  let buffer = null;
  let source = null;
  let audio = null;    // fallback path
  let stopTimer = 0;

  const show = () => buttons.forEach((b) => {
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? b.dataset.labelOff : b.dataset.labelOn);
  });

  const ramp = (to, seconds) => {
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(to, now + seconds);
  };

  async function startWebAudio() {
    ctx = ctx || new Ctx();
    if (!gain) { gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination); }
    await ctx.resume();
    if (!buffer) {
      const data = await (await fetch(src)).arrayBuffer();
      buffer = await new Promise((res, rej) => ctx.decodeAudioData(data, res, rej));
    }
    if (!on) return; // switched off again while loading
    clearTimeout(stopTimer);
    if (!source) {
      source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      if (from >= 0 && length > 0 && from + length <= buffer.duration) {
        source.loopStart = from;
        source.loopEnd = from + length;
      }
      source.connect(gain);
      source.start(0, from || 0);
    }
    ramp(LEVEL, 2.4);
  }

  function startElement() {
    audio = audio || Object.assign(new Audio(src), { loop: true, volume: LEVEL });
    return audio.play();
  }

  function stop() {
    if (audio) audio.pause();
    if (!ctx || !source) return;
    ramp(0, 0.8);
    const old = source;
    source = null;
    stopTimer = setTimeout(() => { try { old.stop(); } catch { /* already stopped */ } }, 900);
  }

  const set = (next) => {
    on = next;
    show();
    if (!on) { stop(); return; }
    const started = Ctx && !audio ? startWebAudio().catch(() => startElement()) : startElement();
    Promise.resolve(started).catch(() => { on = false; show(); });
  };

  buttons.forEach((b) => b.addEventListener('click', () => set(!on)));
  document.addEventListener('visibilitychange', () => {
    if (!on) return;
    if (audio) { if (document.hidden) audio.pause(); else audio.play().catch(() => {}); }
    else if (ctx) { if (document.hidden) ctx.suspend(); else ctx.resume(); }
  });
}
