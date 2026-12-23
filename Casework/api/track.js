/**
 * Gameplay analytics. Powers the /admin dashboard.
 *   POST /api/track { sid, events: [{ e, track?, case?, verdict?, choice?, ch?, rating?, comment?, where?, ref?, src?, mail? }] }
 * `sid` is a random id stored in the player's browser. Live counters go to Upstash; when Postgres is connected,
 * every event is also stored there, with the account id if the person is signed in (retention, learning, email clicks).
 *
 * Keys (day = UTC YYYY-MM-DD, HH = UTC hour):
 *   cw:pv:{day}          visits (app opens)            cw:uv:{day}       unique visitors (HyperLogLog)
 *   cw:act:{day}         hash: new, hHH (visits per hour), nHH (new per hour), aHH (answers per hour), answers, starts, completes, shares
 *   cw:uvh:{day}T{HH}    unique visitors in that hour (kept 10 days, for the 24 hour view)
 *   cw:meta:newsince     first day new-vs-returning was recorded
 */
import { dbConfigured, sql } from './_lib/db.js';
import { clientIp, configured, ID_RE, overLimit, pipeline, today } from './_lib/redis.js';
import { currentUser } from './_lib/session.js';

const VERDICTS = new Set(['strong', 'okay', 'costly']);
const SHARE_TARGETS = new Set(['x', 'linkedin', 'copy', 'card', 'native', 'whatsapp']);
const MAX_EVENTS = 25;
const DAY_TTL = 60 * 60 * 24 * 800; // keep daily keys ~2 years
const HOUR_TTL = 60 * 60 * 24 * 10;

function commandsFor(ev, sid, day, hh) {
  const t = ID_RE.test(ev.track || '') ? ev.track : null;
  const c = ID_RE.test(ev.case || '') ? ev.case : null;
  const act = `cw:act:${day}`;
  const bump = (field) => [['HINCRBY', act, field, 1], ['EXPIRE', act, DAY_TTL]];
  switch (ev.e) {
    case 'visit': {
      const hourKey = `cw:uvh:${day}T${hh}`;
      const out = [
        ['INCR', `cw:pv:${day}`], ['EXPIRE', `cw:pv:${day}`, DAY_TTL],
        ['PFADD', `cw:uv:${day}`, sid], ['EXPIRE', `cw:uv:${day}`, DAY_TTL],
        ['PFADD', hourKey, sid], ['EXPIRE', hourKey, HOUR_TTL],
        ...bump(`h${hh}`),
      ];
      if (ev.new === true) out.push(...bump('new'), ...bump(`n${hh}`), ['SET', 'cw:meta:newsince', day, 'NX']);
      return out;
    }
    case 'track_start':
      return t ? [['HINCRBY', `cw:track:${t}`, 'starts', 1], ['PFADD', `cw:players:${t}`, sid], ...bump('starts')] : [];
    case 'case_view':
      return t && c ? [['HINCRBY', `cw:case:${t}`, `${c}:view`, 1]] : [];
    case 'case_answer':
      return t && c && VERDICTS.has(ev.verdict)
        ? [['HINCRBY', `cw:case:${t}`, `${c}:answer`, 1], ['HINCRBY', `cw:case:${t}`, `${c}:${ev.verdict}`, 1], ...bump('answers'), ...bump(`a${hh}`)]
        : [];
    case 'chapter_done':
      return t && Number.isInteger(ev.ch) ? [['HINCRBY', `cw:track:${t}`, `ch${ev.ch}`, 1]] : [];
    case 'track_done':
      return t ? [['HINCRBY', `cw:track:${t}`, 'completes', 1], ...bump('completes')] : [];
    case 'daily_view':
      return c ? [['HINCRBY', `cw:daily:${day}`, 'views', 1], ['HSET', `cw:daily:${day}`, 'case', c], ['EXPIRE', `cw:daily:${day}`, DAY_TTL]] : [];
    case 'daily_answer':
      return c && VERDICTS.has(ev.verdict)
        ? [['HINCRBY', `cw:daily:${day}`, 'answers', 1], ['HINCRBY', `cw:daily:${day}`, ev.verdict, 1], ...bump('answers'), ...bump(`a${hh}`)]
        : [];
    case 'share':
      return SHARE_TARGETS.has(ev.where) ? [['HINCRBY', 'cw:shares', ev.where, 1], ...bump('shares')] : [];
    case 'disagree': {
      if (!c) return [];
      const entry = JSON.stringify({ at: Date.now(), track: t, case: c, choice: /^[ABC]$/.test(ev.choice || '') ? ev.choice : null, comment: String(ev.comment || '').slice(0, 600) });
      // One per browser per case, so one person can't stack a case's count.
      return [['SET', `cw:dis:${sid}:${c}`, '1', 'NX', 'EX', 60 * 60 * 24 * 365], ['LPUSH', 'cw:disagree', entry], ['LTRIM', 'cw:disagree', 0, 1999], ['HINCRBY', 'cw:disagree:n', c, 1]];
    }
    case 'feedback': {
      const rating = Number(ev.rating);
      if (!(rating >= 1 && rating <= 5)) return [];
      const entry = JSON.stringify({
        at: Date.now(), track: t, ch: Number.isInteger(ev.ch) ? ev.ch : null, rating,
        comment: String(ev.comment || '').slice(0, 1000),
      });
      return [['LPUSH', 'cw:feedback', entry], ['LTRIM', 'cw:feedback', 0, 999], ['HINCRBY', 'cw:ratings', String(rating), 1]];
    }
    default:
      return [];
  }
}

