/**
 * Sign in with Google.
 *   GET    /api/auth  → { configured, clientId, user, rollout }
 *   POST   /api/auth  { credential, sid, tz, emailFreq } → { user, isNew }
 *   DELETE /api/auth  → signs out
 * iPhones and iPads use api/google.js instead, because Google's pop-up is not supported there.
 * Env: GOOGLE_CLIENT_ID (public, from Google Cloud). No client secret is needed for this flow.
 *
 * Rollout (change in Vercel, no code needed, then redeploy):
 *   LOGIN_NEW               'after-first' (default): new players are asked after one case, can say "Maybe later"
 *                           once for three more cases, then sign in to go on
 *                           'start': new players sign in before their first case    'optional': never required
 *   LOGIN_EXISTING_PERCENT  0 to 100 (default 10): share of players who already have progress that see an
 *                           invitation to sign in. It can always be dismissed, and they are never blocked.
 */
import { dbConfigured, sql } from './_lib/db.js';
import { verifyGoogleToken } from './_lib/google.js';
import { clientIp, overLimit } from './_lib/redis.js';
import { currentUser, endSession, publicUser, renewSession, sameOrigin, signInPerson } from './_lib/session.js';

const clientId = process.env.GOOGLE_CLIENT_ID;
const percent = Number(process.env.LOGIN_EXISTING_PERCENT ?? 10);
const rollout = {
  newPlayers: ['after-first', 'start', 'optional'].includes(process.env.LOGIN_NEW) ? process.env.LOGIN_NEW : 'after-first',
  existingPercent: Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0,
};
const devLogin = process.env.CASEWORK_DEV === '1' && !process.env.VERCEL && !clientId; // local only: a fake account

// Until email is set up, the site doesn't offer it.
const emailReady = devLogin || Boolean(process.env.CRON_SECRET && ((process.env.RESEND_API_KEY && process.env.MAIL_FROM) || (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)));

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const configured = dbConfigured && Boolean(clientId || devLogin);
  if (!configured) return res.status(200).json({ configured: false, user: null });

  try {
    if (req.method === 'GET') {
      const user = await currentUser(req);
      if (user) {
        await sql('update users set last_seen_at = now() where id = $1', [user.id]);
        await renewSession(req, res);
      }
      return res.status(200).json({ configured, clientId: clientId || null, devLogin, emailReady, rollout, user: publicUser(user) });
    }
    if (!sameOrigin(req)) return res.status(403).json({ error: 'Wrong origin' });
    if (req.method === 'DELETE') {
      await endSession(req, res);
      return res.status(200).json({ ok: true });
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST, DELETE');
      return res.status(405).json({ error: 'Method not allowed' });
    }

    if (await overLimit(`auth:${clientIp(req)}`, 20, 600)) return res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes.' });
    const { credential, sid, tz, emailFreq } = req.body || {};
    let person;
    try {
      person = devLogin ? { sub: 'dev', email: 'dev@example.com', name: 'Dev Designer' } : await verifyGoogleToken(credential, clientId);
    } catch (e) {
      return res.status(401).json({ error: 'Google sign-in could not be verified', detail: e.message });
    }
    const user = await signInPerson(res, person, { sid, tz, emailFreq });
    return res.status(200).json({ user: publicUser(user), isNew: user.is_new });
  } catch (err) {
    console.error('auth', err);
    return res.status(502).json({ error: 'Sign-in is unavailable right now' });
  }
}
