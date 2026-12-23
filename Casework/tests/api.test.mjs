// Checks sign-in, progress sync, email and people analytics against an in-memory Postgres. No network, no real email.
//   node --test tests/api.test.mjs
process.env.CASEWORK_DEV = '1';
delete process.env.DATABASE_URL; delete process.env.VERCEL; delete process.env.GOOGLE_CLIENT_ID;
import assert from 'node:assert/strict';
import { createSign, generateKeyPairSync } from 'node:crypto';
import { after, before, test } from 'node:test';

const { default: auth } = await import('../api/auth.js');
const { default: account } = await import('../api/account.js');
const { default: track } = await import('../api/track.js');
const { default: people } = await import('../api/people.js');
const { default: unsubscribe } = await import('../api/unsubscribe.js');
const { default: dailyEmail, streakBefore } = await import('../api/daily-email.js');
const { sql } = await import('../api/_lib/db.js');
const { verifyGoogleToken } = await import('../api/_lib/google.js');
const { dailyCaseOn } = await import('../api/_lib/cases.js');

async function hit(handler, method, { body, query = {}, cookie, headers = {} } = {}) {
  const out = { status: 200, headers: {} };
  const res = { setHeader(k, v) { out.headers[k.toLowerCase()] = v; }, status(c) { out.status = c; return res; }, json(b) { out.body = b; return res; }, end() { return res; } };
  await handler({ method, body, query, headers: { host: 'localhost', origin: 'http://localhost', cookie, ...headers } }, res);
  out.cookie = out.headers['set-cookie']?.split(';')[0];
  return out;
}
const entry = (caseId, verdict, at, extra = {}) => ({ kind: 'case', key: caseId, track: 'ux', caseId, at, answer: { verdict, voteKey: 'A', at }, ...extra });
const SID = 'browser-0001';
const realFetch = globalThis.fetch;
let cookie;
let sentMail = [];
let mailFails = false;

before(() => {
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://api.resend.com')) {
      if (mailFails) return new Response(JSON.stringify({ message: 'domain not verified' }), { status: 403 });
      const mails = JSON.parse(init.body); sentMail.push(...mails);
      return new Response(JSON.stringify({ data: mails.map((_, i) => ({ id: `re_${i}` })) }));
    }
    throw new Error(`unexpected network call: ${url}`);
  };
});
after(() => { globalThis.fetch = realFetch; });

test('google token: accepts a good one, refuses every kind of bad one', async () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const make = (claims, header = { alg: 'RS256', kid: 'k' }) => {
    const head = `${b64(header)}.${b64({ iss: 'https://accounts.google.com', aud: 'me', sub: '1', email: 'A@x.com', email_verified: true, exp: Date.now() / 1000 + 60, ...claims })}`;
    return `${head}.${createSign('RSA-SHA256').update(head).sign(privateKey).toString('base64url')}`;
  };
  const opts = { keyFor: async () => publicKey.export({ format: 'jwk' }) };
  assert.equal((await verifyGoogleToken(make({}), 'me', opts)).email, 'a@x.com');
  for (const bad of [{ aud: 'other' }, { iss: 'evil.com' }, { exp: 1 }, { email_verified: false }]) await assert.rejects(verifyGoogleToken(make(bad), 'me', opts));
  await assert.rejects(verifyGoogleToken(make({}, { alg: 'none' }), 'me', opts));
  const [h, , s] = make({}).split('.');
  await assert.rejects(verifyGoogleToken(`${h}.${b64({ iss: 'accounts.google.com', aud: 'me', sub: '2', email: 'b@x.com', email_verified: true, exp: 9e9 })}.${s}`, 'me', opts), /signature/);
  await assert.rejects(verifyGoogleToken('junk', 'me', opts));
});

test('anonymous play is recorded, then joined to the account at sign-in', async () => {
  await hit(track, 'POST', { body: { sid: SID, events: [{ e: 'visit', src: 'reddit', new: true }, { e: 'case_answer', track: 'ux', case: 'ux-01', verdict: 'strong', choice: 'B' }] } });
  assert.equal((await hit(auth, 'POST', { headers: { origin: 'https://evil.com' }, body: {} })).status, 403);
  const r = await hit(auth, 'POST', { body: { sid: SID, tz: 'Asia/Kolkata', emailFreq: 'daily' } });
  assert.equal(r.status, 200); assert.equal(r.body.isNew, true); assert.equal(r.body.user.emailFreq, 'daily');
  assert.match(r.headers['set-cookie'], /HttpOnly; SameSite=Lax/);
  cookie = r.cookie;
  assert.equal((await sql('select tz from users'))[0].tz, 'Asia/Kolkata');
  const again = await hit(auth, 'POST', { body: { sid: SID, tz: 'Mars/Base', emailFreq: 'off' } });
  assert.equal(again.body.isNew, false); assert.equal(again.body.user.emailFreq, 'daily', 'signing in again never changes the email choice');
  assert.equal((await hit(auth, 'GET', { cookie })).body.user.email, 'dev@example.com');
  assert.equal((await hit(auth, 'GET', { cookie: 'cw_session=nope' })).body.user, null);
});

