// One earlier daily case by its number: from the calendar (practice) or a shared link.
// Answers are saved as practice in the account, and never change the streak or today's case.
import { useEffect, useState } from 'react';
import Lesson from '../player/Lesson';
import { loadDailyCase } from '../content';
import { dailyIdFor } from '../content/daily/order.js';
import { track as trackEvent } from '../engine/analytics';
import { saveAnswer } from '../engine/store';
import { navigate } from '../ui/router';

export default function SharedCase({ number, store, setStore }) {
  const fromCalendar = new URLSearchParams(window.location.search).get('from') === 'cal';
  const [caseData, setCaseData] = useState(null); // null while loading, false if it failed
  useEffect(() => {
    loadDailyCase(dailyIdFor(number)).then(c => setCaseData(c || false)).catch(() => setCaseData(false));
  }, [number]);

  if (caseData === null) return <main className="page page--narrow" aria-busy="true"><p className="muted" role="status">Opening case #{number}…</p></main>;
  if (!caseData) {
    return (
      <main className="page page--narrow">
        <h1 className="display page-title">This case didn't load.</h1>
        <p className="muted">Check your connection, then try again.</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>Try again</button>
      </main>
    );
  }
  const before = Object.values(store.daily.history).find(e => e.number === number) || store.tracks.daily?.answers?.[caseData.id];
  return (
    <Lesson
      caseData={caseData}
      kicker={`Daily case #${number} · practice`}
      priorAnswer={before}
      nextLabel={fromCalendar ? 'Back to your calendar' : "Play today's case"}
      onResolved={(answer) => {
        setStore(saveAnswer('daily', caseData.id, { ...answer, number, title: caseData.title }));
        trackEvent('case_answer', { track: 'daily', case: caseData.id, verdict: answer.verdict, choice: answer.voteKey });
      }}
      onNext={() => navigate(fromCalendar ? '/me' : '/daily')}
    />
  );
}
