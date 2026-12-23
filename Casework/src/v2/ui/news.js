// Which "What's new" a browser has already seen. Change NEWS_VERSION to show the sheet again after a future update.
export const NEWS_VERSION = '2026-12';
const SEEN_KEY = 'casework.newsSeen';

export const newsSeen = () => { try { return localStorage.getItem(SEEN_KEY) === NEWS_VERSION; } catch { return true; } };
export const markNewsSeen = () => { try { localStorage.setItem(SEEN_KEY, NEWS_VERSION); } catch { /* fine */ } };

// The final setup step (level, email) for signed-in people, remembered separately so signing in later still shows it.
const SETUP_KEY = 'casework.setupSeen';
export const setupSeen = () => { try { return localStorage.getItem(SETUP_KEY) === NEWS_VERSION; } catch { return true; } };
export const markSetupSeen = () => { try { localStorage.setItem(SETUP_KEY, NEWS_VERSION); } catch { /* fine */ } };