test('iphone sign-in: needs the matching csrf cookie, and only returns to our own pages', async () => {
  const { default: google } = await import('../api/google.js');
  const go = (body, c) => hit(google, 'POST', { body, cookie: c, headers: { origin: 'https://accounts.google.com' } });
  const bad = await go({ credential: 'x', g_csrf_token: 'a' }, 'g_csrf_token=b');
  assert.equal(bad.status, 303); assert.match(bad.headers.location, /signin=failed/); assert.equal(bad.cookie, undefined);
  const state = JSON.stringify({ sid: 'iphone-0001', tz: 'Asia/Kolkata', emailFreq: 'daily', back: '/play/ux/ux-02' });
  const good = await go({ credential: 'x', g_csrf_token: 'a', state }, 'g_csrf_token=a');
  assert.equal(good.headers.location, '/play/ux/ux-02'); assert.match(good.cookie, /^cw_session=/);
  for (const back of ['//evil.com', 'https://evil.com', '/\\\\evil.com']) assert.equal((await go({ g_csrf_token: 'a', state: JSON.stringify({ back }) }, 'g_csrf_token=a')).headers.location, '/');
  await sql(`delete from sid_links where sid = 'iphone-0001'`);
});

test('progress: saves, merges newest case answer, keeps first daily answer, rejects junk', async () => {
  const now = Date.now();
  assert.equal((await hit(account, 'POST', { body: { entries: [] } })).status, 401);
  await hit(account, 'POST', { cookie, body: { entries: [entry('ux-01', 'okay', now - 5000), { kind: 'daily', key: '2026-12-01', caseId: 'daily-51', at: now, answer: { verdict: 'strong' } }] } });
  const r = await hit(account, 'POST', { cookie, body: { entries: [
    entry('ux-01', 'strong', now), entry('ux-01', 'costly', now - 9000), entry('ux-02', 'brilliant', now), entry('../etc', 'strong', now), null,
    { kind: 'daily', key: '2026-12-01', caseId: 'daily-52', at: now + 1, answer: { verdict: 'costly' } },
  ] } });
  const got = Object.fromEntries(r.body.entries.map(e => [e.key, e.answer.verdict]));
  assert.equal(got['2026-12-01'], 'strong');
  assert.equal(got['ux-01'], 'strong');
  assert.equal(r.body.entries.length, 2);
});

test('reviews: saved, newest wins, bad review fields cleaned', async () => {
  const at = Date.now();
  const r = await hit(account, 'POST', { cookie, body: { entries: [
    { kind: 'review', key: 'ux-05', track: 'ux', caseId: 'ux-05', at, answer: { verdict: 'costly', step: 0, due: '2026-12-26', done: false } },
    { kind: 'review', key: 'ux-06', track: 'ux', caseId: 'ux-06', at, answer: { verdict: 'okay', step: 99, due: 'tomorrow', done: 'yes' } },
    { kind: 'review', key: 'nope', track: 'ux', caseId: 'ux-07', at, answer: { verdict: 'okay' } },
  ] } });
  const rev = Object.fromEntries(r.body.entries.filter(e => e.kind === 'review').map(e => [e.key, e.answer]));
  assert.deepEqual(Object.keys(rev).sort(), ['ux-05', 'ux-06']);
  assert.equal(rev['ux-06'].step, 3); assert.equal(rev['ux-06'].due, undefined); assert.equal(rev['ux-06'].done, false);
  await hit(account, 'POST', { cookie, body: { entries: [{ kind: 'review', key: 'ux-05', track: 'ux', caseId: 'ux-05', at: at + 5, answer: { verdict: 'strong', step: 1, due: '2027-01-05' } }] } });
  const again = await hit(account, 'POST', { cookie, body: { entries: [{ kind: 'review', key: 'ux-05', track: 'ux', caseId: 'ux-05', at: at - 5, answer: { verdict: 'costly', step: 0, due: '2026-12-20' } }] } });
  assert.equal(again.body.entries.find(e => e.key === 'ux-05').answer.step, 1, 'an older review never overwrites a newer one');
  await sql(`delete from progress where kind = 'review'`);
});

