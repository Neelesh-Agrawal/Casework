// Missed ideas come back: up to five a day, each one asked again a few days after it was missed.
import { useEffect, useMemo, useState } from 'react';
import Lesson from '../player/Lesson';
import { findCase, loadDailyCase } from '../content';
import { dueReviews, REVIEW_GAPS, saveReview } from '../engine/store';
import { track as trackEvent } from '../engine/analytics';
import { navigate, onLinkClick } from '../ui/router';

async function caseFor(item) {
  if (item.track === 'daily') return loadDailyCase(item.caseId);
  return findCase(item.caseId)?.caseData || null;
}

export default function ReviewPage({ store, setStore }) {
  // The list is fixed when the page opens, so answering one doesn't reshuffle the rest.
  const queue = useMemo(() => dueReviews(store), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [caseData, setCaseData] = useState(null);
  const [right, setRight] = useState(0);
  const item = queue[i];

  useEffect(() => {
    if (!item) return;
    let live = true;
    caseFor(item).then(c => {
      if (!live) return;
      if (c) setCaseData(c);
      else setI(n => n + 1); // a case that no longer exists is skipped
    });
    return () => { live = false; };
  }, [item]);

  if (!item) {
    const next = Object.values(store.review).filter(r => !r.done).map(r => r.due).sort()[0];
    return (
      <main className="page page--narrow">
        <span className="label">Review</span>
        <h1 className="display page-title">{queue.length ? `${right} of ${queue.length} right this time` : 'Nothing to review today'}</h1>
        <p className="muted">
          Missed cases come back after {REVIEW_GAPS[0]} days. Get one right and it returns after {REVIEW_GAPS[1]}, then {REVIEW_GAPS[2]} days, then it counts as learned.
          {next ? ` The next one is due ${new Date(`${next}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}.` : ''}
        </p>
        <div className="row">
          <a href="/daily" className="btn btn-orange" onClick={e => onLinkClick(e, '/daily')}>Today's case</a>
          <a href="/me" className="btn btn-ghost" onClick={e => onLinkClick(e, '/me')}>Your desk</a>
        </div>
      </main>
    );
  }
  if (!caseData || caseData.id !== item.caseId) return <main className="page page--narrow" aria-busy="true"><p className="muted" role="status">Opening review…</p></main>;

  return (
    <Lesson
      key={item.caseId}
      caseData={caseData}
      review
      recallFirst
      shuffleSeed={`${item.caseId}-${item.step}-${item.due}`}
      kicker={`Review ${i + 1} of ${queue.length} · you missed this ${item.step ? 'last time' : 'before'}`}
      nextLabel={i + 1 < queue.length ? 'Next review' : 'Finish'}
      onResolved={(answer) => {
        if (answer.verdict === 'strong') setRight(n => n + 1);
        setStore(saveReview(item.caseId, answer.verdict));
        trackEvent('review_answer', { track: item.track, case: item.caseId, verdict: answer.verdict, choice: answer.voteKey });
      }}
      onNext={() => { setI(n => n + 1); setCaseData(null); window.scrollTo({ top: 0 }); if (i + 1 >= queue.length) navigate('/review', { replace: true }); }}
    />
  );
}
