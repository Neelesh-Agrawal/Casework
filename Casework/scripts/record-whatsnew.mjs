// Re-records the What's new clips: node scripts/record-whatsnew.mjs <out-folder> (dev server on :5173), then encode with ffmpeg (see docs/HANDOFF.md).
// Records the four What's new clips from the real app (dev server), one browser context per clip.
import { createRequire } from 'node:module';
import { renameSync, mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire('D:/Ship69/Day6/type-or-die-arcade/package.json')('playwright');
const OUT = process.argv[2]; mkdirSync(OUT, { recursive: true });
const U = 'http://localhost:5173';
const W = 720, H = 450;
const today = '2026-12-23';
const hist = {}; const V = ['strong', 'strong', 'okay', 'strong', 'costly', 'strong'];
for (let i = 1; i <= 22; i++) { if ([5, 6, 11, 17].includes(i)) continue; hist[`2026-12-${String(i).padStart(2, '0')}`] = { caseId: 'daily-01', number: i + 52, verdict: V[i % 6], title: 'Case', choiceId: 'A', voteKey: 'A' }; }
const baseStore = { tracks: { ux: { answers: Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`ux-${String(i + 1).padStart(2, '0')}`, { verdict: V[i % 6], at: 1797000000000 + i }])) } }, daily: { streak: 6, best: 9, lastDate: '2026-12-22', history: hist }, voted: {} };
const marks = {};

const cursor = () => {
  const add = () => {
    if (document.getElementById('fake-cursor')) return;
    const c = document.createElement('div'); c.id = 'fake-cursor';
    c.style.cssText = 'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(31,26,20,.55);border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);z-index:2147483647;pointer-events:none;transition:transform 120ms ease';
    document.body.appendChild(c);
    addEventListener('mousemove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', () => { c.style.transform = 'scale(.7)'; }, true);
    addEventListener('mouseup', () => { c.style.transform = 'scale(1)'; }, true);
    const st = document.createElement('style'); st.textContent = '*{scroll-behavior:smooth!important} .invite{display:none!important}'; document.head.appendChild(st);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', add); else add();
};

async function clip(name, store, extra, run) {
  const ctx = await chromium.launch().then(b => (clip.b = b, b.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: OUT, size: { width: W, height: H } } })));
  const t0 = Date.now();
  await ctx.addInitScript(([s, ex]) => {
    localStorage.setItem('casework.v2', s); localStorage.setItem('casework.cohort', 'existing'); localStorage.setItem('casework.newsSeen', '2026-12');
    localStorage.setItem('casework.gateAfter', '99999'); localStorage.setItem('casework.signinLater', String(Date.now()));
    for (const [k, v] of Object.entries(ex || {})) localStorage.setItem(k, v);
  }, [JSON.stringify(store), extra]);
  await ctx.addInitScript(cursor);
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(`${today}T10:00:00`));
  if (store.__signedIn) {
    await p.route('**/api/auth', r => r.request().method() === 'GET' ? r.fulfill({ json: { configured: true, clientId: null, devLogin: false, emailReady: true, rollout: { newPlayers: 'optional', existingPercent: 0 }, user: { name: 'Priya Nair', email: 'priya.nair@gmail.com', role: 'mid', emailFreq: 'daily', emailHour: 8 } } }) : r.continue());
    await p.route('**/api/account', r => r.fulfill({ json: { entries: [] } }));
  }
  const ready = await run(p);
  marks[name] = { start: (ready - t0) / 1000, end: (Date.now() - t0) / 1000 };
  const vid = await p.video().path(); await ctx.close(); await clip.b.close();
  renameSync(vid, `${OUT}/${name}-raw.webm`);
}
const glide = async (p, x, y, steps = 25) => { await p.mouse.move(x, y, { steps }); };
const wheel = async (p, dy, n = 6) => { for (let i = 0; i < n; i++) { await p.mouse.wheel(0, dy / n); await p.waitForTimeout(60); } };

// 1. Progress on every device: a signed-in desk
await clip('progress', { ...baseStore, __signedIn: true }, null, async (p) => {
  await p.goto(U + '/me'); await p.waitForSelector('.account'); await p.mouse.move(600, 80); await p.waitForTimeout(900);
  const t = Date.now();
  await p.waitForTimeout(900); await glide(p, 655, 30); await p.waitForTimeout(700);
  await glide(p, 360, 300); await wheel(p, 360, 8); await p.waitForTimeout(1300);
  await p.locator('.account').scrollIntoViewIfNeeded(); await p.waitForTimeout(1600);
  return t;
});
// 2. New daily cases: answer one, see the answer key
await clip('daily', baseStore, null, async (p) => {
  await p.clock.setFixedTime(new Date('2026-12-28T10:00:00'));
  await p.goto(U + '/daily'); await p.waitForSelector('.choice'); await p.mouse.move(600, 120); await p.waitForTimeout(1000);
  const t = Date.now();
  await p.waitForTimeout(800); await wheel(p, 330, 8); await p.waitForTimeout(700);
  const target = p.locator('.choice').nth(1); const bb = await target.boundingBox();
  await glide(p, bb.x + bb.width / 2, bb.y + bb.height / 2, 30); await p.waitForTimeout(300); await target.click(); await p.waitForTimeout(1600);
  await wheel(p, 160, 6); await p.waitForTimeout(1600);
  return t;
});
// 3. Calendar archive: tap a missed day, its case opens
await clip('calendar', baseStore, null, async (p) => {
  await p.goto(U + '/me'); await p.waitForSelector('.month'); await p.locator('.month').scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
  await p.evaluate(() => scrollBy(0, -40)); await p.mouse.move(650, 60); await p.waitForTimeout(900);
  const t = Date.now();
  await p.waitForTimeout(700);
  const day = p.locator('.month a.pl-cell').filter({ has: p.locator('.pl-cell__date', { hasText: /^5$/ }) }); const bb = await day.boundingBox();
  await glide(p, bb.x + bb.width / 2, bb.y + bb.height / 2, 30); await p.waitForTimeout(500); await day.click();
  await p.waitForSelector('.choice'); await p.waitForTimeout(2200);
  return t;
});
// 4. Missed ideas come back: the review nudge, think first, then the options
const review = { 'ux-03': { track: 'ux', step: 0, due: today, done: false, verdict: 'costly', at: 1 }, 'ux-07': { track: 'ux', step: 0, due: today, done: false, verdict: 'okay', at: 1 } };
await clip('review', { ...baseStore, review }, null, async (p) => {
  await p.goto(U + '/me'); await p.waitForSelector('.review-nudge'); await p.mouse.move(640, 300); await p.waitForTimeout(900);
  const t = Date.now();
  await p.waitForTimeout(700); const n = p.locator('.review-nudge .btn'); const bb = await n.boundingBox();
  await glide(p, bb.x + bb.width / 2, bb.y + bb.height / 2, 28); await p.waitForTimeout(300); await n.click();
  await p.waitForSelector('.recall'); await p.locator('.recall').scrollIntoViewIfNeeded(); await p.waitForTimeout(1300);
  const s = p.locator('.recall .btn'); const sb = await s.boundingBox(); await glide(p, sb.x + sb.width / 2, sb.y + sb.height / 2, 20); await p.waitForTimeout(250); await s.click();
  await p.waitForSelector('.choice'); await p.waitForTimeout(1800);
  return t;
});
writeFileSync(`${OUT}/marks.json`, JSON.stringify(marks, null, 1));
console.log(JSON.stringify(marks));