test('email: due in local time, once a day, not after playing, respects choice, cap and failure', async () => {
  process.env.RESEND_API_KEY = 'x'; process.env.MAIL_FROM = 'Casework <daily@example.com>';
  const run = (headers = { authorization: 'Bearer dev' }) => hit(dailyEmail, 'GET', { headers });
  assert.equal((await run({})).status, 401);
  const [{ h, day }] = await sql(`select extract(hour from now() at time zone 'UTC')::int as h, to_char(now() at time zone 'UTC', 'YYYY-MM-DD') as day`);
  await sql(`update users set tz = 'UTC', email_hour = $1`, [(h + 1) % 24]);
  if (h !== 23) assert.equal((await run()).body.sent, 0, 'too early');
  await sql('update users set email_hour = $1', [h]);
  assert.equal((await run()).body.sent, 1);
  assert.equal((await run()).body.sent, 0, 'never twice in a day');
  const m = sentMail[0];
  const c = dailyCaseOn(day);
  assert.ok(m.subject.startsWith(c.caseData.title)); assert.match(m.text, /\/daily\/\d+\?mail=/); assert.equal(m.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  assert.ok(!m.html.includes('undefined') && !m.text.includes('undefined'));

  const mail = /mail=([0-9a-f-]{36})/.exec(m.text)[1];
  await hit(track, 'POST', { cookie, body: { sid: SID, events: [{ e: 'visit', src: 'email', mail }] } });
  assert.equal((await sql('select count(clicked_at)::int as n from email_log'))[0].n, 1);

  await sql('delete from email_log');
  await hit(account, 'POST', { cookie, body: { entries: [{ kind: 'daily', key: day, caseId: c.caseData.id, at: Date.now(), answer: { verdict: 'strong' } }] } });
  assert.equal((await run()).body.sent, 0, 'already played today');
  await sql(`delete from progress where key = $1`, [day]);

  mailFails = true;
  assert.equal((await run()).status, 502);
  assert.equal((await sql('select status from email_log'))[0].status, 'failed');
  mailFails = false;
  await sql('delete from email_log');

  await sql(`update users set last_seen_at = now() - interval '70 days', email_since = now() - interval '70 days'`);
  assert.equal((await run()).body.sent, 0, 'stops after 60 quiet days');
  await sql('update users set last_seen_at = now(), email_since = now()');

  const token = /t=([0-9a-f-]{36})/.exec(m.text)[1];
  assert.equal((await hit(unsubscribe, 'GET', { query: { t: token } })).body.emailFreq, 'daily');
  assert.equal((await hit(unsubscribe, 'GET', { query: { t: token } })).body.emailFreq, 'daily', 'opening the link changes nothing');
  assert.equal((await hit(unsubscribe, 'POST', { query: { t: token }, body: 'List-Unsubscribe=One-Click', headers: { origin: undefined } })).body.emailFreq, 'off');
  assert.equal((await run()).body.sent, 0, 'unsubscribed');
  assert.equal((await hit(unsubscribe, 'POST', { query: { t: 'x' } })).status, 400);
});

test('gmail sender: from address, one by one, one failure does not stop the rest', async () => {
  const { sendAll, mailProvider, dailyEmail } = await import('../api/_lib/mail.js');
  const keep = { k: process.env.RESEND_API_KEY, f: process.env.MAIL_FROM };
  delete process.env.RESEND_API_KEY; delete process.env.MAIL_FROM;
  process.env.GMAIL_USER = 'casework.daily@gmail.com'; process.env.GMAIL_APP_PASSWORD = 'test';
  assert.equal(mailProvider(), 'gmail');
  const c = dailyCaseOn('2026-12-24');
  const mk = (email) => dailyEmail({ user: { name: 'A', email, email_freq: 'daily', unsub_token: '00000000-0000-4000-8000-000000000000' }, number: c.number, caseData: c.caseData, logId: '11111111-1111-4111-8111-111111111111', streak: 0 });
  const seen = [];
  const transport = { sendMail: async (m) => { seen.push(m); if (m.to === 'bad@x.com') throw new Error('rejected'); return { messageId: `<${seen.length}@gmail>` }; } };
  const r = await sendAll([mk('a@x.com'), mk('bad@x.com'), mk('c@x.com')], 'k', { transport });
  assert.deepEqual(r.map(x => Boolean(x.error)), [false, true, false]);
  assert.equal(seen[0].from, 'Casework <casework.daily@gmail.com>');
  assert.equal(seen[0].headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  delete process.env.GMAIL_USER; delete process.env.GMAIL_APP_PASSWORD;
  if (keep.k) process.env.RESEND_API_KEY = keep.k; if (keep.f) process.env.MAIL_FROM = keep.f;
});

test('streak in the email counts back from yesterday', () => {
  assert.equal(streakBefore(['2026-12-20', '2026-12-19', '2026-12-17'], '2026-12-21'), 2);
  assert.equal(streakBefore(['2026-12-19'], '2026-12-21'), 0);
});

test('people: retention, sources and learning add up', async () => {
  await sql('delete from events');
  const ev = (sid, daysAgo, e = 'visit', extra = {}) => sql(`insert into events (sid, at, e, case_id, verdict, meta) values ($1, now() - make_interval(days => $2), $3, $4, $5, $6)`, [sid, daysAgo, e, extra.c || null, extra.v || null, JSON.stringify(extra.meta || {})]);
  await ev('person-aa', 10, 'visit', { meta: { src: 'reddit' } }); await ev('person-aa', 9); await ev('person-aa', 2);
  await ev('person-bb', 10); await ev('person-cc', 0);
  for (let p = 0; p < 12; p += 1) for (let i = 0; i < 20; i += 1) await sql(`insert into events (sid, at, e, case_id, verdict) values ($1, now() - make_interval(mins => $2), 'case_answer', $3, $4)`, [`learner-${p}`, 100 - i, `ux-${10 + i}`, p < 6 && i >= 10 ? 'strong' : 'okay']);
  assert.equal((await hit(people, 'GET', { headers: { 'x-admin-key': 'wrong' } })).status, 401);
  const { body } = await hit(people, 'GET', { headers: { 'x-admin-key': 'dev' } });
  const r = Object.fromEntries(body.retention.map(x => [x.id, [x.back, x.people]]));
  assert.deepEqual(r.d1, [1, 2]); // aa came back, bb didn't; today's people are too new to judge
  assert.equal(r.w4, undefined);
  assert.deepEqual(body.sources.find(s => s.source === 'reddit'), { source: 'reddit', people: 1, answered: 0, back: 1 });
  assert.equal(body.learning.people, 12); assert.equal(body.learning.better, 6);
  assert.ok(Math.abs(body.learning.late - body.learning.early) < 1e-9, 'half better, half worse: no overall change');
  assert.equal(body.totals.accounts, 1);
  // Everyone answered on one day only, so nobody is a two-day practiser until someone comes back in the same week.
  assert.equal(body.weekly.length, 8); assert.equal(body.weekly.reduce((n, w) => n + w.people, 0), 0);
  const [{ mon }] = await sql(`select date_trunc('week', now() at time zone 'UTC') - interval '7 days' as mon`);
  for (const [w, d, c] of [[0, 1, 'ux-01'], [0, 3, 'ux-02'], [-1, 1, 'ux-03'], [-1, 2, 'ux-04'], [-2, 1, 'ux-05'], [-2, 1, 'ux-06']]) {
    await sql(`insert into events (sid, at, e, case_id, verdict) values ('regular-01', $1, 'case_answer', $2, 'okay')`, [new Date(+new Date(mon) + (w * 7 + d) * 86400000 + 43200000 - new Date(mon).getTimezoneOffset() * 60000).toISOString(), c]);
  }
  const { body: b2 } = await hit(people, 'GET', { headers: { 'x-admin-key': 'dev' } });
  assert.deepEqual(b2.weekly.slice(-4).map(w => [w.people, w.kept]), [[0, 0], [1, 0], [1, 1], [0, 0]]);
});

test('deleting an account removes everything linked to it', async () => {
  await hit(track, 'POST', { body: { sid: SID, events: [{ e: 'visit' }] } });
  assert.equal((await hit(account, 'DELETE', { cookie })).status, 200);
  for (const t of ['users', 'sessions', 'progress', 'sid_links', 'email_log']) assert.equal((await sql(`select count(*)::int as n from ${t}`))[0].n, 0, t);
  assert.equal((await sql('select count(*)::int as n from events where sid = $1', [SID]))[0].n, 0);
  assert.equal((await hit(auth, 'GET', { cookie })).body.user, null);
});
