// Who gets asked to sign in, and how firmly. The server sends the settings (see api/auth.js).
//   New players:       the gate. They sign in to go on, after one free case by default.
//   Existing players:  only ever an invitation they can dismiss, shown to a growing share of them.
import { allEntries } from './store';

const COHORT_KEY = 'casework.cohort';
const LATER_KEY = 'casework.signinLater';
const GATE_KEY = 'casework.gateAfter';
const EXTRA_CASES = 3;
const WEEK = 7 * 86_400_000;

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };

// Decided once per browser, on the first visit after accounts launched: anyone with an answer already is "existing" for good.
const cohort = (() => {
  if (typeof window === 'undefined') return 'existing';
  const known = get(COHORT_KEY);
  if (known) return known;
  const c = allEntries().length > 0 ? 'existing' : 'new';
  put(COHORT_KEY, c);
  return c;
})();

// Google refuses sign-in inside the browsers built into other apps, so people there are never asked.
export function inAppBrowser(ua = navigator.userAgent) {
  return /LinkedInApp|Instagram|FBAN|FBAV|FB_IAB|Twitter|Snapchat|Pinterest|TikTok|musical_ly|; wv\)|Line\/|MicroMessenger/i.test(ua);
}

/** A stable number from 0 to 99 for this browser, so raising the percentage only ever adds people. */
export function bucket(id) {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) % 100;
}

export function rolloutFor(settings, sid) {
  if (!settings || inAppBrowser()) return { gate: null, invite: false };
  if (cohort === 'new') return { gate: settings.newPlayers === 'optional' ? null : settings.newPlayers, invite: false };
  const later = Number(get(LATER_KEY)) || 0;
  return { gate: null, invite: bucket(sid) < settings.existingPercent && Date.now() - later > WEEK };
}

/** How many answered cases before a new player must sign in, or null if they haven't said "Maybe later" yet. */
export const gateAfter = () => Number(get(GATE_KEY)) || null;
export function postponeGate(answered) {
  const n = answered + EXTRA_CASES;
  put(GATE_KEY, String(n));
  return n;
}

export const isExistingPlayer = () => cohort === 'existing';

export const askLater = () => put(LATER_KEY, String(Date.now()));
