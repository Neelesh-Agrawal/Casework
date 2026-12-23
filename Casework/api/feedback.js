/**
 * Chapter feedback → Google Apps Script → Google Sheet.
 * Only known fields are forwarded, text is trimmed, and each address can send a few a minute, so nobody can
 * fill the sheet with junk.
 *
 * Env: GOOGLE_SHEETS_WEBHOOK_URL (Apps Script /exec URL), FEEDBACK_WEBHOOK_SECRET (optional, same in Apps Script)
 */
import { clientIp, ID_RE, overLimit } from './_lib/redis.js';

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const webhook = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (!webhook) return res.status(503).json({ error: 'Feedback is not set up' });
  if (await overLimit(`feedback:${clientIp(req)}`, 5, 600)) return res.status(429).json({ error: 'Too many requests' });

  const e = req.body;
  const rating = Number(e?.rating);
  if (!e || typeof e !== 'object' || !(rating >= 1 && rating <= 5)) return res.status(400).json({ error: 'Invalid feedback' });
  const payload = {
    scope: 'chapter',
    trackId: ID_RE.test(e.trackId || '') ? e.trackId : '',
    trackLabel: text(e.trackLabel, 60),
    chapterNum: Number.isInteger(e.chapterNum) ? e.chapterNum : null,
    chapterTitle: text(e.chapterTitle, 80),
    chapterId: ID_RE.test(e.chapterId || '') ? e.chapterId : '',
    rating,
    comment: text(e.comment, 1000),
    savedAt: Date.now(),
  };
  if (process.env.FEEDBACK_WEBHOOK_SECRET) payload._secret = process.env.FEEDBACK_WEBHOOK_SECRET;

  try {
    const response = await fetch(webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), redirect: 'follow' });
    if (!response.ok) return res.status(502).json({ error: 'Feedback could not be saved' });
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(502).json({ error: 'Feedback could not be saved' });
  }
}
