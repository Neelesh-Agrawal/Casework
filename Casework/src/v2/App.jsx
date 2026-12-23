import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ALL_TRACKS, DAILY_COUNT, getTrack, loadDailyCase, trackCases, TRACKS } from './content';
import { loadStore } from './engine/store';
import { dailyIdToday, dailyNumber, dateKey, previousDateKey } from './engine/daily';
import { initAccount, useAccount } from './engine/account';
import { gateAfter, postponeGate } from './engine/rollout';
import { track as trackEvent } from './engine/analytics';
import { match, usePath } from './ui/router';
import Nav from './pages/Nav';
import Home from './pages/Home';
import TrackRoom from './pages/TrackRoom';
import CasePage from './pages/CasePage';
import Playbook from './pages/Playbook';
import DailyPage from './pages/DailyPage';
import SharedCase from './pages/SharedCase';
import ReviewPage from './pages/ReviewPage';
import MePage from './pages/MePage';
import EmailPage from './pages/EmailPage';
import PrivacyPage from './pages/PrivacyPage';
import SignIn, { SignInGate } from './ui/SignIn';
import SignInInvite from './ui/SignInInvite';
import WhatsNew from './ui/WhatsNew';
import { newsSeen, setupSeen } from './ui/news';

const AdminPage = lazy(() => import('./pages/AdminPage'));

