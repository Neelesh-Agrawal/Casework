// Daily case history, drawn like a desk planner: hairline grid, the date in the corner, a soft tint and a thin
// ribbon in the colour of the call. Days played back to back share one unbroken ribbon, so a streak reads quietly.
// Every past day is also a link to that day's case, so the calendar doubles as the archive for practice.
import { useState } from 'react';
import { dailyIdFor } from '../content/daily/order.js';
import { dailyNumber, dateKey } from '../engine/daily';
import { onLinkClick } from '../ui/router';
import { VERDICT } from '../engine/scoring';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SHORT = { strong: 'Strong', okay: 'Fair', costly: 'Costly', missed: 'Missed', today: 'Today', practised: 'Practised' };
const FIRST_DAILY = '2026-10-10'; // daily case #1

function startOfWeek(d) {
  const s = new Date(d);
  s.setHours(0, 0, 0, 0);
  s.setDate(s.getDate() - ((s.getDay() + 6) % 7));
  return s;
}

const shift = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

function dayState(d, history, todayKey, firstDay, practice) {
  const k = dateKey(d);
  const e = history[k];
  if (e) return { k, e, state: e.verdict };
  if (k === todayKey) return { k, state: 'today' };
  if (k > todayKey) return { k, state: 'future' };
  // Played later from this calendar: shown, but it isn't part of the streak.
  const late = k >= FIRST_DAILY && practice?.[dailyIdFor(dailyNumber(d))];
  if (late) return { k, e: late, state: late.verdict, late: true };
  // Days before someone's first case aren't days they missed.
  if (!firstDay || k < firstDay) return { k, state: 'before' };
  return { k, state: 'missed' };
}

function label(d, s) {
  const day = d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  if (s.e) return `${day}: ${VERDICT[s.e.verdict].label}${s.late ? ' (practised later)' : ''}${s.e.title ? `, ${s.e.title}` : ''}`;
  if (s.state === 'today') return `${day}: today, not played yet`;
  if (s.state === 'future') return `${day}: coming up`;
  return s.state === 'before' ? day : `${day}: missed`;
}

function Cell({ d, history, todayKey, firstDay, practice, wide = false }) {
  const s = dayState(d, history, todayKey, firstDay, practice);
  const col = (d.getDay() + 6) % 7;
  const onTime = Boolean(s.e) && !s.late;
  const runLeft = onTime && col !== 0 && Boolean(history[dateKey(shift(d, -1))]);
  const runRight = onTime && col !== 6 && Boolean(history[dateKey(shift(d, 1))]);
  const to = s.k === todayKey ? '/daily' : s.k < todayKey && s.k >= FIRST_DAILY ? `/daily/${dailyNumber(d)}?from=cal` : null;
  const cls = `pl-cell is-${s.state} ${s.late ? 'is-late' : ''} ${s.k === todayKey ? 'is-now' : ''} ${runLeft ? 'run-l' : ''} ${runRight ? 'run-r' : ''} ${to ? 'is-link' : ''}`;
  const inner = (
    <>
      {wide && <span className="pl-cell__dow">{DAY_NAMES[col]}</span>}
      <span className="pl-cell__date">{d.getDate()}</span>
      {wide && <span className="pl-cell__word">{s.late ? SHORT.practised : SHORT[s.state] || ''}</span>}
      <span className="sr-only">{label(d, s)}{to ? (s.e ? '. Open to review' : '. Open to play') : ''}</span>
    </>
  );
  return to
    ? <a role="listitem" href={to} className={cls} title={label(d, s)} onClick={e => onLinkClick(e, to)}>{inner}</a>
    : <div role="listitem" className={cls} title={label(d, s)}>{inner}</div>;
}

/** This week, Monday to Sunday, as seven planner pages. */
export function WeekStrip({ history, practice }) {
  const todayKey = dateKey();
  const start = startOfWeek(new Date());
  const firstDay = Object.keys(history).sort()[0];
  return (
    <div className="pl pl--week" role="list" aria-label="This week">
      {Array.from({ length: 7 }, (_, i) => <Cell key={i} d={shift(start, i)} history={history} practice={practice} todayKey={todayKey} firstDay={firstDay} wide />)}
    </div>
  );
}

/** Longest run of days in a row, from date keys like "2026-12-20". */
function bestRun(keys) {
  let best = 0, run = 0, prev = null;
  for (const k of [...keys].sort()) {
    const t = Date.parse(`${k}T00:00:00Z`);
    run = prev !== null && t - prev === 86_400_000 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

/** A month you can page back through. */
export function MonthCalendar({ history, practice }) {
  const today = new Date();
  const todayKey = dateKey(today);
  const [offset, setOffset] = useState(0);
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const trail = (7 - ((lead + daysInMonth) % 7)) % 7;
  const firstDay = Object.keys(history).sort()[0];
  const monthKeys = Object.keys(history).filter(k => k.startsWith(dateKey(first).slice(0, 7)));
  const strong = monthKeys.filter(k => history[k].verdict === 'strong').length;
  const canBack = FIRST_DAILY < dateKey(first); // every month back to the first daily case

  return (
    <div className="month">
      <div className="month__head">
        <h3 className="month__title">
          <span className="display">{first.toLocaleDateString(undefined, { month: 'long' })}</span> {first.getFullYear()}
        </h3>
        <div className="month__nav">
          <button type="button" onClick={() => setOffset(o => o - 1)} disabled={!canBack} aria-label="Previous month">‹</button>
          <button type="button" onClick={() => setOffset(o => o + 1)} disabled={offset >= 0} aria-label="Next month">›</button>
        </div>
      </div>
      <dl className="month__stats">
        <div><dt>Played</dt><dd>{monthKeys.length}</dd></div>
        <div><dt>Strong calls</dt><dd>{strong}</dd></div>
        <div><dt>Longest run</dt><dd>{bestRun(monthKeys)} {bestRun(monthKeys) === 1 ? 'day' : 'days'}</dd></div>
      </dl>
      <div className="pl-dows" aria-hidden="true">{DAY_NAMES.map(n => <span key={n}>{n}</span>)}</div>
      <div className="pl" role="list" aria-label={first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}>
        {Array.from({ length: lead }, (_, i) => <div key={`a${i}`} className="pl-cell is-blank" aria-hidden="true" />)}
        {Array.from({ length: daysInMonth }, (_, i) => (
          <Cell key={i} d={new Date(first.getFullYear(), first.getMonth(), i + 1)} history={history} practice={practice} todayKey={todayKey} firstDay={firstDay} />
        ))}
        {Array.from({ length: trail }, (_, i) => <div key={`b${i}`} className="pl-cell is-blank" aria-hidden="true" />)}
      </div>
      <div className="pl-key" aria-hidden="true">
        <span><i className="is-strong" />Strong</span>
        <span><i className="is-okay" />Fair</span>
        <span><i className="is-costly" />Costly</span>
        <span><i className="is-missed" />Missed</span>
        <span><i className="is-late" />Practised later</span>
      </div>
      <p className="pl-hint">Tap any past day to play that day's case. Practice never changes your streak.</p>
    </div>
  );
}
