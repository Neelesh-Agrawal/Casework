// The People tab: the evidence that Casework is used, returned to, and useful. Data from /api/people.
import { useEffect, useState } from 'react';

const RETURN = [
  { id: 'd1', label: 'Came back the next day' },
  { id: 'w1', label: 'Came back in week 2' },
  { id: 'w4', label: 'Came back in week 5' },
];
const ROLE = { student: 'Student', junior: 'Junior', mid: 'Mid', senior: 'Senior', other: 'Not a designer', 'not said': 'Not said' };
const PLACE = { gate: 'New player, asked to go on', invite: 'Existing player, invitation', daily: 'After the daily case', desk: 'Your desk', nav: 'Sign in button' };
const FREQ = { daily: 'Every day', weekdays: 'Weekdays', weekly: 'Mondays', off: 'Off' };
const MIN = 20; // below this, a percentage says more about chance than about people

const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '-');
const day = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

const ALL_START = '2026-10-01';

/** Totals from the old counters (before accounts), so the story starts in October, not today. */
function useHistory(adminKey) {
  const [h, setH] = useState(null);
  useEffect(() => {
    const to = new Date().toISOString().slice(0, 10);
    fetch(`/api/admin?from=${ALL_START}&to=${to}&compare=0`, { headers: { 'x-admin-key': adminKey } })
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        if (!j?.configured) return;
        const sum = (f) => j.days.reduce((n, d) => n + (Number(f(d)) || 0), 0);
        const first = j.days.find(d => d.visits > 0)?.day;
        setH({ visitors: j.unique.cur, visits: sum(d => d.visits), answers: sum(d => d.act.answers), daily: sum(d => d.daily.answers), first });
      })
      .catch(() => {});
  }, [adminKey]);
  return h;
}

function Kpi({ value, label, hint }) {
  return <div className="kpi"><b>{value}</b><span>{label}</span>{hint && <small>{hint}</small>}</div>;
}