export default function App() {
  const path = usePath();
  const [store, setStore] = useState(loadStore);

  const [daily, setDaily] = useState(null); // null while loading, false if it could not load
  const { synced, user, plan, ready } = useAccount(); // answers from another device have arrived
  const [skippedGate, setSkippedGate] = useState(false); // Google couldn't load, so they were let through
  const [postponed, setPostponed] = useState(gateAfter); // "Maybe later": the number of cases that still opens
  const [showNews, setShowNews] = useState(false); // false, 'tour', or 'setup'
  const [signInFrom, setSignInFrom] = useState(null);
  const openSignIn = useCallback((from) => setSignInFrom(from), []);

  // The case follows the calendar day: a tab left open overnight picks up the new one when it is looked at again.
  useEffect(() => {
    let day = null;
    const load = () => {
      if (document.visibilityState !== 'visible' || day === dateKey()) return;
      day = dateKey();
      const number = dailyNumber();
      loadDailyCase(dailyIdToday()).then(c => setDaily(c ? { number, caseData: c } : false)).catch(() => { day = null; setDaily(false); });
    };
    load();
    document.addEventListener('visibilitychange', load);
    return () => document.removeEventListener('visibilitychange', load);
  }, []);

  useEffect(() => { initAccount(setStore); }, []);

  // What's new: the first thing anyone sees until they have watched it, and the setup step right after signing in.
  const quietPage = /^\/(admin|email|privacy)/.test(path);
  const [seenUser, setSeenUser] = useState(undefined); // undefined until the account check finishes
  const nowUser = user?.email ?? null;
  if (ready && seenUser !== nowUser) {
    if (seenUser === undefined) { if (!quietPage && (!newsSeen() || (nowUser && !setupSeen()))) setShowNews(newsSeen() ? 'setup' : 'tour'); }
    else if (seenUser === null && nowUser && !setupSeen()) setShowNews(newsSeen() ? 'setup' : 'tour');
    setSeenUser(nowUser);
  }

  // A streak only counts if the last daily was today or yesterday.
  const streak = store.daily.lastDate && store.daily.lastDate >= previousDateKey() ? store.daily.streak : 0;
  const dailyEntry = store.daily.history[dateKey()] || null;

  useEffect(() => { trackEvent('visit', {}, { once: 'visit' }); }, []);

  useEffect(() => {
    const titles = { '/daily': daily ? `Daily case #${daily.number} · Casework` : 'Daily case · Casework', '/me': 'Your desk · Casework', '/playbook': 'Your playbook · Casework', '/admin': 'Admin · Casework', '/privacy': 'Privacy · Casework', '/email': 'Email settings · Casework', '/review': 'Review · Casework' };
    const play = match('/play/:track', path) || match('/play/:track/:case', path);
    const caseTitle = play?.case && getTrack(play.track)?.chapters.flatMap(ch => ch.cases).find(c => c.id === play.case)?.title;
    document.title = play
      ? `${caseTitle ? `${caseTitle} · ` : ''}${getTrack(play.track)?.title || 'Play'} · Casework`
      : titles[path.startsWith('/daily/') ? '/daily' : path] || 'Casework - learn design judgment from real situations';
  }, [path, daily]);

  const progressFor = (t) => {
    if (!t.released) return { answered: 0, total: 0, complete: false };
    const cases = trackCases(t);
    const answers = store.tracks[t.id]?.answers || {};
    const answered = cases.filter(c => answers[c.id]).length;
    return { answered, total: cases.length, complete: answered === cases.length };
  };
  const totalCases = TRACKS.reduce((n, t) => n + trackCases(t).length, 0) + DAILY_COUNT;

  // New players sign in to go on. A case they have already answered always stays open, so the gate never
  // covers a result they are reading.
  const answered = Object.values(store.tracks).reduce((n, t) => n + Object.keys(t.answers || {}).length, 0) + Object.keys(store.daily.history).length;
  const gated = Boolean(plan.gate) && !user && !skippedGate && answered >= (plan.gate === 'start' ? 0 : postponed ?? 1);
  const gate = (
    <SignInGate
      first={answered === 0}
      onLater={plan.gate === 'after-first' && postponed === null ? () => setPostponed(postponeGate(answered)) : undefined}
      onSkip={() => setSkippedGate(true)}
    />
  );

  let page;
  const params = new URLSearchParams(window.location.search);
  const play = match('/play/:track', path);
  const playCase = match('/play/:track/:case', path);
  if (playCase) {
    const t = getTrack(playCase.track);
    const exists = t?.chapters.some(ch => ch.cases.some(c => c.id === playCase.case));
    page = exists && gated && !store.tracks[t.id]?.answers?.[playCase.case]
      ? gate
      : exists
      ? <CasePage key={path + window.location.search} track={t} caseId={playCase.case} store={store} setStore={setStore} review={params.get('review') === '1'} />
      : <NotFound />;
  } else if (play) {
    const t = getTrack(play.track);
    const done = params.has('done') ? Number(params.get('done')) : null;
    page = t
      ? <TrackRoom key={t.id + (done ?? '')} track={t} store={store} setStore={setStore} doneChapter={Number.isInteger(done) ? done : null} />
      : <NotFound />;
  } else if (path === '/playbook') {
    page = <Playbook store={store} />;
  } else if (match('/daily/:n', path) && Number(match('/daily/:n', path).n) !== dailyNumber()) {
    // A shared link. Always open to play, so a friend's link never lands on a sign-in page.
    const n = Number(match('/daily/:n', path).n);
    page = Number.isInteger(n) && n >= 1 && n < dailyNumber() ? <SharedCase key={n} number={n} store={store} setStore={setStore} /> : <NotFound />;
  } else if (path === '/daily' || match('/daily/:n', path)) {
    page = gated && !dailyEntry
      ? gate
      : <DailyPage key={`${daily ? daily.number : 'none'}-${synced}`} daily={daily} onSignIn={openSignIn} store={store} setStore={setStore} streak={streak} />;
  } else if (path === '/me') {
    page = <MePage onSignIn={openSignIn} store={store} tracks={ALL_TRACKS} streak={streak} />;
  } else if (path === '/review') {
    page = <ReviewPage store={store} setStore={setStore} />;
  } else if (path === '/email') {
    page = <EmailPage />;
  } else if (path === '/privacy') {
    page = <PrivacyPage />;
  } else if (path === '/admin') {
    page = <Suspense fallback={null}><AdminPage /></Suspense>;
  } else if (path === '/') {
    page = <Home onNews={() => setShowNews('tour')} store={store} tracks={ALL_TRACKS} progressFor={progressFor} daily={daily} dailyEntry={dailyEntry} streak={streak} totalCases={totalCases} />;
  } else {
    page = <NotFound />;
  }

  return (
    <>
      <Nav path={path} streak={streak} onSignIn={openSignIn} />
      {(path === '/' || (play && !gated)) && <SignInInvite onSignIn={openSignIn} />}
      {page}
      {showNews && !signInFrom && <WhatsNew setupOnly={showNews === 'setup'} onClose={() => setShowNews(false)} onSignIn={openSignIn} />}
      {signInFrom && <SignIn from={signInFrom} onClose={() => setSignInFrom(null)} />}
    </>
  );
}

function NotFound() {
  return (
    <main className="page page--narrow">
      <h1 className="display page-title">This room doesn't exist.</h1>
      <p className="muted">Even Launchly's office has limits. <a href="/" className="link">Back to the lobby →</a></p>
    </main>
  );
}
