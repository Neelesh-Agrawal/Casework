// Which case runs on which day number. Pure numbers and ids, so the browser, the email job and the admin
// page all agree without loading any case content.
//
//   Days 1 to 73      the first 50 cases (with some repeats), kept as they were so old results still match
//   Day 74 onwards    200 new cases, a different subject each day, then the first 50, then round again

export const FIRST_POOL = 50;
export const NEW_CASES = 200;
export const TOTAL_DAILY = FIRST_POOL + NEW_CASES;
export const NEW_FROM_DAY = 74; // 22 Dec 2026

const PER_BATCH = 20;
const BATCHES = NEW_CASES / PER_BATCH;
// Subjects are spread out so two similar days never sit side by side.
const BATCH_ORDER = [4, 7, 1, 8, 6, 2, 5, 9, 3, 10];

// Stable shuffle so the daily order doesn't simply walk through the tracks in sequence.
export function seededOrder(length, seed) {
  const order = Array.from({ length }, (_, i) => i);
  let s = seed >>> 0;
  for (let i = length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

const FIRST_ORDER = seededOrder(FIRST_POOL, 69);
const firstId = (i) => `daily-${String(FIRST_ORDER[i] + 1).padStart(2, '0')}`;

export function dailyIdFor(n) {
  if (n < NEW_FROM_DAY) return firstId((n - 1) % FIRST_POOL);
  const k = (n - NEW_FROM_DAY) % TOTAL_DAILY;
  if (k >= NEW_CASES) return firstId(k - NEW_CASES);
  const batch = BATCH_ORDER[k % BATCHES];
  const inBatch = seededOrder(PER_BATCH, 100 + batch)[Math.floor(k / BATCHES)];
  return `daily-${FIRST_POOL + (batch - 1) * PER_BATCH + inBatch + 1}`;
}

/** The file a daily case lives in: 0 for the first pool, else batch 1 to 10. */
export function batchOf(id) {
  const num = Number(id.slice(6));
  return num <= FIRST_POOL ? 0 : Math.ceil((num - FIRST_POOL) / PER_BATCH);
}
