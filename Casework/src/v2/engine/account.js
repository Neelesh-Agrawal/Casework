// The signed-in person, and keeping their progress in step with the server. Signing in is optional:
// without it everything works as before, saved in this browser only.
import { useSyncExternalStore } from 'react';
import { sessionId } from './analytics';
import { rolloutFor } from './rollout';
import { allEntries, backupOnce, clearProgress, deleteBackup, mergeEntries, setSaveListener } from './store';

let state = { ready: false, configured: false, clientId: null, devLogin: false, emailReady: false, user: null, synced: false, plan: { gate: null, invite: false } };
const listeners = new Set();
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach(fn => fn()); };
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export const useAccount = () => useSyncExternalStore(subscribe, () => state);

const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } };

async function call(path, method, body) {
  const res = await fetch(path, {
    method, credentials: 'same-origin', keepalive: method === 'POST' && Boolean(body?.quiet),
    headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error || 'Something went wrong. Please try again.'), { status: res.status });
  return json;
}

let onStore = () => {};

/**
 * Uploads what this browser has, then brings in what other devices saved. Nothing is removed from this browser.
 * Returns true when the server confirms it holds every answer this browser has.
 */
async function sync() {
  const mine = allEntries();
  const { entries } = await call('/api/account', 'POST', { entries: mine });
  onStore(mergeEntries(entries));
  const saved = new Set(entries.map(e => `${e.kind}:${e.key}`));
  return mine.every(e => saved.has(`${e.kind}:${e.key}`));
}

setSaveListener((entry) => {
  if (!state.user) return;
  const job = entry.resetTrack ? call('/api/account', 'PATCH', entry) : call('/api/account', 'POST', { entries: [entry], quiet: true });
  job.catch(() => {}); // it stays in this browser and goes up with the next full sync
});

/** Called once when the app opens. `setStore` receives merged progress. */
export async function initAccount(setStore) {
  onStore = setStore;
  try {
    const { configured, clientId, devLogin, emailReady, user, rollout } = await call('/api/auth', 'GET');
    set({ ready: true, configured, clientId, devLogin, emailReady, user, plan: rolloutFor(configured ? rollout : null, sessionId()) });
    if (user) backupOnce(); // an iPhone comes back from Google already signed in
    if (user) await sync().then(() => set({ synced: true })).catch(() => {});
  } catch {
    set({ ready: true });
  }
}

export const browserTz = tz;

export async function signIn(credential, emailFreq) {
  backupOnce();
  const { user, isNew } = await call('/api/auth', 'POST', { credential, emailFreq, sid: sessionId(), tz: tz() });
  set({ user });
  await sync().catch(() => {});
  return isNew;
}

export async function signOut() {
  // This browser is only cleared once the server confirms it has everything.
  if (!(await sync())) throw new Error('Some answers are not saved to your account yet, so you are still signed in. Please try again later.');
  await call('/api/auth', 'DELETE');
  window.google?.accounts?.id?.disableAutoSelect();
  set({ user: null });
  onStore(clearProgress());
}

export async function updateAccount(patch) {
  const { user } = await call('/api/account', 'PATCH', { ...patch, tz: tz() });
  set({ user });
}

export async function deleteAccount() {
  await call('/api/account', 'DELETE');
  deleteBackup();
  set({ user: null });
  onStore(clearProgress());
}
