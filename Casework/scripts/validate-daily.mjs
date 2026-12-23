#!/usr/bin/env node
// Validates the daily case batches in src/v2/content/daily (see docs/daily/BRIEF.md).
// Usage: node scripts/validate-daily.mjs [b01 b02 ...] [--links]
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'src/v2/content/daily');
const args = process.argv.slice(2);
const links = args.includes('--links');
const only = args.filter(a => /^b\d\d$/.test(a));
const files = readdirSync(dir).filter(f => /^b\d\d\.js$/.test(f)).sort();

const TOPICS = ['research', 'metrics', 'accessibility', 'ai', 'teamwork', 'writing', 'flows', 'visual', 'ethics', 'systems'];
const LEVELS = ['foundation', 'working', 'senior'];
const len = (s) => (typeof s === 'string' ? s.length : 0);
let errors = 0;
const err = (where, m) => { errors += 1; console.log(`  x ${where}: ${m}`); };

const first = (await import(pathToFileURL(path.join(root, 'src/v2/content/tracks/daily.js')).href)).default.chapters.flatMap(c => c.cases);
const ids = new Map(first.map(c => [c.id, 'daily.js']));
const titles = new Map(first.map(c => [c.title.toLowerCase(), c.id]));
const urls = [];

for (const f of files) {
  const name = f.slice(0, 3);
  const checked = !only.length || only.includes(name);
  let cases;
  try { cases = (await import(pathToFileURL(path.join(dir, f)).href)).default; } catch (e) { if (checked) err(f, `failed to import: ${e.message}`); continue; }
  if (checked) console.log(`\n${f}`);
  let strongLongest = 0;
  const pos = { A: 0, B: 0, C: 0 };
  const from = 51 + (Number(name.slice(1)) - 1) * 20;
  if (checked && cases.length !== 20) err(f, `${cases.length} cases (need 20)`);
  cases.forEach((c, i) => {
    const E = (m) => { if (checked) err(c.id || `#${i}`, m); };
    if (c.id !== `daily-${from + i}`) E(`id should be daily-${from + i}`);
    if (ids.has(c.id)) E(`duplicate id (${ids.get(c.id)})`);
    ids.set(c.id, f);
    const t = String(c.title).toLowerCase();
    if (titles.has(t)) E(`title already used by ${titles.get(t)}`);
    titles.set(t, c.id);
    if (/:/.test(c.title)) E('title has a colon');
    if (c.kind !== 'decision') E('kind must be decision');
    if (!TOPICS.includes(c.topic)) E(`topic "${c.topic}"`);
    if (!LEVELS.includes(c.level)) E(`level "${c.level}"`);
    for (const k of ['title', 'principle', 'ask']) if (!c[k]) E(`missing ${k}`);
    if (len(c.situation) < 120 || len(c.situation) > 460) E(`situation ${len(c.situation)} chars (150-420, max 460)`);
    if (!len(c.takeaway) || len(c.takeaway) > 140) E(`takeaway ${len(c.takeaway)} chars (max 140)`);
    if (/[\u2013\u2014]/.test(JSON.stringify(c))) E('em or en dash');
    if (!(c.evidence?.length >= 1 && c.evidence.length <= 3) || c.evidence.some(e => !e.label || !e.value)) E('evidence needs 1-3 items with label and value');
    for (const k of ['principle', 'insight', 'trap', 'inTheWild']) if (!len(c.debrief?.[k]) || len(c.debrief[k]) > 320) E(`debrief.${k} ${len(c.debrief?.[k])} chars (1-320)`);
    if (!/^https:\/\//.test(c.source?.url || '') || !c.source?.label) E('source needs label and https url');
    else if (checked) urls.push([c.id, c.source.url]);
    const ch = c.choices || [];
    if (ch.map(x => x.id).join('') !== 'ABC') E('choices must be A, B, C in order');
    if (ch.map(x => x.verdict).sort().join() !== 'costly,okay,strong') E('need one each of strong/okay/costly');
    const mean = ch.reduce((n, x) => n + len(x.text), 0) / (ch.length || 1);
    ch.forEach(x => {
      if (len(x.text) < 50 || len(x.text) > 130) E(`choice ${x.id} ${len(x.text)} chars (50-130)`);
      if (Math.abs(len(x.text) - mean) > mean * 0.15) E(`choice ${x.id} is ${len(x.text)} chars, over 15% from mean ${Math.round(mean)}`);
      if (!len(x.outcome) || len(x.outcome) > 260) E(`choice ${x.id} outcome ${len(x.outcome)} chars (1-260)`);
      for (const k of ['users', 'business', 'team', 'speed']) if (!Number.isInteger(x.meters?.[k]) || Math.abs(x.meters[k]) > 2) E(`choice ${x.id} meters.${k}`);
    });
    const s = ch.find(x => x.verdict === 'strong');
    if (s) { pos[s.id] = (pos[s.id] || 0) + 1; if (ch.every(x => x === s || len(x.text) < len(s.text))) strongLongest += 1; }
  });
  if (checked) {
    if (strongLongest > 6) err(f, `strong is the longest option in ${strongLongest} cases (max 6)`);
    if (Math.max(...Object.values(pos)) > 9) err(f, `strong positions unbalanced ${JSON.stringify(pos)}`);
    console.log(`  ${cases.length} cases, strong longest ${strongLongest}, positions ${JSON.stringify(pos)}`);
  }
}

if (links) {
  console.log('\nlinks');
  const queue = [...urls];
  const worker = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      const [id, url] = item;
      try {
        const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36' }, signal: AbortSignal.timeout(12000) });
        r.body?.cancel();
        if (!r.ok) console.log(`  ? ${id} ${r.status} ${url}`);
      } catch (e) { console.log(`  ? ${id} ${e.name} ${url}`); }
    }
  };
  await Promise.all(Array.from({ length: 12 }, worker));
}
console.log(`\n${errors} error(s)`);
process.exit(errors ? 1 : 0);
