import { esc, ext, picture, head, icons, footer, asset, setVersion } from './partials.js';

// Full-bleed stills are drawn a little larger than the frame (parallax travel, the Descent's slow pull-back),
// so ask for enough pixels to cover that: 1.10 x the frame height x the 1.734 picture ratio.
const FULL_BLEED = '(max-aspect-ratio: 1907/1000) 191vh, 108vw';

// A still that is framed off-centre and drifts (Corvus's scenes): up to a fifth larger again.
const FRAMED = '(max-aspect-ratio: 1907/1000) 225vh, 128vw';

// The hero film's frames are 16:9 and cover the first screen exactly.
const HERO_SIZES = '(max-aspect-ratio: 16/9) 178vh, 100vw';

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'];

// A hyphenated word ("first-century") stays on one line.
const nobreak = (html) => html.replace(/[^\s<>]+-[^\s<>]+/g, '<span class="nowrap">$&</span>');

// The fall: which stretch of the film each line is on screen for (segment names from the sequence manifest),
// and the still that stands in for that stretch when the film can't play.
const FALL_CUES = [
  { enter: 'rift', leave: 'dark', still: 'rift' },
  { enter: 'edge', leave: 'fall-near', still: 'fall' },
  { enter: 'chasm', leave: 'chasm', still: 'chasm' },   // the landing itself plays without words
];

