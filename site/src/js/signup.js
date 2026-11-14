// Email signup. Posts to the endpoint in content.js (Formspree, Buttondown, ...).
// Providers that refuse cross-origin requests get a normal form submit instead.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function initSignup() {
  const form = document.querySelector('[data-signup]');
  if (!form) return;
  const input = form.querySelector('input[type="email"]');
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.signup__status');
  const msg = form.dataset;
  const label = button.textContent;

  const say = (text, kind = '') => {
    status.textContent = text;
    status.className = `signup__status${kind ? ` is-${kind}` : ''}`;
  };

  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid') === 'true' && EMAIL.test(input.value.trim())) {
      input.removeAttribute('aria-invalid');
      say('');
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = input.value.trim();
    if (!EMAIL.test(email)) {
      input.setAttribute('aria-invalid', 'true');
      say(msg.msgInvalid, 'error');
      input.focus();
      return;
    }
    input.removeAttribute('aria-invalid');
    button.disabled = true;
    button.textContent = msg.msgSending;
    say('');

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw Object.assign(new Error('rejected'), { rejected: true });
      form.classList.add('is-done');
      say(msg.msgSuccess, 'success');
      form.reset();
    } catch (err) {
      if (!err.rejected && navigator.onLine) {
        HTMLFormElement.prototype.submit.call(form); // cross-origin provider: let the browser post it
        return;
      }
      say(msg.msgFailed, 'error');
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
}
