#!/usr/bin/env node
// Finds answer giveaways: wrong options that use sweeping words ("always", "never", "every"...) when the right one doesn't.
// Usage: node scripts/tells.mjs [file ...]    (default: every content file)
import { readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const ABSOLUTE = /\b(always|never|all|every|everything|everyone|nothing|immediately|only|any|completely|entirely|whole)\b/i;
const root = new URL('../src/v2/content/', import.meta.url);
const files = process.argv.slice(2).length ? process.argv.slice(2) : [
  ...['ux', 'ai', 'visual', 'craft', 'systems', 'daily'].map(t => `tracks/${t}.js`),
  ...readdirSync(new URL('daily/', root)).filter(f => /^b\d\d\.js$/.test(f)).map(f => `daily/${f}`),
];
let total = 0, flagged = 0;
const counts = { strong: 0, okay: 0, costly: 0 };
for (const f of files) {
  const m = (await import(pathToFileURL(new URL(f.replace(/^.*content\//, ''), root).pathname.replace(/^\/([A-Z]:)/, '$1')).href)).default;
  const cases = (Array.isArray(m) ? m : m.chapters.flatMap(c => c.cases)).filter(c => c.kind === 'decision');
  const list = [];
  for (const c of cases) {
    total += 1;
    const abs = Object.fromEntries(c.choices.map(x => [x.verdict, ABSOLUTE.test(x.text)]));
    for (const v in counts) counts[v] += abs[v] ? 1 : 0;
    if ((abs.costly || abs.okay) && !abs.strong) list.push(c.id);
  }
  flagged += list.length;
  if (list.length) console.log(`${f}: ${list.length} ${list.join(' ')}`);
}
console.log(`\n${flagged} of ${total} decisions: a wrong option uses a sweeping word and the right one doesn't`);
console.log(`options with sweeping words: strong ${counts.strong}, okay ${counts.okay}, costly ${counts.costly}`);
