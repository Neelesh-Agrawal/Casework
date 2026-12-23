// Every daily case, for the email job and admin page (server side only: the browser loads one batch at a time).
import first from '../../src/v2/content/tracks/daily.js';
import b01 from '../../src/v2/content/daily/b01.js';
import b02 from '../../src/v2/content/daily/b02.js';
import b03 from '../../src/v2/content/daily/b03.js';
import b04 from '../../src/v2/content/daily/b04.js';
import b05 from '../../src/v2/content/daily/b05.js';
import b06 from '../../src/v2/content/daily/b06.js';
import b07 from '../../src/v2/content/daily/b07.js';
import b08 from '../../src/v2/content/daily/b08.js';
import b09 from '../../src/v2/content/daily/b09.js';
import b10 from '../../src/v2/content/daily/b10.js';
import { dailyIdFor } from '../../src/v2/content/daily/order.js';

const all = [...first.chapters.flatMap(ch => ch.cases), ...b01, ...b02, ...b03, ...b04, ...b05, ...b06, ...b07, ...b08, ...b09, ...b10];
const byId = new Map(all.map(c => [c.id, c]));
const EPOCH = Date.UTC(2026, 9, 10); // same as src/v2/engine/daily.js

/** The daily case for a local date like "2026-12-22". */
export function dailyCaseOn(day) {
  const number = Math.max(1, Math.round((Date.parse(`${day}T00:00:00Z`) - EPOCH) / 86_400_000) + 1);
  return { number, caseData: byId.get(dailyIdFor(number)) };
}
