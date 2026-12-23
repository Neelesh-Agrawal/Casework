// One case on one page: the situation, the key facts, your call. After you answer, the options
// stay where they are and become the answer key, with the lesson directly underneath, so nothing
// has to be remembered from a previous screen.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getPerson } from '../content/cast';
import { gradeDecision, VERDICT } from '../engine/scoring';
import { castVote, MIN_VOTES_TO_SHOW, totalVotes } from '../engine/stats';
import { CHOICE_VISUALS } from '../ui/mocks';
import { ComposeBody, SpotBody, TriageBody } from './HandsOn';
import { shuffled } from './shuffle';
import { track as trackEvent } from '../engine/analytics';

function useKeys(handler, active) {
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return;
      handler(e);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handler, active]);
}

const TAP_SLOP = 10;        // px a finger can drift and still count as a tap
const SCROLL_SETTLE = 300;  // ms after the page last scrolled before a tap counts

/**
 * On touch screens, a flick or a tap to stop a moving page can land as a click on whatever
 * option is under the finger. Returns touch handlers for the options container and a check
 * that says whether the click that just fired was a real tap.
 */
function useTapGuard() {
  const lastScroll = useRef(0);
  const touch = useRef(null);

  useEffect(() => {
    const onScroll = () => { lastScroll.current = performance.now(); };
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => window.removeEventListener('scroll', onScroll, { capture: true });
  }, []);

  const handlers = useMemo(() => ({
    onTouchStart: (e) => {
      const t = e.touches[0];
      touch.current = { x: t.clientX, y: t.clientY, moved: false, scrolling: performance.now() - lastScroll.current < SCROLL_SETTLE };
    },
    onTouchMove: (e) => {
      const s = touch.current;
      const t = e.touches[0];
      if (s && (Math.abs(t.clientX - s.x) > TAP_SLOP || Math.abs(t.clientY - s.y) > TAP_SLOP)) s.moved = true;
    },
  }), []);

  const isRealTap = useCallback((e) => {
    const s = touch.current;
    touch.current = null;
    if (!s || e.detail === 0) return true; // mouse, pen or keyboard
    return !s.moved && !s.scrolling && performance.now() - lastScroll.current >= SCROLL_SETTLE;
  }, []);

  return [handlers, isRealTap];
}

/** Older cases without a written situation fall back to their scene lines. */
function situationText(caseData) {
  if (caseData.situation) return caseData.situation;
  return (caseData.scene || []).map(b => `${getPerson(b.who).name.split(' ')[0]}: "${b.says}"`).join(' ');
}

