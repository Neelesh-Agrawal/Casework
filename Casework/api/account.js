/**
 * The signed-in person's saved progress and settings.
 *   POST   /api/account { entries: [...] }           → saves answers, returns everything saved { entries }
 *   PATCH  /api/account { emailFreq?, emailHour?, role?, tz? } → { user }
 *   PATCH  /api/account { resetTrack }               → clears one track, for "play again"
 *   DELETE /api/account                              → deletes the account and everything linked to it
 * An entry is { kind: 'case'|'daily'|'review', key, track?, caseId, answer: {...}, at }.
 */
import { dbConfigured, sql } from './_lib/db.js';
import { currentUser, endSession, publicUser, sameOrigin, validTz } from './_lib/session.js';
import { clientIp, ID_RE, overLimit } from './_lib/redis.js';

const VERDICTS = new Set(['strong', 'okay', 'costly']);
const FREQS = new Set(['off', 'daily', 'weekdays', 'weekly']);
const ROLES = new Set(['student', 'junior', 'mid', 'senior', 'other']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ENTRIES = 1000;
const MAX_SAVED = 1500; // every case there is, with room for years of daily cases

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : undefined);
const int = (v) => (Number.isInteger(v) && Math.abs(v) < 1e6 ? v : undefined);

function clean(e) {
  if (!e || !ID_RE.test(e.caseId || '') || !VERDICTS.has(e.answer?.verdict)) return null;
  const daily = e.kind === 'daily';
  if (daily ? !DATE_RE.test(e.key || '') : !['case', 'review'].includes(e.kind) || e.key !== e.caseId || !ID_RE.test(e.track || '')) return null;
  const a = e.answer;
  const m = a.meters || {};
  const at = Math.min(Number(e.at) || Date.now(), Date.now());
  if (at < Date.UTC(2026, 0, 1)) return null;
  return {
    kind: e.kind, key: e.key, track: daily ? 'daily' : e.track, case_id: e.caseId, verdict: a.verdict, at: new Date(at).toISOString(),
    answer: {
      verdict: a.verdict, voteKey: text(a.voteKey, 12), choiceId: text(a.choiceId, 4), outcome: text(a.outcome, 400), title: text(a.title, 80),
      number: int(a.number), found: int(a.found), points: int(a.points), max: int(a.max), at,
      ...(e.kind === 'review' ? { step: Math.min(3, Math.max(0, int(a.step) || 0)), due: DATE_RE.test(a.due || '') ? a.due : undefined, done: a.done === true, last: DATE_RE.test(a.last || '') ? a.last : undefined } : {}),
      meters: Object.fromEntries(['users', 'business', 'team', 'speed'].map(k => [k, int(m[k]) || 0])),
    },
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!dbConfigured) return res.status(503).json({ error: 'Accounts are not set up' });
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Wrong origin' });
  if (await overLimit(`account:${clientIp(req)}`, 120, 60)) return res.status(429).json({ error: 'Too many requests' });

  try {
    const user = await currentUser(req);
    if (!user) return res.status(401).json({ error: 'Not signed in' });
    const body = req.body || {};

    if (req.method === 'POST') {
      const byKey = new Map();
      for (const e of (Array.isArray(body.entries) ? body.entries : []).slice(0, MAX_ENTRIES).map(clean)) {
        const id = e && `${e.kind}:${e.key}`;
        if (e && !(byKey.get(id)?.at > e.at)) byKey.set(id, e); // newest wins
      }
      const [{ n }] = await sql('select count(*)::int as n from progress where user_id = $1', [user.id]);
      if (n + byKey.size > MAX_SAVED) return res.status(413).json({ error: 'This account has more saved answers than Casework has cases' });
      if (byKey.size) {
        await sql(
          `insert into progress (user_id, kind, key, track, case_id, verdict, answer, at)
           select $1, x.kind, x.key, x.track, x.case_id, x.verdict, x.answer, x.at
           from jsonb_to_recordset($2::jsonb) as x(kind text, key text, track text, case_id text, verdict text, answer jsonb, at timestamptz)
           on conflict (user_id, kind, key) do update
             set verdict = excluded.verdict, answer = excluded.answer, case_id = excluded.case_id, at = excluded.at
             where progress.kind in ('case', 'review') and excluded.at > progress.at`,
          [user.id, JSON.stringify([...byKey.values()])],
        );
      }
      if (body.quiet) return res.status(200).json({ ok: true });
      const rows = await sql('select kind, key, track, case_id as "caseId", answer from progress where user_id = $1', [user.id]);
      return res.status(200).json({ entries: rows });
    }

    if (req.method === 'PATCH') {
      if (body.resetTrack) {
        if (ID_RE.test(body.resetTrack)) await sql(`delete from progress where user_id = $1 and kind = 'case' and track = $2`, [user.id, body.resetTrack]);
        return res.status(200).json({ ok: true });
      }
      const freq = FREQS.has(body.emailFreq) ? body.emailFreq : user.email_freq;
      const hour = Number.isInteger(body.emailHour) && body.emailHour >= 0 && body.emailHour <= 23 ? body.emailHour : user.email_hour;
      const role = body.role === null ? null : ROLES.has(body.role) ? body.role : user.role;
      const [next] = await sql(
        `update users set email_freq = $2, email_hour = $3, role = $4, tz = $5,
           email_since = case when $2 = 'off' then null else coalesce(email_since, now()) end
         where id = $1 returning *`,
        [user.id, freq, hour, role, body.tz ? validTz(body.tz) : user.tz],
      );
      return res.status(200).json({ user: publicUser(next) });
    }

    if (req.method === 'DELETE') {
      await sql(`delete from events where user_id = $1 or sid in (select sid from sid_links where user_id = $1)`, [user.id]);
      await sql('delete from users where id = $1', [user.id]);
      await endSession(req, res);
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'POST, PATCH, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('account', err);
    return res.status(502).json({ error: 'Your progress could not be saved right now' });
  }
}
