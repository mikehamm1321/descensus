import { ScrollTrigger } from 'gsap/ScrollTrigger';

const FOCUSABLE = 'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])';

export function initNav({ scrollTo, lock }) {
  const nav = document.querySelector('[data-nav]');
  const hero = document.querySelector('.hero');
  if (!nav || !hero) return;

  // Show once the hero is behind you.
  ScrollTrigger.create({
    trigger: hero,
    start: 'bottom 72px',
    onEnter: () => nav.classList.add('nav--visible'),
    onLeaveBack: () => nav.classList.remove('nav--visible'),
  });

  // Mark the section you're in.
  const links = [...document.querySelectorAll('.nav__links a')];
  links.forEach((link) => {
    const section = document.querySelector(link.hash);
    if (!section) return;
    ScrollTrigger.create({
      trigger: section,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: ({ isActive }) => {
        if (isActive) links.forEach((l) => l.setAttribute('aria-current', String(l === link)));
        else link.removeAttribute('aria-current');
      },
    });
  });

  // Small-screen menu.
  const menu = document.querySelector('[data-menu]');
  const openBtn = document.querySelector('[data-menu-open]');
  const closeBtn = document.querySelector('[data-menu-close]');
  if (!menu || !openBtn) return;

  const onKey = (e) => {
    if (e.key === 'Escape') close();
    if (e.key !== 'Tab') return;
    const items = [...menu.querySelectorAll(FOCUSABLE)];
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  const open = () => {
    menu.hidden = false;
    openBtn.setAttribute('aria-expanded', 'true');
    lock(true);
    document.addEventListener('keydown', onKey);
    menu.querySelector('.menu__links a').focus();
  };
  function close(returnFocus = true) {
    menu.hidden = true;
    openBtn.setAttribute('aria-expanded', 'false');
    lock(false);
    document.removeEventListener('keydown', onKey);
    if (returnFocus) openBtn.focus();
  }
  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close());
  menu.querySelectorAll('.menu__links a').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      close(false);
      scrollTo(a.hash);
    }),
  );
}