export default function home(content, images, { fall, depth = [], v = '' } = {}) {
  setVersion(v);
  // Marks a still's wrapper for the depth effect when a depth map exists for it (src/js/depth.js).
  const deep = (slug, strength) => depth.includes(slug)
    ? ` data-depth="${asset(`/img/depth/${slug}.webp`)}"${strength ? ` data-depth-strength="${strength}"` : ''}` : '';
  const { site, wishlist, hero, nav, descent, corvus, harrowing, world, below, closing = {}, trailer, join } = content;
  // Until there is a real Steam page, the Steam button becomes the email sign-up button.
  const wish = (cls = '') => wishlist.url
    ? `<a class="btn btn--ember ${cls}" href="${esc(wishlist.url)}"${ext(wishlist.url)}>${esc(wishlist.label)}</a>`
    : `<a class="btn btn--ember ${cls}" href="#join">${esc(wishlist.pendingLabel)}</a>`;

  // Line cues as fractions of the film, a little inside each stretch so a line never sits on a cut.
  const seg = (name) => fall && fall.segments.find((x) => x.name === name);
  const cue = (i) => {
    const c = FALL_CUES[i] || FALL_CUES[FALL_CUES.length - 1];
    const a = seg(c.enter);
    const b = seg(c.leave);
    if (!a || !b) return { from: (i / FALL_CUES.length).toFixed(3), to: ((i + 0.85) / FALL_CUES.length).toFixed(3), still: c.still };
    const span = b.end - a.start;
    return {
      from: ((a.start + span * 0.06) / fall.length).toFixed(3),
      to: ((b.end - span * 0.08) / fall.length).toFixed(3),
      still: c.still,
    };
  };
  const still = (name) => {
    const st = fall && fall.stills.find((x) => x.segment === name);
    if (!st) return '';
    const set = (fmt) => st.sources[fmt].map(([w, file]) => `${asset(`/seq/fall/${file}`)} ${w}w`).join(', ');
    const [w, file] = st.sources.jpg[0];
    return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${HERO_SIZES}">` +
      `<img src="${asset(`/seq/fall/${file}`)}" srcset="${set('jpg')}" sizes="${HERO_SIZES}" width="${w}" height="${Math.round(w * 9 / 16)}" alt="" loading="lazy" decoding="async"></picture>`;
  };

  const links = [
    ['descent', nav.descent],
    ['harrowing', nav.harrowing],
    ['below', nav.below],
    ['world', nav.world],
    ['trailer', nav.trailer],
    ['join', nav.join],
  ].map(([id, label]) => `<li><a href="#${id}">${esc(label)}</a></li>`).join('');

  const letters = [...hero.inscription]
    .map((ch) => `<span class="wordmark__l">${esc(ch)}</span>`)
    .join('');

  // Corvus: one scene per line. The first is his portrait (its own plate, placed so he stands clear of the
  // words); the rest are full-screen pictures or a clip, each framed in corvus.css by its data-scene name.
  const scenes = corvus.scenes.map((sc, i) => {
    const name = sc.video || sc.image;
    const media = sc.video
      ? `${picture(images, sc.poster, { alt: sc.alt, sizes: HERO_SIZES })}
              <video class="corvus__video" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" data-clip data-base="/media/${esc(sc.video)}" data-heights="1440,1080,720"></video>`
      : picture(images, sc.image, { alt: sc.alt, sizes: i ? FRAMED : '(max-aspect-ratio: 162/100) 220vh, 136vw' });
    return `
        <div class="corvus__scene corvus__scene--${esc(sc.place || 'left')}${i ? '' : ' corvus__scene--portrait'}" data-scene="${esc(name)}">
          <div class="corvus__media">
            <div class="corvus__plate${sc.video ? ' corvus__plate--clip' : ''}">
              <span class="corvus__img"${i || sc.video ? '' : deep(sc.image)}>${media}</span>
            </div>
          </div>
          <div class="corvus__shade" aria-hidden="true"></div>
          <p class="corvus__line"><span class="corvus__rule" aria-hidden="true"></span>${nobreak(esc(sc.line))}</p>
        </div>`;
  }).join('');

  // The World: one full-screen picture per shot and nothing written on it.
  // data-focus is the part of the picture the camera keeps to when a tall screen crops the sides.
  const shots = world.shots.map((s) => `
          <figure class="world__shot" data-shot data-focus="${parseFloat(s.focus) || 50}"${s.focus ? ` style="--focus: ${esc(s.focus)}"` : ''}>
            <span class="world__plate">${picture(images, s.image, { alt: s.alt, sizes: FULL_BLEED })}</span>
          </figure>`).join('');

  // What Waits Below: a picture and one line each. An enemy with a second picture (then) holds the screen
  // while that picture takes its place.
  const foes = below.enemies.map((e, i) => `
      <article class="foe ${i % 2 ? 'foe--right' : 'foe--left'}${e.then ? ' foe--pair' : ''}" data-foe data-image="${esc(e.image)}" aria-labelledby="foe-${i}"${e.focus ? ` style="--focus: ${esc(e.focus)}"` : ''}>
        <div class="foe__stage">
          <div class="foe__media">
            <span class="foe__img" data-parallax${deep(e.image)}>${picture(images, e.image, { alt: e.alt, sizes: FULL_BLEED })}</span>
            <span class="veil" aria-hidden="true"><span class="veil__top"></span><span class="veil__bottom"></span></span>
          </div>
          <div class="foe__text">
            <h3 class="foe__name sr-only" id="foe-${i}">${esc(e.name)}</h3>
            <span class="foe__rule" aria-hidden="true"></span>
            <p class="foe__line"><span class="mask"><span class="mask__in">${esc(e.line)}</span></span></p>
          </div>
        </div>${e.then ? `
        <div class="foe__then" data-foe-then style="--focus: ${esc(e.then.focus || '50% 50%')}">
          <span class="foe__then-img">${picture(images, e.then.image, { alt: e.then.alt, sizes: FULL_BLEED })}</span>
        </div>` : ''}
      </article>`).join('');

  // One ambience track, three buttons (hero corner, top bar, menu). src/js/sound.js keeps them in step.
  const sound = (cls, text = '') => hero.ambience ? `<button class="${cls}" type="button" aria-pressed="false" data-sound
          data-src="${esc(asset(hero.ambience))}" data-loop="${esc(hero.ambienceLoop || '')}" data-label-on="${esc(hero.soundOn)}" data-label-off="${esc(hero.soundOff)}" aria-label="${esc(hero.soundOn)}">
          <span class="ctrl__off">${icons.soundOff}</span><span class="ctrl__on">${icons.soundOn}</span>${text}
        </button>` : '';

  const social = join.social.map((s) => `
          <li><a href="${esc(s.url)}"${ext(s.url)}>${icons[s.name] || ''}<span>${esc(s.name)}</span></a></li>`).join('');

  const body = `
  <a class="skip" href="#main">${esc(site.skipLink)}</a>

  <header class="nav" data-nav>
    <div class="nav__inner">
      <a class="nav__mark" href="#top">${esc(site.name)}</a>
      <nav class="nav__links" aria-label="Sections"><ul>${links}</ul></nav>
      ${sound('ctrl ctrl--sm nav__sound')}
      ${wish('btn--sm nav__wish')}
      <button class="nav__menu" type="button" aria-expanded="false" aria-controls="menu" data-menu-open><span class="nav__menu-icon" aria-hidden="true"></span><span class="nav__menu-label">${esc(nav.menu)}</span></button>
    </div>
  </header>

  <div class="menu" id="menu" role="dialog" aria-modal="true" aria-label="${esc(nav.menu)}" hidden data-menu>
    <button class="menu__close" type="button" data-menu-close>${icons.close}<span>${esc(nav.close)}</span></button>
    <nav aria-label="Sections"><ul class="menu__links">${links}</ul></nav>
    ${wish()}
    ${sound('menu__sound', `<span class="menu__sound-text">${esc(hero.soundLabel || 'Sound')}</span>`)}
  </div>

  <main id="main">
    <section class="hero" id="top" aria-labelledby="hero-title">
      <div class="hero__media">
        ${picture(images, 'hero-poster', { alt: '', sizes: HERO_SIZES, priority: true, cls: 'hero__poster' })}
        <video class="hero__video" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" data-hero-video data-base="/media/hero"></video>
      </div>
      <div class="hero__shade" aria-hidden="true"></div>
      <div class="hero__dark" aria-hidden="true"></div>

      <div class="hero__content">
        <h1 class="wordmark" id="hero-title">
          <span class="sr-only">${esc(site.fullTitle)}</span>
          <span class="lintel lintel--top intro" aria-hidden="true"></span>
          <span class="wordmark__letters" aria-hidden="true">${letters}</span>
          <span class="lintel lintel--bottom intro" aria-hidden="true"></span>
          <span class="wordmark__sub intro" aria-hidden="true">${esc(hero.subtitle)}</span>
        </h1>
        <p class="hero__tagline"><span class="mask"><span class="mask__in intro">${esc(hero.tagline)}</span></span></p>
        <div class="hero__cta intro">
          ${wish()}
          <a class="btn btn--iron" href="#descent">${esc(hero.begin)}</a>
        </div>
      </div>

      <div class="hero__controls intro">
        <button class="ctrl" type="button" aria-pressed="false" data-video-toggle
          data-label-pause="${esc(hero.videoPause)}" data-label-play="${esc(hero.videoPlay)}" aria-label="${esc(hero.videoPause)}">
          <span class="ctrl__pause">${icons.pause}</span><span class="ctrl__play">${icons.play}</span>
        </button>
        ${sound('ctrl')}
      </div>
    </section>

    <section class="fall" id="descent" aria-labelledby="descent-title" data-fall data-manifest="${asset('/seq/fall/manifest.json')}">
      <div class="fall__stage">
        <h2 class="sr-only" id="descent-title">${esc(descent.title)}</h2>
        <canvas class="fall__canvas" data-fall-canvas aria-hidden="true"></canvas>
        ${descent.lines.map((l, i) => `<div class="fall__beat" data-from="${cue(i).from}" data-to="${cue(i).to}">
          ${still(cue(i).still)}
          <p class="fall__line"><span class="mask"><span class="mask__in">${esc(l)}</span></span></p>
        </div>`).join('\n        ')}
        <div class="fall__arrive">
          <span class="fall__arrival"${deep('abyss')}>${picture(images, 'abyss', { alt: descent.arrival.alt, sizes: FULL_BLEED })}</span>
          <p class="fall__kicker">${esc(descent.arrival.kicker)}</p>
          <p class="fall__place"><span class="mask"><span class="mask__in">${esc(descent.arrival.place)}</span></span></p>
        </div>
        <div class="fall__gauge" aria-hidden="true"><span class="fall__gauge-mark"></span></div>
      </div>
    </section>

    <section class="corvus" id="corvus" aria-labelledby="corvus-title" data-corvus style="--scenes: ${corvus.scenes.length}">
      <div class="corvus__stage">
        <h2 class="sr-only" id="corvus-title">${esc(corvus.name)}</h2>${scenes}
        <span class="veil" aria-hidden="true"><span class="veil__top"></span><span class="veil__bottom"></span></span>
      </div>
    </section>

    <section class="harrowing" id="harrowing" aria-labelledby="harrowing-title" data-harrowing style="--deeds: ${harrowing.pillars.length}">
      <div class="harrowing__stage">
        <div class="harrowing__media">
          ${harrowing.pillars.map((p, i) => p.image ? `<div class="harrowing__layer" data-layer="${i}"${p.focus ? ` style="--focus: ${esc(p.focus)}"` : ''}>
            <span class="harrowing__img">${picture(images, p.image, { alt: p.alt, sizes: FULL_BLEED })}</span>
          </div>` : `<div class="harrowing__layer harrowing__layer--loop" data-layer="${i}">
            <span class="harrowing__img">${picture(images, 'harrowing-poster', { alt: harrowing.imageAlt, sizes: HERO_SIZES })}
            <video class="harrowing__video" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" data-loop data-base="/media/harrowing" data-heights="1440,1080,720"></video></span>
          </div>`).join('\n          ')}
        </div>
        <div class="harrowing__shade" aria-hidden="true"></div>
        <div class="harrowing__light" aria-hidden="true"></div>
        <h2 class="pin-title harrowing__title" id="harrowing-title">${esc(harrowing.title)}</h2>
        <ol class="deeds">
          ${harrowing.pillars.map((p, i) => `<li class="deed">
            <span class="deed__num" aria-hidden="true">${NUMERALS[i] || i + 1}</span>
            <h3 class="deed__name"><span class="mask"><span class="mask__in">${esc(p.name)}</span></span></h3>
            <p class="deed__line">${esc(p.line)}</p>
          </li>`).join('\n          ')}
        </ol>
        <ol class="ticks deeds__ticks" aria-hidden="true">${harrowing.pillars.map(() => '<li></li>').join('')}</ol>
      </div>
    </section>

    <section class="below" id="below" aria-labelledby="below-title">
      <header class="section-head">
        <h2 class="section-title" id="below-title"><span class="mask"><span class="mask__in" data-rise>${esc(below.title)}</span></span></h2>
      </header>
      ${foes}
    </section>

    <section class="world" id="world" aria-labelledby="world-title" data-world style="--shots: ${world.shots.length}; --tail: ${closing.verse ? 1 : 0}">
      <div class="world__stage">
        <h2 class="pin-title world__title" id="world-title">${esc(world.title)}</h2>
        <p class="world__intro">${esc(world.intro)}</p>
        <div class="world__media">${shots}
        </div>
        <ol class="ticks world__ticks" aria-hidden="true">${world.shots.map(() => '<li></li>').join('')}</ol>${closing.verse ? `
        <div class="world__dusk" aria-hidden="true"></div>
        <div class="world__light" aria-hidden="true"></div>
        <blockquote class="verse world__verse">
          <p>${esc(closing.verse)}</p>
          <cite>${esc(closing.source)}</cite>
        </blockquote>` : ''}
      </div>
    </section>

    <section class="trailer" id="trailer" aria-labelledby="trailer-title" data-trailer data-youtube-id="${esc(trailer.youtubeId)}" data-title="${esc(site.name)}: ${esc(trailer.title)}">
      <div class="trailer__media">
        ${picture(images, 'trailer-poster', { alt: '', sizes: HERO_SIZES, cls: 'trailer__poster' })}
        <video class="trailer__video" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" data-base="/media/trailer"></video>
      </div>
      <div class="trailer__veil" aria-hidden="true"></div>
      <div class="trailer__content">
        <header class="section-head">
          <h2 class="section-title" id="trailer-title"><span class="mask"><span class="mask__in" data-rise>${esc(trailer.title)}</span></span></h2>
        </header>
        ${trailer.youtubeId
          ? `<button class="trailer__play" type="button" data-trailer-play>${icons.play}<span>${esc(trailer.play)}</span></button>`
          : `<p class="trailer__soon">${esc(trailer.comingSoon)}</p>`}
      </div>
      <div class="trailer__player" data-trailer-player hidden></div>
    </section>

    <section class="join" id="join" aria-labelledby="join-title">
      <div class="join__inner">
        <h2 class="section-title" id="join-title"><span class="mask"><span class="mask__in" data-rise>${esc(join.title)}</span></span></h2>
        <p class="join__body">${esc(join.body)}</p>
        <form class="signup" action="${esc(join.formEndpoint)}" method="POST" novalidate data-signup
          data-msg-sending="${esc(join.sending)}" data-msg-success="${esc(join.success)}"
          data-msg-invalid="${esc(join.invalid)}" data-msg-failed="${esc(join.failed)}">
          <label class="signup__label" for="signup-email">${esc(join.emailLabel)}</label>
          <div class="signup__row">
            <input class="signup__input" id="signup-email" name="email" type="email" inputmode="email"
              autocomplete="email" required placeholder="${esc(join.emailPlaceholder)}" aria-describedby="signup-status">
            <button class="btn btn--gold signup__submit" type="submit">${esc(join.submit)}</button>
          </div>
          <input class="signup__trap" type="text" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">
          <p class="signup__note">${esc(join.note)}</p>
          <p class="signup__status" id="signup-status" role="status" aria-live="polite"></p>
        </form>
        <h3 class="join__follow">${esc(join.followTitle)}</h3>
        <ul class="social">${social}
        </ul>
      </div>
    </section>
  </main>
  ${footer(content)}

  <canvas class="embers" aria-hidden="true" data-embers></canvas>`;

  return {
    head: head(content, {
      title: site.title,
      description: site.description,
      path: '/',
      preload: ['/fonts/cinzel-latin-900-normal.woff2'],
    }),
    body,
  };
}
