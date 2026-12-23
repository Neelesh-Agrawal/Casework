// Sign-in sessions: a random token in an HttpOnly cookie, stored in the database only as a hash.
import { createHash, randomBytes } from 'node:crypto';
import { sql } from './db.js';

const COOKIE = 'cw_session';
const DAYS = 90;
const hash = (t) => createHash('sha256').update(t).digest('hex');

function setCookie(res, value, maxAge) {
  const secure = process.env.VERCEL ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`);
}

function readCookie(req) {
  return /(?:^|;\s*)cw_session=([A-Za-z0-9_-]{40,60})/.exec(req.headers.cookie || '')?.[1] || null;
}

export async function startSession(res, userId) {
  const token = randomBytes(32).toString('base64url');
  await sql('delete from sessions where user_id = $1 and expires_at < now()', [userId]);
  await sql(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '${DAYS} days')`, [hash(token), userId]);
  setCookie(res, token, DAYS * 86400);
}

export async function endSession(req, res) {
  const token = readCookie(req);
  if (token) await sql('delete from sessions where token_hash = $1', [hash(token)]);
  setCookie(res, '', 0);
}

/** Someone who keeps visiting stays signed in: the 90 days start again whenever under 60 are left. */
export async function renewSession(req, res) {
  const token = readCookie(req);
  const rows = await sql(
    `update sessions set expires_at = now() + interval '${DAYS} days' where token_hash = $1 and expires_at < now() + interval '60 days' returning 1`,
    [hash(token)],
  );
  if (rows.length) setCookie(res, token, DAYS * 86400);
}

export async function currentUser(req) {
  const token = readCookie(req);
  if (!token) return null;
  const rows = await sql(
    `select u.* from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()`,
    [hash(token)],
  );
  return rows[0] || null;
}

/** What the browser is allowed to see about the signed-in person. */
export const publicUser = (u) => u && ({ name: u.name, email: u.email, role: u.role, emailFreq: u.email_freq, emailHour: u.email_hour });

/** Requests that change something must come from our own pages. */
export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return false;
  try { return new URL(origin).host === (req.headers['x-forwarded-host'] || req.headers.host); } catch { return false; }
}

export function validTz(tz) {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return typeof tz === 'string' && tz.length < 60 ? tz : 'UTC'; } catch { return 'UTC'; }
}

const FREQS = new Set(['off', 'daily', 'weekdays', 'weekly']);

/** Creates or finds the account for a verified Google person, links this browser to it, and starts a session. */
export async function signInPerson(res, person, { sid, tz, emailFreq }) {
  // The email choice is only taken from the form on the first sign-in; after that it lives on Your desk.
  const [user] = await sql(
    `insert into users (google_sub, email, name, tz, email_freq, email_since)
     values ($1, $2, $3, $4, $5, case when $5 = 'off' then null else now() end)
     on conflict (google_sub) do update set email = excluded.email, name = excluded.name, tz = excluded.tz, last_seen_at = now()
     returning *, (xmax = 0) as is_new`,
    [person.sub, person.email, person.name, validTz(tz), FREQS.has(emailFreq) ? emailFreq : 'off'],
  );
  if (/^[a-zA-Z0-9-]{8,64}$/.test(sid || '')) {
    await sql('insert into sid_links (sid, user_id) values ($1, $2) on conflict (sid) do nothing', [sid, user.id]);
  }
  await startSession(res, user.id);
  return user;
}
