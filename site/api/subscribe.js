// Email signup. Adds the address to the Descensus contact list in Resend.
// Needs RESEND_API_KEY (and RESEND_SEGMENT_ID to keep this list apart from other
// projects on the same Resend account). Both live in Vercel, never in the site code.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const send = (res, status, body) => res.status(status).json(body);

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });

  const body = typeof req.body === 'object' && req.body ? req.body : {};
  const email = String(body.email ?? '').trim().toLowerCase();
  // Hidden field real people never fill in. Bots do: answer OK and store nothing.
  if (String(body.company ?? '').trim()) return send(res, 200, { ok: true });
  if (email.length > 320 || !EMAIL.test(email)) return send(res, 400, { error: 'Enter a valid email address.' });

  const key = process.env.RESEND_API_KEY;
  if (!key) return send(res, 503, { error: 'Sign-up is not switched on yet.' });

  const contact = { email, unsubscribed: false };
  const segment = process.env.RESEND_SEGMENT_ID;
  if (segment) contact.segments = [{ id: segment }];

  try {
    const r = await fetch('https://api.resend.com/contacts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(contact),
      signal: AbortSignal.timeout(8000),
    });
    if (r.ok) return send(res, 200, { ok: true });
    const text = await r.text();
    // Someone signing up twice is not an error for them.
    if (r.status === 409 || /already exists/i.test(text)) return send(res, 200, { ok: true });
    console.error('resend contacts', r.status, text.slice(0, 300));
    return send(res, 502, { error: 'Sign-up did not go through. Try again in a minute.' });
  } catch (e) {
    console.error('resend contacts', e?.name ?? e);
    return send(res, 502, { error: 'Sign-up did not go through. Try again in a minute.' });
  }
}
