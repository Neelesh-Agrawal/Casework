// Local persistence for progress, the daily streak, and which cases this browser already voted on.
// Everything is wrapped so private windows / blocked storage degrade to an in-memory session.

const KEY = 'casework.v2';
const BACKUP_KEY = 'casework.v2.backup'; // a copy of this browser's progress from just before its first sign-in

const EMPTY = {
  tracks: {},
  daily: { streak: 0, best: 0, lastDate: null, history: {} },
  voted: {},
  review: {}, // caseId -> { track, step, due, done, verdict, at }: missed ideas coming back
};

let memory = null;
let onSave = () => {}; // set by account.js, so a signed-in person's answers are also saved to their account
export const setSaveListener = (fn) => { onSave = fn; };

function read() {
  if (memory) return memory;
  try {
    const raw = window.localStorage.getItem(KEY);
    const saved = raw ? JSON.parse(raw) : null;
    memory = saved ? { ...EMPTY, ...saved, review: saved.review || startReviews(saved) } : structuredClone(EMPTY);
  } catch {
    memory = structuredClone(EMPTY);
  }
  return memory;
}

// ─── Missed ideas come back ──────────────────────────────────────────────
// A missed case returns 3 days later. Right again: 10 days, then 30, then it's learned. Wrong: back to 3 days.
export const REVIEW_GAPS = [3, 10, 30];
export const REVIEWS_PER_DAY = 5;
const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return isoDay(d); };

/** For people who played before reviews existed: their misses start coming back now, a few a day, not all at once. */
function startReviews(saved) {
  const missed = [];
  for (const [track, t] of Object.entries(saved.tracks || {})) {
    for (const [caseId, a] of Object.entries(t.answers || {})) if (a.verdict && a.verdict !== 'strong') missed.push({ caseId, track, at: a.at || 0 });
  }
  for (const a of Object.values(saved.daily?.history || {})) if (a.caseId && a.verdict && a.verdict !== 'strong') missed.push({ caseId: a.caseId, track: 'daily', at: a.at || 0 });
  missed.sort((a, b) => b.at - a.at);
  return Object.fromEntries(missed.map((m, i) => [m.caseId, { track: m.track, step: 0, due: addDays(Math.floor(i / 3)), done: false, verdict: 'costly', at: Date.now() }]));
}

function scheduleMiss(store, caseId, track) {
  if (store.review[caseId]) return store.review;
  const item = { track, step: 0, due: addDays(REVIEW_GAPS[0]), done: false, verdict: 'costly', at: Date.now() };
  onSave({ kind: 'review', key: caseId, track, caseId, answer: item, at: item.at });
  return { ...store.review, [caseId]: item };
}

/** Records how a review went and schedules the next one. */
export function saveReview(caseId, verdict) {
  const store = read();
  const old = store.review[caseId];
  if (!old) return store;
  const right = verdict === 'strong';
  const step = right ? old.step + 1 : 0;
  const item = { ...old, step, verdict, done: right && step >= REVIEW_GAPS.length, due: addDays(REVIEW_GAPS[Math.min(step, REVIEW_GAPS.length - 1)]), at: Date.now(), last: isoDay() };
  onSave({ kind: 'review', key: caseId, track: old.track, caseId, answer: item, at: item.at });
  return write({ ...store, review: { ...store.review, [caseId]: item } });
}

/** Ideas due today, oldest first, minus those already reviewed today (so a day never holds more than five). */
export function dueReviews(store = read()) {
  const today = isoDay();
  const doneToday = Object.values(store.review).filter(r => r.last === today).length;
  return Object.entries(store.review)
    .filter(([, r]) => !r.done && r.due <= today)
    .sort((a, b) => (a[1].due < b[1].due ? -1 : 1))
    .slice(0, Math.max(0, REVIEWS_PER_DAY - doneToday))
    .map(([caseId, r]) => ({ caseId, ...r }));
}

function write(next) {
  memory = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable, progress lives for this session only.
  }
  return next;
}

export function loadStore() {
  return read();
}

export function getTrackProgress(trackId) {
  return read().tracks[trackId] || { answers: {}, completedAt: null };
}

export function saveAnswer(trackId, caseId, answer) {
  const store = read();
  const track = store.tracks[trackId] || { answers: {}, completedAt: null };
  const saved = { ...answer, at: Date.now() };
  onSave({ kind: 'case', key: caseId, track: trackId, caseId, answer: saved, at: saved.at });
  return write({
    ...store,
    review: answer.verdict === 'strong' ? store.review : scheduleMiss(store, caseId, trackId),
    tracks: {
      ...store.tracks,
      [trackId]: { ...track, answers: { ...track.answers, [caseId]: saved } },
    },
  });
}