const STORED = new Set(['visit', 'track_start', 'case_view', 'case_answer', 'chapter_done', 'track_done', 'daily_view', 'daily_answer', 'share', 'feedback', 'signin_open', 'signin_skip', 'signin_done', 'review_answer', 'disagree']);
const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

async function storeEvents(events, sid, req) {
  const rows = events.filter(ev => STORED.has(ev?.e)).map(ev => {
    const meta = {};
    if (/^[a-z0-9.-]{3,80}$/i.test(ev.ref || '')) meta.ref = ev.ref.toLowerCase();
    if (/^[a-z0-9_.-]{1,40}$/i.test(ev.src || '')) meta.src = ev.src.toLowerCase();
    if (ev.new === true) meta.new = true;
    if (Number.isInteger(ev.ch)) meta.ch = ev.ch;
    if (Number.isInteger(ev.rating)) meta.rating = ev.rating;
    if (ev.e === 'disagree' || ev.e === 'feedback') meta.comment = String(ev.comment || '').slice(0, ev.e === 'disagree' ? 600 : 1000);
    if (SHARE_TARGETS.has(ev.where)) meta.where = ev.where;
    return {
      e: ev.e, track: ID_RE.test(ev.track || '') ? ev.track : null, case_id: ID_RE.test(ev.case || '') ? ev.case : null,
      verdict: VERDICTS.has(ev.verdict) ? ev.verdict : null, choice: /^[A-Za-z0-9]{1,12}$/.test(ev.choice || '') ? ev.choice : null, meta,
    };
  });
  if (!rows.length) return;
  const user = await currentUser(req);
  await sql(
    `insert into events (sid, user_id, e, track, case_id, verdict, choice, meta)
     select $1, $2, x.e, x.track, x.case_id, x.verdict, x.choice, x.meta
     from jsonb_to_recordset($3::jsonb) as x(e text, track text, case_id text, verdict text, choice text, meta jsonb)`,
    [sid, user?.id || null, JSON.stringify(rows)],
  );
  const mail = events.find(ev => ev?.e === 'visit' && UUID_RE.test(ev.mail || ''))?.mail;
  if (mail) await sql('update email_log set clicked_at = coalesce(clicked_at, now()) where id = $1', [mail]);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!configured && !dbConfigured) return res.status(204).end();

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } } // sendBeacon sends text
  const sid = String(body?.sid || '').slice(0, 64);
  const events = Array.isArray(body?.events) ? body.events.slice(0, MAX_EVENTS) : [];
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(sid) || !events.length) return res.status(400).json({ error: 'Invalid payload' });
  // A player sends a few batches a minute; 300 leaves room for a classroom on one network.
  if (await overLimit(`track:${clientIp(req)}`, 300, 60)) return res.status(429).json({ error: 'Too many requests' });

  try {
    const day = today();
    const hh = new Date().toISOString().slice(11, 13);
    // The two stores are independent: if one is down, the other still records.
    const jobs = [];
    const plain = events.filter(ev => ev?.e !== 'disagree');
    const disagreements = events.filter(ev => ev?.e === 'disagree').slice(0, 3);
    if (configured) {
      jobs.push(pipeline(plain.flatMap(ev => commandsFor(ev || {}, sid, day, hh))));
      for (const ev of disagreements) {
        const [first, ...rest] = commandsFor(ev, sid, day, hh);
        if (first) jobs.push(pipeline([first]).then(([ok]) => (ok ? pipeline(rest) : null)));
      }
    }
    if (dbConfigured) jobs.push(storeEvents(events, sid, req));
    const failed = (await Promise.allSettled(jobs)).filter(r => r.status === 'rejected');
    failed.forEach(f => console.error('track', f.reason));
    if (failed.length === jobs.length) throw failed[0].reason;
    return res.status(204).end();
  } catch (err) {
    return res.status(502).json({ error: 'Analytics store unavailable', detail: err.message });
  }
}
