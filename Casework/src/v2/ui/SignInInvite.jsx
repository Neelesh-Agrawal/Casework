// A quiet, dismissible invitation for people who played before accounts existed.
import { useState } from 'react';
import { useAccount } from '../engine/account';
import { track } from '../engine/analytics';
import { askLater } from '../engine/rollout';
import { allEntries } from '../engine/store';

export default function SignInInvite({ onSignIn }) {
  const { user, plan } = useAccount();
  const [hidden, setHidden] = useState(false);
  if (user || !plan.invite || hidden) return null;
  const n = allEntries().length;
  return (
    <aside className="invite" aria-label="Save your progress">
      <p><b>Your {n} {n === 1 ? 'answer is' : 'answers are'} saved in this browser only.</b> Sign in to keep {n === 1 ? 'it' : 'them'} on every device.</p>
      <div className="row">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => onSignIn('invite')}>Sign in with Google</button>
        <button type="button" className="btn-text" onClick={() => { askLater(); track('signin_skip', { src: 'invite' }); setHidden(true); }}>Not now</button>
      </div>
    </aside>
  );
}
