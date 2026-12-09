// Native <dialog> viewer for the gallery: Esc closes, arrows step, focus returns to the image you opened.

export function initLightbox({ lock }) {
  const dialog = document.querySelector('[data-lightbox]');
  const openers = [...document.querySelectorAll('[data-lightbox-open]')];
  if (!dialog || !openers.length || typeof dialog.showModal !== 'function') return;

  const slot = dialog.querySelector('[data-lightbox-img]');
  const caption = dialog.querySelector('[data-lightbox-caption]');
  let index = 0;
  let opener = null;

  const show = (i) => {
    index = (i + openers.length) % openers.length;
    const figure = openers[index].closest('figure');
    const pic = figure.querySelector('picture').cloneNode(true);
    pic.querySelectorAll('source').forEach((s) => s.setAttribute('sizes', '92vw'));
    const img = pic.querySelector('img');
    img.loading = 'eager';
    img.removeAttribute('style');
    slot.replaceChildren(pic);
    // The caption carries the picture's name and its "In-engine" or "Cinematic" label.
    const cap = figure.querySelector('figcaption');
    caption.replaceChildren(...(cap ? cap.cloneNode(true).childNodes : []));
  };

  openers.forEach((btn, i) =>
    btn.addEventListener('click', () => {
      opener = btn;
      show(i);
      dialog.showModal();
      lock(true);
    }),
  );

  dialog.querySelector('[data-lightbox-close]').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-lightbox-prev]').addEventListener('click', () => show(index - 1));
  dialog.querySelector('[data-lightbox-next]').addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
  // Click on the dark surround (not the image or a control) closes.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.classList.contains('lightbox__figure')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    lock(false);
    slot.replaceChildren();
    opener?.focus();
  });
}
