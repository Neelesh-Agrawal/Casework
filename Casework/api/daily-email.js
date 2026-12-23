/**
 * Sends the daily case by email. Vercel Cron calls this once an hour: 24 entries in vercel.json, because the free plan
 * runs each entry once a day, each with its own ?h= so Vercel never sees two as duplicates. It picks the people whose
 * chosen local hour has come.
 *   GET /api/daily-email   header  Authorization: Bearer <CRON_SECRET>     (?dry=1 counts who would get it;
 *                                                                             ?test=1 sends one sample to the sender's own inbox)
 *
 * Env: GMAIL_USER + GMAIL_APP_PASSWORD, or RESEND_API_KEY + MAIL_FROM ("Casework <daily@your-domain>"); CRON_SECRET, SITE_URL,
 *      MAIL_DAILY_CAP (default 95, inside both Resend's free 100 a day and Gmail's ~500), MAIL_ADDRESS (optional, shown in the footer).
 *
 * Who gets one: people who said yes, haven't played today's case, and weren't emailed today. After 14 days
 * without playing or clicking, daily drops to once a week; after 60 days it stops. Mailing people who have
 * stopped reading is how a sender ends up in spam for everyone.
 */
import { dbConfigured, sql } from './_lib/db.js';
import { dailyCaseOn } from './_lib/cases.js';
import { dailyEmail, mailProvider, sendAll } from './_lib/mail.js';
import { safeEqual } from './_lib/redis.js';

const DUE = `
  with p as (
    select u.*, (now() at time zone u.tz)::date as local_day, extract(hour from now() at time zone u.tz)::int as local_hour,
      extract(isodow from now() at time zone u.tz)::int as dow,
      greatest(u.last_seen_at, coalesce(u.email_since, u.created_at), (select max(clicked_at) from email_log l where l.user_id = u.id)) as active_at
    from users u where u.email_freq <> 'off'
  )
  select p.*, to_char(p.local_day, 'YYYY-MM-DD') as day from p
  where p.local_hour >= p.email_hour and p.local_hour < p.email_hour + 5
    and p.active_at > now() - interval '60 days'
    and case when p.email_freq = 'weekly' or p.active_at < now() - interval '14 days' then p.dow = 1
             when p.email_freq = 'weekdays' then p.dow <= 5 else true end
    and not exists (select 1 from email_log l where l.user_id = p.id and l.day = p.local_day)
    and not exists (select 1 from progress g where g.user_id = p.id and g.kind = 'daily' and g.key = to_char(p.local_day, 'YYYY-MM-DD'))
  order by p.active_at desc limit $1`;

/** Days in a row up to yesterday, from dates like "2026-12-20", newest first. */
export function streakBefore(days, today) {
  let n = 0;
  let expect = Date.parse(`${today}T00:00:00Z`) - 86_400_000;
  for (const d of days) {
    if (Date.parse(`${d}T00:00:00Z`) !== expect) break;
    n += 1;
    expect -= 86_400_000;
  }
  return n;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const secret = process.env.CRON_SECRET || (process.env.CASEWORK_DEV === '1' && !process.env.VERCEL ? 'dev' : null);
  if (!secret || !safeEqual(req.headers.authorization, `Bearer ${secret}`)) return res.status(401).json({ error: 'Not allowed' });
  const dry = req.query?.dry === '1';
  const test = req.query?.test === '1';
  if (test) {
    // Checks the email setup end to end without emailing anyone else: the sample goes to the sending account itself.
    if (!mailProvider()) return res.status(200).json({ sent: 0, reason: 'No email sender is set up (Gmail or Resend)' });
    const to = mailProvider() === 'gmail' ? process.env.GMAIL_USER : /<([^>]+)>/.exec(process.env.MAIL_FROM)?.[1] || process.env.MAIL_FROM;
    const day = new Date().toISOString().slice(0, 10);
    const { number, caseData } = dailyCaseOn(day);
    const site = `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
    const email = dailyEmail({ user: { name: 'Casework', email: to, email_freq: 'daily', unsub_token: '00000000-0000-4000-8000-000000000000' }, number, caseData, logId: '00000000-0000-4000-8000-000000000000', streak: 0, reviews: 0, site });
    email.subject = `[Test] ${email.subject}`;
    const [r] = await sendAll([email], `test-${Date.now()}`);
    // Harmless facts to help fix a login problem; never the password itself.
    const pw = process.env.GMAIL_APP_PASSWORD || '';
    const check = mailProvider() === 'gmail' ? { account: to.replace(/^(.).*(@.*)$/, '$1***$2'), passwordLength: pw.length, passwordHasSpaces: /\s/.test(pw), passwordLettersOnly: /^[a-z\s]+$/i.test(pw) } : undefined;
    return res.status(r.error ? 502 : 200).json(r.error ? { sent: 0, provider: mailProvider(), error: r.error, check } : { sent: 1, provider: mailProvider(), to: to.replace(/^(.).*(@.*)$/, '$1***$2'), subject: email.subject });
  }
  if (!dbConfigured) return res.status(200).json({ sent: 0, reason: 'No database' });
  if (!dry && !mailProvider()) return res.status(200).json({ sent: 0, reason: 'No email sender is set up (Gmail or Resend)' });

  try {
    const cap = Number(process.env.MAIL_DAILY_CAP) || 95;
    const [{ n }] = await sql(`select count(*)::int as n from email_log where created_at > now() - interval '24 hours' and status <> 'failed'`);
    const room = Math.min(100, cap - n);
    if (room <= 0) {
      console.warn('daily-email: daily cap reached');
      return res.status(200).json({ sent: 0, reason: 'Daily cap reached', cap });
    }
    const people = await sql(DUE, [room]);
    if (dry) return res.status(200).json({ due: people.length });

    // Claim each person first (the unique day rule means two overlapping runs can't both email them).
    const jobs = [];
    for (const user of people) {
      const { number, caseData } = dailyCaseOn(user.day);
      const [log] = await sql('insert into email_log (user_id, day, case_id) values ($1, $2, $3) on conflict do nothing returning id', [user.id, user.day, caseData.id]);
      if (!log) continue;
      const days = await sql(`select key from progress where user_id = $1 and kind = 'daily' order by key desc limit 400`, [user.id]);
      const [{ due }] = await sql(`select count(*)::int as due from progress where user_id = $1 and kind = 'review' and (answer->>'done') is distinct from 'true' and answer->>'due' <= $2`, [user.id, user.day]);
      jobs.push({ id: log.id, email: dailyEmail({ user, number, caseData, logId: log.id, streak: streakBefore(days.map(d => d.key), user.day), reviews: Math.min(due, 5) }) });
    }
    if (!jobs.length) return res.status(200).json({ sent: 0 });

    // Each email is marked sent or failed on its own. Failed ones are not retried today, so nobody gets one twice.
    const results = await sendAll(jobs.map(j => j.email), `daily-${jobs[0].id}`);
    await sql(
      `update email_log l set status = x.status, provider_id = x.pid, error = x.err
       from jsonb_to_recordset($1::jsonb) as x(id uuid, status text, pid text, err text) where l.id = x.id`,
      [JSON.stringify(jobs.map((j, i) => ({ id: j.id, status: results[i].error ? 'failed' : 'sent', pid: results[i].id || null, err: results[i].error || null })))],
    );
    const failed = results.filter(r => r.error);
    if (failed.length === results.length) throw new Error(failed[0].error);
    return res.status(200).json({ sent: results.length - failed.length, failed: failed.length });
  } catch (err) {
    console.error('daily-email', err);
    return res.status(502).json({ error: err.message });
  }
}
