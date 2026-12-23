/**
 * Email settings for people who arrive from an email, without needing to sign in. The token is in every email.
 *   GET  /api/unsubscribe?t=…            → { emailFreq }  (changes nothing: mail scanners open links)
 *   POST /api/unsubscribe?t=…            → stops all email (this is what "Unsubscribe" in Gmail calls)
 *   POST /api/unsubscribe?t=… { freq }   → changes how often
 */
import { dbConfigured, sql } from './_lib/db.js';
import { clientIp, overLimit } from './_lib/redis.js';

const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const FREQS = new Set(['off', 'daily', 'weekdays', 'weekly']);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!dbConfigured) return res.status(503).json({ error: 'Email is not set up' });
  const token = String(req.query?.t || '');
  if (!UUID_RE.test(token)) return res.status(400).json({ error: 'This link is not complete' });
  if (await overLimit(`unsub:${clientIp(req)}`, 30, 600)) return res.status(429).json({ error: 'Too many requests. Wait a few minutes.' });
  try {
    let rows;
    if (req.method === 'POST') {
      const freq = FREQS.has(req.body?.freq) ? req.body.freq : 'off';
      rows = await sql(
        `update users set email_freq = $2, email_since = case when $2 = 'off' then null else coalesce(email_since, now()) end
         where unsub_token = $1 returning email_freq`,
        [token, freq],
      );
    } else {
      rows = await sql('select email_freq from users where unsub_token = $1', [token]);
    }
    if (!rows.length) return res.status(404).json({ error: 'This account no longer exists, so it gets no email' });
    return res.status(200).json({ emailFreq: rows[0].email_freq });
  } catch (err) {
    console.error('unsubscribe', err);
    return res.status(502).json({ error: 'Could not save that right now. Please try again.' });
  }
}