export default function AdminPeople({ adminKey, titleOf }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const history = useHistory(adminKey);

  useEffect(() => {
    fetch('/api/people', { headers: { 'x-admin-key': adminKey } })
      .then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setD({ ...j, now: Date.now() }); })
      .catch(e => setError(e.message));
  }, [adminKey]);

  if (error) return <p className="c-bad">{error}</p>;
  if (!d) return <p className="muted" role="status">Loading people…</p>;
  if (!d.configured) return <section className="admin-sec"><h2 className="display">Accounts are not connected yet</h2><p className="muted">Add a Neon Postgres database in Vercel, under Storage, then redeploy. The steps are in docs/SETUP.md.</p></section>;

  const t = d.totals;
  const sent = d.email.reduce((n, e) => n + e.sent, 0);
  const clicked = d.email.reduce((n, e) => n + e.clicked, 0);
  const weeks = [...new Set(d.cohorts.map(c => c.week))];
  const width = Math.max(1, ...d.cohorts.map(c => c.n + 1));
  const at = (w, n) => d.cohorts.find(c => c.week === w && c.n === n)?.people;
  const L = d.learning;
  const change = L.people ? Math.round((L.late - L.early) * 100) : 0;
  const margin = L.people > 1 ? Math.round((1.96 * L.sd / Math.sqrt(L.people)) * 100) : null;
  const now = d.weekly.at(-1);
  const last = d.weekly.at(-2);
  const since = t.since ? day(t.since) : 'today';

  return (
    <div className="admin-report">
      <section className="admin-sec admin-sec--lead">
        <span className="admin-sec__eyebrow">The number to grow</span>
        <div className="lead">
          <div className="lead__big"><b>{now.people}</b><span>two-day practisers this week</span></div>
          <p className="muted">People who answered new cases on two or more days, Monday to Sunday. Last week: <b>{last.people}</b>.</p>
        </div>
        <div className="spark" aria-label="Two-day practisers, last eight weeks">
          {d.weekly.map(w => {
            const top = Math.max(1, ...d.weekly.map(x => x.people));
            return <span key={w.week} title={`Week of ${day(w.week)}: ${w.people}`}><i style={{ height: `${Math.max(4, (w.people / top) * 100)}%` }} /><small>{day(w.week)}</small></span>;
          })}
        </div>
      </section>

      <div className="kpis">
        <Kpi value={t.accounts} label="Accounts" hint={`${t.accounts7} new this week`} />
        <Kpi value={t.active7} label="Active this week" />
        <Kpi value={t.subscribers} label="Get the email" hint={t.accounts ? `${pct(t.subscribers, t.accounts)} of accounts` : null} />
        <Kpi value={sent ? pct(clicked, sent) : '-'} label="Email clicks, 30 days" hint={sent ? `${clicked} of ${sent}` : 'None sent yet'} />
      </div>

      {history && (
        <p className="admin-note">
          <b>Before accounts</b>, since {history.first ? day(history.first) : 'October'}: {history.visitors.toLocaleString()} visitors, {history.visits.toLocaleString()} visits and {history.answers.toLocaleString()} answers ({history.daily.toLocaleString()} of them daily cases). Those are totals only, so who came back is counted from {since}.
        </p>
      )}

      <section className="admin-sec">
        <h2 className="display">Do people come back?</h2>
        <div className="kpis kpis--three">
          {RETURN.map(({ id, label }) => {
            const r = d.retention.find(x => x.id === id);
            return <Kpi key={id} value={r ? pct(r.back, r.people) : '-'} label={label} hint={r ? `${r.back} of ${r.people}${r.people < MIN ? ', too few to trust yet' : ''}` : 'Not enough days yet'} />;
          })}
        </div>
        {weeks.length > 0 && (
          <details className="admin-more">
            <summary>Week by week</summary>
            <div className="table-wrap">
              <table className="table cohort">
                <thead><tr><th>First visit, week of</th>{Array.from({ length: width }, (_, n) => <th key={n}>{n === 0 ? 'People' : `Week ${n + 1}`}</th>)}</tr></thead>
                <tbody>
                  {weeks.map(w => {
                    const base = at(w, 0) || 0;
                    const reached = Math.floor((d.now - Date.parse(w)) / 604800000);
                    return (
                      <tr key={w}>
                        <td className="nowrap">{day(w)}</td>
                        <td>{base}</td>
                        {Array.from({ length: width - 1 }, (_, i) => {
                          const n = i + 1;
                          if (n > reached) return <td key={n} />;
                          const share = base ? (at(w, n) || 0) / base : 0;
                          return <td key={n} style={{ background: `color-mix(in srgb, var(--blue) ${Math.round(share * 50)}%, transparent)` }}>{Math.round(share * 100)}%</td>;
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </section>

      <section className="admin-sec">
        <h2 className="display">Do their calls get better?</h2>
        {L.people >= MIN ? (
          <p><b className={change > 0 ? 'c-good' : change < 0 ? 'c-bad' : ''}>{change > 0 ? '+' : ''}{change} points</b> more strong calls in their last 10 cases than their first 10. {L.better} of {L.people} people improved; the true change is likely between {change - margin} and {change + margin} points.</p>
        ) : <p className="muted">Not enough data yet: {L.people} of the {MIN} people needed. Someone counts after 20 cases that at least 10 people have played.</p>}
      </section>

      <div className="admin-cols">
        <section className="admin-sec">
          <h2 className="display">Where people come from</h2>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Source</th><th>People</th><th>Answered</th><th>Came back</th></tr></thead>
            <tbody>{d.sources.map(s => <tr key={s.source}><td>{s.source}</td><td>{s.people}</td><td>{pct(s.answered, s.people)}</td><td>{pct(s.back, s.people)}</td></tr>)}</tbody>
          </table></div>
          <p className="admin-hint">Add ?src=name to links you post, like casework.vercel.app/?src=linkedin.</p>
        </section>
        <section className="admin-sec">
          <h2 className="display">Sign-in</h2>
          {d.signin.length === 0 ? <p className="muted">Nobody has been asked yet.</p> : (
            <div className="table-wrap"><table className="table">
              <thead><tr><th>Asked where</th><th>Saw it</th><th>Signed in</th><th>Not now</th></tr></thead>
              <tbody>{d.signin.map(s => <tr key={s.place}><td>{PLACE[s.place] || s.place}</td><td>{s.saw}</td><td>{s.done}</td><td>{s.skipped}</td></tr>)}</tbody>
            </table></div>
          )}
          {d.roles.some(r => r.role !== 'not said') && (
            <p className="admin-hint">Experience: {d.roles.map(r => `${ROLE[r.role]} ${r.people}`).join(', ')}</p>
          )}
        </section>
      </div>

      {(d.email.length > 0 || d.hardest.length > 0) && (
        <div className="admin-cols">
          {d.email.length > 0 && (
            <section className="admin-sec">
              <h2 className="display">Daily email</h2>
              <div className="table-wrap table-wrap--short"><table className="table">
                <thead><tr><th>Date</th><th>Sent</th><th>Clicked</th><th>Played</th><th>Failed</th></tr></thead>
                <tbody>{d.email.map(e => <tr key={e.day}><td className="nowrap">{day(e.day)}</td><td>{e.sent}</td><td>{pct(e.clicked, e.sent)}</td><td>{pct(e.played, e.sent)}</td><td className={e.failed ? 'c-bad' : ''}>{e.failed}</td></tr>)}</tbody>
              </table></div>
            </section>
          )}
          {d.hardest.length > 0 && (
            <section className="admin-sec">
              <h2 className="display">Hardest cases</h2>
              <div className="table-wrap table-wrap--short"><table className="table">
                <thead><tr><th>Case</th><th>Answers</th><th>Strong</th></tr></thead>
                <tbody>{d.hardest.map(h => <tr key={h.caseId}><td>{titleOf(h.caseId)}</td><td>{h.answers}</td><td className={h.strong < 33 ? 'c-bad' : ''}>{h.strong}%</td></tr>)}</tbody>
              </table></div>
              <p className="admin-hint">Below about 33% is what guessing gives: check those cases.</p>
            </section>
          )}
        </div>
      )}

      <section className="admin-sec">
        <h2 className="display">Accounts <span className="admin-count">{d.people.length}</span></h2>
        {d.people.length === 0 ? <p className="muted">Nobody has signed in yet.</p> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Person</th><th>Experience</th><th>Joined</th><th>Last seen</th><th>Cases</th><th>Strong</th><th>Email</th></tr></thead>
            <tbody>{d.people.map(p => (
              <tr key={p.email}>
                <td><b>{p.name || '-'}</b><br /><span className="muted">{p.email}</span></td><td>{ROLE[p.role] || '-'}</td>
                <td className="nowrap">{day(p.joined)}</td><td className="nowrap">{day(p.seen)}</td>
                <td>{p.answers}</td><td>{pct(p.strong, p.answers)}</td><td>{FREQ[p.emailFreq]}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}