export function markTrackComplete(trackId) {
  const store = read();
  const track = store.tracks[trackId] || { answers: {} };
  if (track.completedAt) return store;
  return write({ ...store, tracks: { ...store.tracks, [trackId]: { ...track, completedAt: Date.now() } } });
}

export function markBriefed(trackId, chapterIdx) {
  const store = read();
  const track = store.tracks[trackId] || { answers: {}, completedAt: null };
  const briefed = track.briefed || [];
  if (briefed.includes(chapterIdx)) return store;
  return write({ ...store, tracks: { ...store.tracks, [trackId]: { ...track, briefed: [...briefed, chapterIdx] } } });
}

export function resetTrack(trackId) {
  const store = read();
  const tracks = { ...store.tracks };
  delete tracks[trackId];
  onSave({ resetTrack: trackId });
  return write({ ...store, tracks });
}

export function hasVoted(caseId) {
  return Boolean(read().voted[caseId]);
}

export function markVoted(caseId) {
  const store = read();
  return write({ ...store, voted: { ...store.voted, [caseId]: true } });
}

export function saveDaily(dateKey, previousDateKey, entry) {
  const store = read();
  const daily = store.daily;
  if (daily.history[dateKey]) return store;
  const continues = daily.lastDate === previousDateKey;
  const streak = continues ? daily.streak + 1 : 1;
  const saved = { ...entry, at: Date.now() };
  onSave({ kind: 'daily', key: dateKey, caseId: entry.caseId, answer: saved, at: saved.at });
  return write({
    ...store,
    review: entry.verdict === 'strong' ? store.review : scheduleMiss(store, entry.caseId, 'daily'),
    daily: {
      streak,
      best: Math.max(daily.best, streak),
      lastDate: dateKey,
      history: { ...daily.history, [dateKey]: saved },
    },
  });
}

/** Everything answered in this browser, in the shape /api/account stores. */
export function allEntries() {
  const { tracks, daily } = read();
  const entries = [];
  for (const [track, t] of Object.entries(tracks)) {
    for (const [caseId, answer] of Object.entries(t.answers || {})) entries.push({ kind: 'case', key: caseId, track, caseId, answer, at: answer.at });
  }
  for (const [caseId, answer] of Object.entries(read().review)) entries.push({ kind: 'review', key: caseId, track: answer.track, caseId, answer, at: answer.at });
  for (const [day, answer] of Object.entries(daily.history)) {
    if (answer.caseId) entries.push({ kind: 'daily', key: day, caseId: answer.caseId, answer, at: answer.at || Date.parse(`${day}T12:00:00`) });
  }
  return entries;
}

const DAY = 86_400_000;

/** Streak numbers from the days played: the run that ends on the latest day, and the longest run ever. */
export function streaksFrom(days) {
  let run = 0;
  let best = 0;
  let prev = null;
  for (const d of [...days].sort()) {
    const t = Date.parse(`${d}T00:00:00Z`);
    run = prev !== null && t - prev === DAY ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return { streak: run, best };
}

/** Adds answers saved in the account (from another device) to this browser. */
export function mergeEntries(entries) {
  const store = read();
  const tracks = { ...store.tracks };
  const history = { ...store.daily.history };
  const voted = { ...store.voted };
  const review = { ...store.review };
  for (const { kind, key, track, caseId, answer } of entries) {
    voted[caseId] = true; // already counted when it was first answered
    if (kind === 'daily') { history[key] ||= { ...answer, caseId }; continue; }
    if (kind === 'review') { if (!review[key] || (answer.at || 0) > (review[key].at || 0)) review[key] = { ...answer, track }; continue; }
    const t = tracks[track] || { answers: {}, completedAt: null };
    const mine = t.answers?.[key];
    if (!mine || (answer.at || 0) > (mine.at || 0)) tracks[track] = { ...t, answers: { ...t.answers, [key]: answer } };
  }
  const days = Object.keys(history).sort();
  const { streak, best } = streaksFrom(days);
  return write({ ...store, tracks, voted, review, daily: { streak, best: Math.max(best, store.daily.best || 0), lastDate: days.at(-1) || null, history } });
}

/** Kept once and never overwritten, so progress from before accounts existed can always be recovered. */
export function backupOnce() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw && !window.localStorage.getItem(BACKUP_KEY)) window.localStorage.setItem(BACKUP_KEY, raw);
  } catch { /* storage unavailable */ }
}

export function deleteBackup() {
  try { window.localStorage.removeItem(BACKUP_KEY); } catch { /* storage unavailable */ }
}

/** After signing out, so the next person on a shared computer starts clean. */
export function clearProgress() {
  return write({ ...structuredClone(EMPTY), voted: read().voted });
}
