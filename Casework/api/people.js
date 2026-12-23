/**
 * Evidence for the /admin People tab: who signed up, who comes back, whether calls get better, and email.
 *   GET /api/people    header  x-admin-key: <ADMIN_KEY env>
 * A "person" is an account, or a browser that never signed in. Someone's anonymous visits before signing in on
 * that browser count as theirs. Days are UTC. Numbers start on the day this database was connected.
 */
import { dbConfigured, sql } from './_lib/db.js';
import { clientIp, overLimit, safeEqual } from './_lib/redis.js';

const PEOPLE = `
  ev as materialized (
    select e.*, coalesce(e.user_id::text, l.user_id::text, e.sid) as person, (e.at at time zone 'UTC')::date as day
    from events e left join sid_links l on l.sid = e.sid
  ),
  firsts as (select person, min(day) as first_day from ev group by person),
  active as (select distinct person, day from ev)`;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const expected = process.env.ADMIN_KEY || (process.env.CASEWORK_DEV === '1' && !process.env.VERCEL ? 'dev' : null);
  if (!expected) return res.status(503).json({ error: 'ADMIN_KEY is not set on the server' });
  if (await overLimit(`admin:${clientIp(req)}`, 30, 600)) return res.status(429).json({ error: 'Too many attempts. Wait ten minutes.' });
  if (!safeEqual(req.headers['x-admin-key'], expected)) return res.status(401).json({ error: 'Wrong key' });
  if (!dbConfigured) return res.status(200).json({ configured: false });

  try {
    const [totals, retention, cohorts, learning, sources, roles, email, people, hardest, signin, weekly] = await Promise.all([
      sql(`select (select min(at) from events) as since,
             (select count(*)::int from users) as accounts,
             (select count(*)::int from users where created_at > now() - interval '7 days') as accounts7,
             (select count(*)::int from users where last_seen_at > now() - interval '7 days') as active7,
             (select count(*)::int from users where email_freq <> 'off') as subscribers`),
      // Of the people whose day N has already finished, how many were here again on or after day 1, and in days 7-13 and 28-34.
      sql(`with ${PEOPLE}, t as (select (now() at time zone 'UTC')::date as today)
           select k.id, count(*)::int as people,
             count(*) filter (where exists (select 1 from active a where a.person = f.person and a.day between f.first_day + k.a and f.first_day + k.b))::int as back
           from firsts f cross join t cross join (values ('d1', 1, 1), ('w1', 7, 13), ('w4', 28, 34)) as k(id, a, b)
           where f.first_day + k.b < t.today group by k.id`),
      sql(`with ${PEOPLE}
           select to_char(date_trunc('week', f.first_day), 'YYYY-MM-DD') as week, ((a.day - date_trunc('week', f.first_day)::date) / 7)::int as n, count(distinct f.person)::int as people
           from firsts f join active a using (person)
           where f.first_day > (now() - interval '9 weeks')::date group by 1, 2 order by 1, 2`),
      // Each answer scored against everyone's average on that same case, so harder cases don't look like getting worse.
      // Only first tries, only cases 10 or more people answered, only people with 20 or more such answers.
      sql(`with ${PEOPLE}, a as (
             select distinct on (person, case_id) person, case_id, at, (verdict = 'strong')::int as strong
             from ev where e in ('case_answer', 'daily_answer') and case_id is not null order by person, case_id, at
           ), c as (select case_id, avg(strong) as rate from a group by case_id having count(*) >= 10),
           s as (select a.person, a.strong - c.rate as diff, row_number() over (partition by a.person order by a.at) as i, count(*) over (partition by a.person) as n from a join c using (case_id)),
           p as (select person, avg(diff) filter (where i <= 10) as early, avg(diff) filter (where i > n - 10) as late from s where n >= 20 group by person)
           select count(*)::int as people, avg(early)::float as early, avg(late)::float as late, count(*) filter (where late > early)::int as better, stddev_samp(late - early)::float as sd from p`),
      sql(`with ${PEOPLE}, v as (select distinct on (person) person, coalesce(meta->>'src', meta->>'ref', 'direct or unknown') as source from ev where e = 'visit' order by person, at)
           select source, count(*)::int as people, count(*) filter (where exists (select 1 from ev x where x.person = v.person and x.e in ('case_answer', 'daily_answer')))::int as answered,
             count(*) filter (where (select count(*) from active a where a.person = v.person) > 1)::int as back
           from v group by source order by people desc limit 12`),
      sql(`select coalesce(role, 'not said') as role, count(*)::int as people from users group by 1 order by 2 desc`),
      sql(`select to_char(day, 'YYYY-MM-DD') as day, count(*) filter (where status = 'sent')::int as sent, count(clicked_at)::int as clicked, count(*) filter (where status = 'failed')::int as failed,
             count(*) filter (where exists (select 1 from progress p where p.user_id = l.user_id and p.kind = 'daily' and p.key = to_char(l.day, 'YYYY-MM-DD')))::int as played
           from email_log l where day > (now() - interval '30 days')::date group by 1 order by 1 desc`),
      sql(`select u.name, u.email, u.role, u.email_freq as "emailFreq", u.created_at as joined, u.last_seen_at as seen,
             count(p.*)::int as answers, count(p.*) filter (where p.verdict = 'strong')::int as strong, count(distinct p.key) filter (where p.kind = 'daily')::int as dailies
           from users u left join progress p on p.user_id = u.id group by u.id order by u.last_seen_at desc limit 200`),
      sql(`select case_id as "caseId", count(*)::int as answers, round(100 * avg((verdict = 'strong')::int))::int as strong
           from events where e in ('case_answer', 'daily_answer') and case_id is not null group by 1 having count(*) >= 10 order by 3 limit 10`),
      sql(`select coalesce(meta->>'src', 'other') as place, count(distinct sid) filter (where e = 'signin_open')::int as saw,
             count(distinct sid) filter (where e = 'signin_done')::int as done, count(distinct sid) filter (where e = 'signin_skip')::int as skipped
           from events where e in ('signin_open', 'signin_done', 'signin_skip') group by 1 order by 2 desc`),
      // North star: people who answered new cases on two or more different days in a week, Monday to Sunday.
      sql(`with ${PEOPLE}, a as (
             select person, case_id, min(day) as day from ev where e in ('case_answer', 'daily_answer') and case_id is not null group by 1, 2
           ), w as (select person, date_trunc('week', day)::date as week from a group by 1, 2 having count(distinct day) >= 2)
           select to_char(g.week, 'YYYY-MM-DD') as week, count(w.person)::int as people,
             count(*) filter (where exists (select 1 from w p where p.person = w.person and p.week = g.week - 7))::int as kept
           from (select (date_trunc('week', now() at time zone 'UTC')::date - 7 * i) as week from generate_series(0, 7) i) g
           left join w on w.week = g.week group by g.week order by g.week`),
    ]);
    return res.status(200).json({ configured: true, totals: totals[0], retention, cohorts, learning: learning[0], sources, roles, email, people, hardest, signin, weekly });
  } catch (err) {
    console.error('people', err);
    return res.status(502).json({ error: 'Database unavailable' });
  }
}
