import { esc, ext, picture, head, icons, footer, asset, setVersion } from './partials.js';

// Full-bleed stills are drawn a little larger than the frame (parallax travel, the Descent's slow pull-back),
// so ask for enough pixels to cover that: 1.10 x the frame height x the 1.734 picture ratio.
const FULL_BLEED = '(max-aspect-ratio: 1907/1000) 191vh, 108vw';

// The hero film's frames are 16:9 and cover the first screen exactly.
const HERO_SIZES = '(max-aspect-ratio: 16/9) 178vh, 100vw';

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'];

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
  const { site, wishlist, hero, facts = [], nav, descent, corvus, harrowing, world, below, trailer, join } = content;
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
    ['below', nav.below],
    ['world', nav.world],
    ['harrowing', nav.harrowing],
    ['trailer', nav.trailer],
    ['join', nav.join],
  ].map(([id, label]) => `<li><a href="#${id}">${esc(label)}</a></li>`).join('');

  const letters = [...hero.inscription]
    .map((ch) => `<span class="wordmark__l">${esc(ch)}</span>`)
    .join('');

  // Where a picture comes from: every still says so, in the same small label.
  const origin = (item, cls = '') => item.cinematic
    ? `<span class="tag ${cls}">${esc(hero.tagCinematic)}</span>`
    : `<span class="tag tag--engine ${cls}">${esc(hero.tagEngine)}</span>`;

  // The gallery runs in rows: a full-bleed frame, a wide one beside a tall one, the same mirrored, and so on.
  const shotLayout = [
    { cls: 'shot--wide', sizes: '100vw' },
    { cls: 'shot--a', sizes: '(min-width: 900px) 64vw, 100vw' },
    { cls: 'shot--b', sizes: '(min-width: 900px) 46vw, 110vw' },
    { cls: 'shot--c', sizes: '(min-width: 900px) 50vw, 110vw' },
    { cls: 'shot--d', sizes: '(min-width: 900px) 58vw, 100vw' },
    { cls: 'shot--wide', sizes: '100vw' },
    { cls: 'shot--e', sizes: '(min-width: 900px) 50vw, 100vw' },
    { cls: 'shot--f', sizes: '(min-width: 900px) 50vw, 100vw' },
  ];
  const shots = world.shots.map((s, i) => {
    const l = shotLayout[i % shotLayout.length];
    return `
      <figure class="shot ${l.cls}" data-reveal${s.focus ? ` style="--focus: ${esc(s.focus)}"` : ''}>
        <button class="shot__frame" type="button" data-lightbox-open="${i}" aria-label="${esc(world.viewLarger)}: ${esc(s.caption)}">
          <span class="shot__img" data-parallax${deep(s.image)}>${picture(images, s.image, { alt: s.alt, sizes: l.sizes })}</span>
          <span class="veil" aria-hidden="true"><span class="veil__top"></span><span class="veil__bottom"></span></span>
        </button>
        <figcaption class="shot__caption"><span class="shot__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="shot__name">${esc(s.caption)}</span>${origin(s, 'shot__tag')}</figcaption>
      </figure>`;
  }).join('');

  const foes = below.enemies.map((e, i) => `
      <article class="foe ${i % 2 ? 'foe--right' : 'foe--left'}" data-foe data-image="${esc(e.image)}" aria-labelledby="foe-${i}"${e.focus ? ` style="--focus: ${esc(e.focus)}"` : ''}>
        <div class="foe__media">
          <span class="foe__img" data-parallax${deep(e.image)}>${picture(images, e.image, { alt: e.alt, sizes: FULL_BLEED })}</span>
          <span class="veil" aria-hidden="true"><span class="veil__top"></span><span class="veil__bottom"></span></span>
        </div>
        <p class="foe__tag">${origin(e)}</p>
        <div class="foe__text">
          <p class="foe__num" aria-hidden="true">${NUMERALS[i] || i + 1}</p>
          <h3 class="foe__name" id="foe-${i}" style="--chars: ${e.name.length}"><span class="mask"><span class="mask__in">${esc(e.name)}</span></span></h3>
          <p class="foe__line"><span class="mask"><span class="mask__in">${esc(e.line)}</span></span></p>
        </div>
      </article>`).join('');

  // One ambience track, three buttons (hero corner, top bar, menu). src/js/sound.js keeps them in step.
  const sound = (cls, text = '') => hero.ambience ? `<button class="${cls}" type="button" aria-pressed="false" data-sound
          data-src="${esc(asset(hero.ambience))}" data-loop="${esc(hero.ambienceLoop || '')}" data-label-on="${esc(hero.soundOn)}" data-label-off="${esc(hero.soundOff)}" aria-label="${esc(hero.soundOn)}">
          <span class="ctrl__off">${icons.soundOff}</span><span class="ctrl__on">${icons.soundOn}</span>${text}
        </button>` : '';

  // Corvus's gear: a mark on the picture, a hairline, a label. Coordinates are percentages of the picture.
  const gear = (corvus.gear || []).map((g, i) => {
    const [ax, ay] = g.at.split(' ').map(parseFloat);
    const [lx, ly] = g.label.split(' ').map(parseFloat);
    const left = g.side === 'left';
    return { ...g, n: i + 1, ax, ay, lx, ly, left, d: `M${ax} ${ay} L${lx + (left ? 3 : -3)} ${ly} L${lx} ${ly}` };
  });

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
    <div class="first" id="top">
    <section class="hero" aria-labelledby="hero-title">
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

      <p class="tag tag--engine hero__tag intro">${esc(hero.tagEngine)}</p>

      <div class="hero__controls intro">
        <button class="ctrl" type="button" aria-pressed="false" data-video-toggle
          data-label-pause="${esc(hero.videoPause)}" data-label-play="${esc(hero.videoPlay)}" aria-label="${esc(hero.videoPause)}">
          <span class="ctrl__pause">${icons.pause}</span><span class="ctrl__play">${icons.play}</span>
        </button>
        ${sound('ctrl')}
      </div>
    </section>
