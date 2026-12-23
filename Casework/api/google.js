/**
 * Where Google sends iPhones and iPads after sign-in (redirect mode). Everyone else uses api/auth.js.
 *   POST /api/google   form fields: credential, g_csrf_token, state (JSON set by src/v2/ui/SignIn.jsx)
 * Always answers with a redirect back to the page they were on. This address must be listed in Google Cloud
 * as an authorised redirect URI.
 */
import { dbConfigured } from './_lib/db.js';
import { verifyGoogleToken } from './_lib/google.js';
import { signInPerson } from './_lib/session.js';
import { clientIp, overLimit } from './_lib/redis.js';

const clientId = process.env.GOOGLE_CLIENT_ID;
const devLogin = process.env.CASEWORK_DEV === '1' && !process.env.VERCEL && !clientId;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const body = req.body || {};
  let state = {};
  try { state = JSON.parse(body.state) || {}; } catch { /* no state: go home */ }
  const back = /^\/(?![/\\])[A-Za-z0-9/_-]*$/.test(state.back || '') ? state.back : '/'; // our own pages only
  const go = (to) => { res.setHeader('Location', to); return res.status(303).end(); };

  // Google puts the same random value in a cookie and in the form, which proves the form came from its sign-in on our page.
  const csrf = /(?:^|;\s*)g_csrf_token=([^;]+)/.exec(req.headers.cookie || '')?.[1];
  try {
    if (req.method !== 'POST' || !dbConfigured) return go(back);
    if (await overLimit(`auth:${clientIp(req)}`, 20, 600)) throw new Error('rate limited');
    if (!csrf || csrf !== body.g_csrf_token) throw new Error('csrf token mismatch');
    const person = devLogin ? { sub: 'dev', email: 'dev@example.com', name: 'Dev Designer' } : await verifyGoogleToken(body.credential, clientId);
    await signInPerson(res, person, { sid: state.sid, tz: state.tz, emailFreq: state.emailFreq });
    return go(back);
  } catch (err) {
    console.error('google', err.message);
    return go(`${back}?signin=failed`);
  }
}
