#!/usr/bin/env node
// Blind review of daily cases: does an experienced designer, without the key, pick the same answer?
//   node scripts/blind-review.mjs make  b01 b02 > cases.txt        questions only, options shuffled and relabelled P, Q, R
//   node scripts/blind-review.mjs score b01 answers.json           answers: { "daily-51": { "pick": "P", "sure": 1-5, "rival": "Q" or null, "note": "..." } }
import { readFileSync } from 'node:fs';
import { seededOrder } from '../src/v2/content/daily/order.js';

const [mode, ...args] = process.argv.slice(2);
const names = args.filter(a => /^b\d\d$/.test(a));
const ids = args.filter(a => /^daily-\d+$/.test(a)); // optional: only these cases
const cases = (await Promise.all(names.map(n => import(`../src/v2/content/daily/${n}.js`)))).flatMap(m => m.default).filter(c => !ids.length || ids.includes(c.id));
const shuffled = (c) => seededOrder(3, Number(c.id.slice(6)) * 7919 + 13).map((i, n) => ({ ...c.choices[i], label: 'PQR'[n] }));

if (mode === 'make') {
  for (const c of cases) {
    console.log(`## ${c.id} ${c.title}\n${c.situation}\n${c.evidence.map(e => `- ${e.label}: ${e.value}`).join('\n')}\nASK: ${c.ask}\n${shuffled(c).map(o => `${o.label}) ${o.text}`).join('\n')}\n`);
  }
} else {
  const answers = JSON.parse(readFileSync(args.find(a => a.endsWith('.json')), 'utf8'));
  let same = 0;
  for (const c of cases) {
    const a = answers[c.id];
    const picked = shuffled(c).find(o => o.label === a?.pick);
    const rival = shuffled(c).find(o => o.label === a?.rival);
    if (picked?.verdict === 'strong') same += 1;
    if (picked?.verdict !== 'strong' || rival || a.sure <= 3) console.log(`${c.id} ${c.title}: picked ${picked?.id} (${picked?.verdict}), sure ${a?.sure}${rival ? `, also defensible ${rival.id} (${rival.verdict})` : ''}. ${a?.note || ''}`);
  }
  console.log(`\n${same}/${cases.length} match the key`);
}