${facts.length ? `
    <dl class="facts intro" aria-label="${esc(site.name)}">
      ${facts.map(([k, val]) => `<div class="facts__item"><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join('\n      ')}
    </dl>` : ''}
    </div>

    <section class="fall" id="descent" aria-labelledby="descent-title" data-fall data-manifest="${asset('/seq/fall/manifest.json')}">
      <div class="fall__stage">
        <h2 class="sr-only" id="descent-title">${esc(descent.title)}</h2>
        <canvas class="fall__canvas" data-fall-canvas aria-hidden="true"></canvas>
        ${descent.lines.map((l, i) => `<div class="fall__beat" data-from="${cue(i).from}" data-to="${cue(i).to}">
          ${still(cue(i).still)}
          <p class="fall__line"><span class="mask"><span class="mask__in">${esc(l)}</span></span></p>
          <p class="tag fall__beat-tag">${esc(hero.tagCinematic)}</p>
        </div>`).join('\n        ')}
        <div class="fall__arrive">
          <span class="fall__arrival"${deep('abyss')}>${picture(images, 'abyss', { alt: descent.arrival.alt, sizes: FULL_BLEED })}</span>
          <p class="fall__kicker">${esc(descent.arrival.kicker)}</p>
          <p class="fall__place"><span class="mask"><span class="mask__in">${esc(descent.arrival.place)}</span></span></p>
        </div>
        <div class="fall__gauge" aria-hidden="true"><span class="fall__gauge-mark"></span></div>
        <div class="fall__tags">
          <p class="tag fall__tag fall__tag--cine">${esc(hero.tagCinematic)}</p>
          <p class="tag tag--engine fall__tag fall__tag--engine">${esc(hero.tagEngine)}</p>
        </div>
      </div>
    </section>

    <section class="corvus" id="corvus" aria-labelledby="corvus-title" data-corvus>
      <div class="corvus__media">
        <div class="corvus__plate" data-parallax>
          <span class="corvus__img"${deep('corvus-01')}>${picture(images, 'corvus-01', { alt: corvus.alt, sizes: '(max-aspect-ratio: 162/100) 191vh, 118vw' })}</span>
        </div>
        <span class="veil" aria-hidden="true"><span class="veil__top"></span><span class="veil__bottom"></span></span>
      </div>
      <div class="corvus__shade" aria-hidden="true"></div>
      ${gear.length ? `<div class="corvus__callouts" aria-hidden="true">
        <div class="corvus__plate" data-parallax>
          <svg class="corvus__lines" viewBox="0 0 100 100" preserveAspectRatio="none">
            ${gear.map((g) => `<path d="${g.d}" style="--i: ${g.n - 1}"/>`).join('')}
          </svg>
          ${gear.map((g) => `<span class="gear-mark${g.wide ? ' gear--wide' : ''}" style="left: ${g.ax}%; top: ${g.ay}%; --i: ${g.n - 1}"><span>${g.n}</span></span>
          <p class="gear-label${g.left ? ' gear-label--left' : ''}" style="left: ${g.lx}%; top: ${g.ly}%; --i: ${g.n - 1}"><b>${esc(g.name)}</b><i>${esc(g.note)}</i></p>`).join('\n          ')}
        </div>
      </div>` : ''}
      <div class="corvus__text">
        <p class="corvus__kicker"><span class="mask"><span class="mask__in" data-rise>${esc(corvus.kicker)}</span></span></p>
        <h2 class="corvus__name" id="corvus-title"><span class="mask"><span class="mask__in" data-rise>${esc(corvus.name)}</span></span></h2>
        ${corvus.lines.map((l) => `<p class="corvus__line">${esc(l)}</p>`).join('\n        ')}
        ${gear.length ? `<h3 class="sr-only">${esc(corvus.gearTitle)}</h3>
        <ol class="corvus__gear">
          ${gear.map((g) => `<li${g.wide ? ' class="gear--wide"' : ''}><span class="corvus__gear-n" aria-hidden="true">${g.n}</span><b>${esc(g.name)}</b> <i>${esc(g.note)}</i></li>`).join('\n          ')}
        </ol>` : ''}
      </div>
      <p class="tag tag--engine corvus__tag">${esc(hero.tagEngine)}</p>
    </section>

    <section class="below" id="below" aria-labelledby="below-title">
      <header class="section-head">
        <h2 class="section-title" id="below-title"><span class="mask"><span class="mask__in" data-rise>${esc(below.title)}</span></span></h2>
      </header>
      ${foes}
    </section>


    <section class="world" id="world" aria-labelledby="world-title">
      <header class="section-head">
        <h2 class="section-title" id="world-title"><span class="mask"><span class="mask__in" data-rise>${esc(world.title)}</span></span></h2>
        <p class="section-intro">${esc(world.intro)}</p>
      </header>
      <div class="world__grid">${shots}
      </div>
    </section>

    <section class="harrowing" id="harrowing" aria-labelledby="harrowing-title" data-harrowing>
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
        <h2 class="harrowing__title" id="harrowing-title">${esc(harrowing.title)}</h2>
        <ol class="deeds">
          ${harrowing.pillars.map((p, i) => `<li class="deed">
            <span class="deed__num" aria-hidden="true">${NUMERALS[i] || i + 1}</span>
            <h3 class="deed__name"><span class="mask"><span class="mask__in">${esc(p.name)}</span></span></h3>
            <p class="deed__line">${esc(p.line)}</p>
          </li>`).join('\n          ')}
        </ol>
        <blockquote class="verse">
          <p>${esc(harrowing.verse)}</p>
          <cite>${esc(harrowing.verseSource)}</cite>
        </blockquote>
        <ol class="deeds__ticks" aria-hidden="true">${harrowing.pillars.map(() => '<li></li>').join('')}</ol>
        <div class="harrowing__tags">${harrowing.pillars.map((p) => `<p class="harrowing__tag">${origin(p.image ? p : {})}</p>`).join('')}</div>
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
      <p class="tag trailer__tag">${esc(hero.tagCinematic)}</p>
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

  <dialog class="lightbox" aria-label="${esc(world.title)}" data-lightbox>
    <figure class="lightbox__figure">
      <div class="lightbox__img" data-lightbox-img></div>
      <figcaption class="lightbox__caption" data-lightbox-caption></figcaption>
    </figure>
    <button class="lightbox__btn lightbox__close" type="button" data-lightbox-close aria-label="${esc(world.closeLightbox)}">${icons.close}</button>
    <button class="lightbox__btn lightbox__prev" type="button" data-lightbox-prev aria-label="${esc(world.previous)}">${icons.prev}</button>
    <button class="lightbox__btn lightbox__next" type="button" data-lightbox-next aria-label="${esc(world.next)}">${icons.next}</button>
  </dialog>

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
