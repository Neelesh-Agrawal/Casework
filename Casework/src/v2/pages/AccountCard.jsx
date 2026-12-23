// Account settings on Your desk: email, experience level, sign out, delete.
import { useState } from 'react';
import { deleteAccount, signOut, updateAccount, useAccount } from '../engine/account';

const ROLES = [
  { id: '', label: 'Not set' },
  { id: 'student', label: 'Student' },
  { id: 'junior', label: 'Junior (0 to 2 years)' },
  { id: 'mid', label: 'Mid (3 to 5 years)' },
  { id: 'senior', label: 'Senior (6 years or more)' },
  { id: 'other', label: 'Not a designer' },
];

const OFTEN = [
  { id: 'daily', label: 'Every day' },
  { id: 'weekdays', label: 'Weekdays' },
  { id: 'weekly', label: 'Mondays only' },
];

const hourLabel = (h) => new Date(2026, 0, 1, h).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

export default function AccountCard({ user }) {
  const { emailReady } = useAccount();
  const [status, setStatus] = useState({});
  const [confirming, setConfirming] = useState(false);

  const run = async (job, saved) => {
    setStatus({ busy: true });
    try { await job(); setStatus({ saved }); } catch (e) { setStatus({ error: e.message }); }
  };

  const initial = (user.name || user.email)[0].toUpperCase();
  const emailOn = user.emailFreq !== 'off';
  return (
    <section className="card account rise rise-5" aria-label="Your account">
      <div className="account__row account__who">
        <span className="account__avatar" aria-hidden="true">{initial}</span>
        <div className="account__id">
          <b>{user.name || 'Signed in'}</b>
          <span>{user.email}</span>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" disabled={status.busy} onClick={() => run(signOut)}>Sign out</button>
      </div>

      <label className="account__row">
        <span className="account__label"><b>Your experience</b><span>Optional. It helps us see which cases suit which level.</span></span>
        <select className="account__select" value={user.role || ''} disabled={status.busy} onChange={e => run(() => updateAccount({ role: e.target.value || null }), 'Saved')}>
          {ROLES.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
      </label>

      <div className="account__row account__row--stack">
        <div className="account__switch-row">
          <span className="account__label" id="email-label">
            <b>Daily case by email</b>
            <span>{emailReady
              ? 'One short email with that day\'s case, so you don\'t forget. Turn it off any time.'
              : 'Daily emails are starting soon. Turn this on and they will begin as soon as they launch.'}</span>
          </span>
          <button
            type="button" role="switch" aria-checked={emailOn} aria-labelledby="email-label" className={`switch ${emailOn ? 'is-on' : ''}`} disabled={status.busy}
            onClick={() => run(() => updateAccount({ emailFreq: emailOn ? 'off' : 'daily' }), emailOn ? 'Email turned off' : emailReady ? 'Email turned on' : 'Saved. Emails start when they launch.')}
          ><i /></button>
        </div>
        {emailOn && (
          <div className="account__email-opts">
            <label className="account__inline">How often
              <select className="account__select" value={user.emailFreq} disabled={status.busy} onChange={e => run(() => updateAccount({ emailFreq: e.target.value }), 'Saved')}>
                {OFTEN.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </label>
            <label className="account__inline">Send after
              <select className="account__select" value={user.emailHour} disabled={status.busy} onChange={e => run(() => updateAccount({ emailHour: Number(e.target.value) }), 'Saved')}>
                {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
              </select>
            </label>
          </div>
        )}
      </div>

      {(status.saved || status.error) && <p role="status" className={status.error ? 'c-bad account__status' : 'account__status'}>{status.error || status.saved}</p>}

      {confirming ? (
        <div className="account__confirm">
          <p><b>Delete your account and every saved answer?</b> This also clears this browser. It can't be undone.</p>
          <div className="row">
            <button type="button" className="btn btn-danger btn-sm" disabled={status.busy} onClick={() => run(deleteAccount)}>Delete everything</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)}>Keep my account</button>
          </div>
        </div>
      ) : (
        <button type="button" className="account__delete" onClick={() => setConfirming(true)}>Delete my account</button>
      )}
    </section>
  );
}
