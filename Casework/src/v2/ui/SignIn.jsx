// Sign in with Google, with an honest choice about email. Google's script loads only when this is on screen.
import { useCallback, useEffect, useRef, useState } from 'react';
import { browserTz, signIn, useAccount } from '../engine/account';
import { sessionId, track } from '../engine/analytics';
import { onLinkClick } from './router';

const GSI = 'https://accounts.google.com/gsi/client';

// Google's pop-up sign-in is not supported on iPhone and iPad, so there the whole page goes to Google and back
// (api/google.js). iPads call themselves Macs, but Macs have no touch screen.
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

function loadGoogle() {
  loadGoogle.promise ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = GSI; s.async = true;
    s.onload = () => resolve(window.google);
    s.onerror = () => { loadGoogle.promise = null; s.remove(); reject(new Error('blocked')); };
    document.head.append(s);
  });
  return loadGoogle.promise;
}

/** The form itself. `from` says where it was shown; `onStuck` runs if Google can't load at all. */
function SignInForm({ from, onDone, onStuck, onLeave, emailFirst = false, children }) {
  const { clientId, devLogin, emailReady } = useAccount();
  const button = useRef(null);
  // Ticked only when they opened this from a button that already said "email me".
  const [email, setEmail] = useState(emailFirst);
  const emailRef = useRef(email);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { track('signin_open', { src: from }); }, [from]);
  useEffect(() => { emailRef.current = email; }, [email]);

  const finish = useCallback(async (credential) => {
    setBusy(true); setError(null);
    try {
      await signIn(credential, emailRef.current ? 'daily' : 'off');
      track('signin_done', { src: from });
      onDone?.();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }, [from, onDone]);

  useEffect(() => {
    if (!clientId) return undefined;
    let live = true;
    loadGoogle().then((google) => {
      if (!live || !button.current) return;
      const redirect = isIos();
      google.accounts.id.initialize({
        client_id: clientId,
        ...(redirect ? { ux_mode: 'redirect', login_uri: `${window.location.origin}/api/google` } : { callback: r => finish(r.credential) }),
      });
      const state = redirect ? JSON.stringify({ sid: sessionId(), tz: browserTz(), emailFreq: email ? 'daily' : 'off', back: window.location.pathname }) : undefined;
      button.current.replaceChildren();
      // Google's dark button matches Casework's primary buttons; its white one disappears on the cream card. 400px is Google's maximum.
      google.accounts.id.renderButton(button.current, { state, theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center', width: Math.min(400, button.current.offsetWidth) });
    }).catch(() => {
      if (!live) return;
      setError('Google sign-in could not load. An ad blocker may be stopping it.');
      onStuck?.();
    });
    return () => { live = false; };
  }, [email, clientId, finish, onStuck]);

  return (
    <>
      <label className={`email-opt ${email ? 'is-on' : ''}`}>
        <input type="checkbox" checked={email} disabled={busy} onChange={e => setEmail(e.target.checked)} />
        <span>
          <b>Email me the daily case</b>
          <span>{emailReady
            ? 'One short email each morning with that day\'s situation. It takes two minutes to answer, and you can stop any time.'
            : 'Daily emails are starting soon. Tick this and they will begin when they launch. You can stop any time.'}</span>
        </span>
      </label>
      <div className="signin__google">
        {clientId && <div ref={button} className="signin__slot" />}
        {devLogin && <button type="button" className="btn btn-primary" onClick={() => finish(null)} disabled={busy}>Continue as test user</button>}
        {children}
      </div>
      {busy && <p role="status">Signing you in…</p>}
      {error && <p className="c-bad" role="alert">{error}</p>}
      <p className="signin__small">We keep your name, email and answers, and you can delete them any time. <a href="/privacy" className="link" onClick={e => { onLinkClick(e, '/privacy'); onLeave?.(); }}>Privacy</a></p>
    </>
  );
}

export default function SignIn({ onClose, from }) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);
  const close = useCallback(() => dialog.current?.close(), []);

  return (
    <dialog ref={dialog} className="signin" aria-labelledby="signin-title" onClose={onClose} onClick={e => e.target === dialog.current && close()}>
      <div className="signin__body">
        <button type="button" className="signin__close" aria-label="Close" onClick={close}>×</button>
        <h2 id="signin-title" className="display">{from === 'daily' ? 'Get tomorrow\'s case' : 'Save your progress'}</h2>
        <p className="muted">Your streak and answers, on any device. Everything you have played so far comes with you.</p>
        <SignInForm from={from} emailFirst={from === 'daily'} onDone={close} onLeave={close} />
      </div>
    </dialog>
  );
}

/** Shown to new players in place of the next case. `onLater` is there while they may still put it off. */
export function SignInGate({ first, onLater, onSkip }) {
  const [stuck, setStuck] = useState(false);
  const onStuck = useCallback(() => setStuck(true), []);
  const failed = new URLSearchParams(window.location.search).get('signin') === 'failed';
  return (
    <main className="page page--narrow">
      <h1 className="display page-title">{first ? 'Sign in to start' : onLater ? 'Good start. Save it?' : 'Sign in to keep playing'}</h1>
      <p className="muted">{first ? 'It is free, and your progress is saved on every device.' : onLater ? 'Sign in to keep your progress on every device. It is free. You can also play three more cases first.'
        : 'You have played your free cases. An account is free too, and everything you have played comes with you.'}</p>
      <div className="card">
        {failed && <p className="c-bad" role="alert">Google sign-in did not finish. Please try again, or continue without it.</p>}
        <SignInForm from="gate" onStuck={onStuck}>
          {onLater && <button type="button" className="signin__alt" onClick={() => { track('signin_skip', { src: 'gate' }); onLater(); }}>Maybe later</button>}
          {!onLater && (stuck || failed) && <button type="button" className="signin__alt" onClick={() => { track('signin_skip', { src: 'gate' }); onSkip(); }}>Continue without signing in</button>}
        </SignInForm>
      </div>
    </main>
  );
}