export default function Lesson({ caseData, kicker, priorAnswer, review = false, recallFirst = false, shuffleSeed, onResolved, onNext, nextLabel = 'Next case', onView, header }) {
  const [recalled, setRecalled] = useState(!recallFirst);
  const [disagreeOpen, setDisagreeOpen] = useState(false);
  const [initialAnswer] = useState(review ? null : priorAnswer || null);
  const [result, setResult] = useState(initialAnswer);
  const [votes, setVotes] = useState(undefined);
  const callRef = useRef(null);
  const nextRef = useRef(null);

  useEffect(() => { onView?.(caseData.id); }, [caseData.id, onView]);
  useEffect(() => {
    if (initialAnswer) castVote(caseData.id, initialAnswer.voteKey).then(setVotes);
  }, [caseData.id, initialAnswer]);

  const resolve = useCallback((graded, extra = {}) => {
    const answer = { verdict: graded.verdict, meters: graded.meters, voteKey: graded.voteKey, ...extra };
    setResult(answer);
    onResolved?.(answer);
    castVote(caseData.id, graded.voteKey).then(setVotes);
    // Scroll so the question, the marked options and the outcome are on screen together.
    setTimeout(() => {
      callRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      nextRef.current?.focus({ preventScroll: true });
    }, 300);
  }, [caseData.id, onResolved]);

  useKeys(useCallback((e) => {
    // Enter on a focused link or button belongs to that link or button.
    if (e.key === 'Enter' && e.target instanceof HTMLElement && e.target !== nextRef.current && e.target.closest('a, button, summary')) return;
    if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); onNext(); }
  }, [onNext]), Boolean(result));

  return (
    <main className="lesson">
      {header}
      <div className="lesson__head rise">
        <span className="label">{kicker}</span>
        <h1 className="display lesson__title">{caseData.title}</h1>
      </div>

      <section className="lesson__situation rise rise-2" aria-label="The situation">
        <p className="situation">{situationText(caseData)}</p>
        {caseData.evidence?.length > 0 && (
          <div className="evidence" aria-label="Key facts">
            {caseData.evidence.map((e, i) => (
              <div className="note" key={e.label} style={{ '--tilt': `${[-1.2, 0.8, -0.4][i % 3]}deg` }}>
                <b>{e.value}</b>
                <span>{e.label}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section ref={callRef} className="lesson__call rise rise-3" aria-label="Your call">
        {caseData.kind === 'decision' && (
          <>
            <h2 className="ask">{caseData.ask}</h2>
            {recalled ? <Choices caseData={caseData} result={result} votes={votes} onChoose={resolve} seed={shuffleSeed} /> : (
              <div className="recall">
                <p>Before you see the options: what would you do, and why? Decide, then check.</p>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setRecalled(true)}>Show the options</button>
              </div>
            )}
          </>
        )}
        {caseData.kind === 'spot' && <SpotBody caseData={caseData} result={result} onResolve={resolve} />}
        {caseData.kind === 'compose' && <ComposeBody caseData={caseData} result={result} onResolve={resolve} />}
        {caseData.kind === 'triage' && <TriageBody caseData={caseData} result={result} onResolve={resolve} />}
      </section>

      {result && (
        <section className="lesson__learn" aria-label="What happened and why">
          {caseData.kind !== 'decision' && <Outcome caseData={caseData} result={result} votes={votes} />}
          <div className="lesson-card rise rise-2">
            <span className="lesson-card__label">The principle</span>
            <h2 className="display">{caseData.debrief.principle}</h2>
            <p>{caseData.debrief.insight}</p>
            <div className="lesson-card__trap">
              <span className="lesson-card__label">Why the other answers tempt people</span>
              <p>{caseData.debrief.trap}</p>
            </div>
            {caseData.source && (
              <a className="lesson-card__source" href={caseData.source.url} target="_blank" rel="noreferrer">Source: {caseData.source.label}</a>
            )}
          </div>
          <Disagree caseData={caseData} result={result} open={disagreeOpen} onClose={() => setDisagreeOpen(false)} />
          <div className="lesson__foot">
            {!disagreeOpen && <DisagreeLink caseId={caseData.id} onOpen={() => setDisagreeOpen(true)} />}
            <button type="button" ref={nextRef} className="btn btn-orange" onClick={onNext}>
              {nextLabel} <span className="kbd">Enter</span>
            </button>
          </div>
        </section>
      )}
    </main>
  );
}

function Choices({ caseData, result, votes, onChoose, seed }) {
  const choices = useMemo(() => shuffled(caseData.choices, seed || caseData.id), [caseData, seed]);
  const total = totalVotes(votes);
  const showPct = Boolean(votes) && total >= MIN_VOTES_TO_SHOW;
  const revealed = Boolean(result);
  const [tapHandlers, isRealTap] = useTapGuard();

  const choose = useCallback((id) => {
    if (result) return;
    const graded = gradeDecision(caseData, id);
    onChoose(graded, { choiceId: id, outcome: graded.choice.outcome });
  }, [caseData, result, onChoose]);

  useKeys(useCallback((e) => {
    const target = choices[Number(e.key) - 1];
    if (target) choose(target.id);
  }, [choices, choose]), !result);

  if (revealed) {
    // Your pick first, then the strong call, then the rest: the order you want to read them in.
    const order = [...choices].sort((x, y) => rank(x, result) - rank(y, result));
    return (
      <>
        <Verdict verdict={result.verdict} total={total} votes={votes} />
        <div className="answers" role="list" aria-label="All three options and what they led to">
          {order.map((c) => {
            const picked = result.choiceId === c.id;
            const pct = showPct ? Math.round(((votes[c.id] || 0) / total) * 100) : null;
            const Visual = c.visual && CHOICE_VISUALS[c.visual];
            return (
              <div role="listitem" key={c.id} className={`answer is-${c.verdict} ${picked ? 'is-picked' : ''}`}>
                <div className="answer__head">
                  <span className={`tag tag--${c.verdict}`}>{VERDICT[c.verdict].label}</span>
                  {picked && <span className="answer__you">Your pick</span>}
                  {showPct && <span className="answer__pct">{pct}% chose this</span>}
                </div>
                {Visual && <span className="choice__visual" aria-hidden="true"><Visual /></span>}
                <p className="answer__text">{c.text}</p>
                {picked || c.verdict === 'strong' ? (
                  <p className="answer__outcome"><span>What happened</span>{c.outcome}</p>
                ) : (
                  <details className="answer__more">
                    <summary>What would have happened</summary>
                    <p className="answer__outcome">{c.outcome}</p>
                  </details>
                )}
              </div>
            );
          })}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="choices" role="group" aria-label="Your options" {...tapHandlers}>
        {choices.map((c, i) => {
          const Visual = c.visual && CHOICE_VISUALS[c.visual];
          return (
            <button type="button" key={c.id} className="choice" onClick={(e) => { if (isRealTap(e)) choose(c.id); }}>
              {Visual && <span className="choice__visual" aria-hidden="true"><Visual /></span>}
              <span className="choice__key">{i + 1}</span>
              <span className="choice__text">{c.text}</span>
            </button>
          );
        })}
      </div>
      <p className="hint"><span className="hint--keys">Press 1 to {choices.length}, or </span>choose an option</p>
    </>
  );
}

const rank = (c, result) => (c.id === result.choiceId ? 0 : c.verdict === 'strong' ? 1 : 2);

const VERDICT_LINE = {
  strong: 'This is the call an experienced designer would make.',
  okay: 'It helps, but there is a stronger option.',
  costly: 'This one backfires. The stronger option is below.',
};

function Verdict({ verdict, total, votes }) {
  const crowd = votes === undefined ? null
    : total <= 1 ? 'You are the first to answer this one.'
      : total < MIN_VOTES_TO_SHOW ? `One of the first ${total} designers to answer.`
        : `${total.toLocaleString()} designers answered.`;
  return (
    <div className={`verdict verdict--${verdict} rise`} role="status">
      <b>{VERDICT[verdict].label}.</b> <span>{VERDICT_LINE[verdict]}</span>
      {crowd && <small>{crowd}</small>}
    </div>
  );
}

const DISAGREED = 'casework.disagreed';

const disagreed = (id) => { try { return JSON.parse(localStorage.getItem(DISAGREED) || '{}')[id] === true; } catch { return false; } };

function DisagreeLink({ caseId, onOpen }) {
  if (disagreed(caseId)) return <span className="lesson__foot-note">Thanks, your view was sent.</span>;
  return <button type="button" className="lesson__foot-link" onClick={onOpen}>I disagree with this</button>;
}

/** "I disagree": which option do you think is best, and why. We read these to fix unfair cases. */
function Disagree({ caseData, result, open, onClose }) {
  const [pick, setPick] = useState(caseData.kind === 'decision' ? result.choiceId || '' : '');
  const [why, setWhy] = useState('');
  if (!open) return null;
  const submit = (e) => {
    e.preventDefault();
    trackEvent('disagree', { case: caseData.id, track: caseData.id.split('-')[0], choice: pick || undefined, comment: why.trim().slice(0, 600) });
    try { localStorage.setItem(DISAGREED, JSON.stringify({ ...JSON.parse(localStorage.getItem(DISAGREED) || '{}'), [caseData.id]: true })); } catch { /* fine */ }
    onClose();
  };
  return (
    <form className="disagree" onSubmit={submit}>
      <b>Which option would you choose?</b>
      {caseData.kind === 'decision' && (
        <div className="disagree__options">
          {caseData.choices.map(c => (
            <label key={c.id} className={pick === c.id ? 'is-on' : ''}>
              <input type="radio" name={`dis-${caseData.id}`} value={c.id} checked={pick === c.id} onChange={() => setPick(c.id)} />
              {c.text}
            </label>
          ))}
        </div>
      )}
      <label className="disagree__why">
        <span>What did we miss? A fact, or a reason the rating is wrong.</span>
        <textarea className="input" rows={3} maxLength={600} value={why} onChange={e => setWhy(e.target.value)} required minLength={10} />
      </label>
      <div className="row">
        <button type="submit" className="btn btn-primary btn-sm">Send</button>
        <button type="button" className="btn-text" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

function Outcome({ caseData, result, votes }) {
  const v = VERDICT[result.verdict];
  const total = totalVotes(votes);
  const score = caseData.kind === 'spot' ? `You found ${result.found} of ${caseData.hotspots.length}.`
    : caseData.kind === 'compose' ? `${result.points} of ${caseData.slots.length * 2} points.`
      : caseData.kind === 'triage' ? `${result.points} of ${result.max} points.` : null;

  let crowd = null;
  if (votes === undefined) crowd = null;
  else if (total <= 1) crowd = 'You are the first designer to answer this one.';
  else if (total < MIN_VOTES_TO_SHOW) crowd = `One of the first ${total} designers to answer this.`;
  else if (caseData.kind === 'spot') {
    const avg = Object.entries(votes).reduce((s, [k, c]) => s + Number(k.slice(1)) * c, 0) / total;
    crowd = `Designers find ${avg.toFixed(1)} of ${caseData.hotspots.length} on average. ${total.toLocaleString()} played.`;
  } else if (caseData.kind !== 'decision') {
    crowd = `${Math.round(((votes.strong || 0) / total) * 100)}% of ${total.toLocaleString()} designers got this fully right.`;
  } else crowd = `${total.toLocaleString()} designers answered.`;

  return (
    <div className={`outcome outcome--${result.verdict} rise`}>
      <span className={`tag tag--${result.verdict}`}>{v.label}</span>
      {score && <p className="outcome__score">{score}</p>}
      {result.outcome && (
        <>
          <span className="label">What happened</span>
          <p className="outcome__story">{result.outcome}</p>
        </>
      )}
      {crowd && <p className="outcome__crowd">{crowd}</p>}
    </div>
  );
}
