// "What's new": a short guided tour after an update. Four slides, each with a few seconds of video recorded from the
// real app (public/whatsnew), then one step to finish setting up. There is no Skip: Next until the end, then Done.
// It only counts as seen once someone reaches the end, so closing early with Escape brings it back next time.
import { useEffect, useRef, useState } from 'react';
import { updateAccount, useAccount } from '../engine/account';
import { track } from '../engine/analytics';
import { markNewsSeen, markSetupSeen } from './news';

const SLIDES = [
  { clip: 'progress', title: 'Your progress, on every device', text: 'Sign in with Google and your answers, streak and calendar follow you. Everything you played before comes with you.' },
  { clip: 'daily', title: 'A new case every day', text: '200 new daily cases on research, AI, accessibility, writing and more. After you answer, see where every option leads.' },
  { clip: 'calendar', title: 'Your calendar is an archive', text: 'Tap any past day on Your desk to play that day\'s case. Practice never changes your streak.' },
  { clip: 'review', title: 'Missed ideas come back', text: 'A case you miss returns a few days later: think first, then see the options. And if you think a rating is wrong, tell us.' },
];
const ROLES = [
  { id: 'student', label: 'Student' },
  { id: 'junior', label: 'Junior' },
  { id: 'mid', label: 'Mid-level' },
  { id: 'senior', label: 'Senior' },
];

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Clip({ name }) {
  if (reducedMotion()) return <img className="tour__media" src={`/whatsnew/${name}.jpg`} alt="" />;
  return (
    <video key={name} className="tour__media" autoPlay muted loop playsInline preload="auto" poster={`/whatsnew/${name}.jpg`} aria-hidden="true">
      <source src={`/whatsnew/${name}.webm`} type="video/webm" />
      <source src={`/whatsnew/${name}.mp4`} type="video/mp4" />
    </video>
  );
}

export default function WhatsNew({ onClose, onSignIn, setupOnly = false }) {
  const { user, emailReady } = useAccount();
  const dialog = useRef(null);
  const [step, setStep] = useState(setupOnly ? SLIDES.length : 0);
  const [status, setStatus] = useState('');
  const last = step === SLIDES.length; // the setup step after the slides

  useEffect(() => { dialog.current.showModal(); track('signin_open', { src: 'news' }); }, []);
  useEffect(() => { if (last) { markNewsSeen(); if (user) markSetupSeen(); } }, [last, user]);

  const close = () => dialog.current?.close();
  const go = (n) => setStep(Math.max(0, Math.min(SLIDES.length, n)));
  const save = async (patch, msg) => {
    try { await updateAccount(patch); setStatus(msg); } catch (e) { setStatus(e.message); }
  };
  const onKey = (e) => {
    if (e.key === 'ArrowRight') go(step + 1);
    if (e.key === 'ArrowLeft') go(step - 1);
  };

  const s = SLIDES[step];
  return (
    <dialog ref={dialog} className="tour" aria-labelledby="tour-title" aria-describedby="tour-text" onClose={onClose} onKeyDown={onKey}>
      <div className="tour__body">
        {last && <button type="button" className="tour__close" aria-label="Close" onClick={close}>×</button>}
        <span className="tour__eyebrow">New in Casework{!last && ` · ${step + 1} of ${SLIDES.length}`}</span>

        {!last ? (
          <>
            <div className="tour__frame"><Clip name={s.clip} /></div>
            <h2 id="tour-title" className="display">{s.title}</h2>
            <p id="tour-text" className="tour__text">{s.text}</p>
          </>
        ) : user ? (
          <>
            <h2 id="tour-title" className="display">You're all set</h2>
            <p id="tour-text" className="tour__text">Two optional things that make Casework more useful for you.</p>
            <div className="tour__field">
              <span>Your level</span>
              <div className="news__chips" role="group" aria-label="Your level">
                {ROLES.map(r => (
                  <button key={r.id} type="button" className={`news__chip ${user.role === r.id ? 'is-on' : ''}`} aria-pressed={user.role === r.id}
                    onClick={() => save({ role: user.role === r.id ? null : r.id }, 'Saved')}>{r.label}</button>
                ))}
              </div>
            </div>
            <label className="tour__field tour__email">
              <span>Daily case by email<small>{emailReady ? 'One short email a day. Stop any time.' : 'Starting soon.'}</small></span>
              <input type="checkbox" checked={user.emailFreq !== 'off'} onChange={e => save({ emailFreq: e.target.checked ? 'daily' : 'off' }, e.target.checked ? 'Email on' : 'Email off')} />
            </label>
            <p className="tour__status" role="status">{status}</p>
          </>
        ) : (
          <>
            <h2 id="tour-title" className="display">Keep your progress</h2>
            <p id="tour-text" className="tour__text">Sign in with Google so your answers, streak and calendar are saved and follow you to every device.</p>
          </>
        )}

        <div className="tour__dots" aria-hidden="true">
          {[...SLIDES, null].map((_, i) => <i key={i} className={i === step ? 'is-on' : i < step ? 'is-done' : ''} />)}
        </div>

        <div className="tour__nav">
          {step > 0 && !setupOnly ? <button type="button" className="btn btn-ghost" onClick={() => go(step - 1)}>Back</button> : <span />}
          {!last && <button type="button" className="btn btn-primary" onClick={() => go(step + 1)} autoFocus>Next</button>}
          {last && user && <button type="button" className="btn btn-primary" onClick={close}>Done</button>}
          {last && !user && <button type="button" className="btn btn-primary" onClick={() => { close(); onSignIn('news'); }}>Sign in with Google</button>}
        </div>
        {last && !user && <button type="button" className="signin__alt tour__later" onClick={close}>Maybe later</button>}
      </div>
    </dialog>
  );
}
