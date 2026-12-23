import { timingSafeEqual } from 'node:crypto';
// Tiny Upstash Redis client over the REST pipeline API (no SDK).
// Files under api/_lib are not routes on Vercel.
//
// Env (either naming works):
//   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN   (Upstash console)
//   KV_REST_API_URL / KV_REST_API_TOKEN                 (Vercel Marketplace integration)
//
// Without credentials: in local dev an in-memory store stands in; in production `configured` is false.

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const dev = process.env.CASEWORK_DEV === '1';

export const configured = Boolean(url && token) || dev;

const mem = globalThis.__caseworkRedis || (globalThis.__caseworkRedis = new Map());

const memExpiry = globalThis.__caseworkRedisTtl || (globalThis.__caseworkRedisTtl = new Map());

function memRun([cmd, key, ...args]) {
  const op = cmd.toUpperCase();
  if (memExpiry.has(key) && memExpiry.get(key) <= Date.now()) { mem.delete(key); memExpiry.delete(key); }
  const get = (type) => {
    if (!mem.has(key)) mem.set(key, type === 'hash' ? new Map() : type === 'set' ? new Set() : type === 'list' ? [] : 0);
    return mem.get(key);
  };
  switch (op) {
    case 'HINCRBY': { const h = get('hash'); h.set(args[0], (Number(h.get(args[0])) || 0) + Number(args[1])); return h.get(args[0]); }
    case 'HSET': { const h = get('hash'); for (let i = 0; i < args.length; i += 2) h.set(args[i], args[i + 1]); return 1; }
    case 'HGETALL': { const h = mem.get(key); return h ? [...h.entries()].flat().map(String) : []; }
    case 'INCR': { mem.set(key, (Number(mem.get(key)) || 0) + 1); return mem.get(key); }
    case 'GET': { const v = mem.get(key); return v === undefined ? null : String(v); }
    case 'PFADD': { const s = get('set'); args.forEach(a => s.add(a)); return 1; }
    case 'PFCOUNT': { const u = new Set(); [key, ...args].forEach(k => mem.get(k)?.forEach?.(v => u.add(v))); return u.size; }
    case 'SET': {
      if (args.includes('NX') && mem.has(key)) return null;
      mem.set(key, args[0]);
      const ex = args.indexOf('EX');
      if (ex > 0) memExpiry.set(key, Date.now() + Number(args[ex + 1]) * 1000);
      return 'OK';
    }
    case 'LPUSH': { const l = get('list'); l.unshift(...args.reverse()); return l.length; }
    case 'LTRIM': { const l = get('list'); mem.set(key, l.slice(Number(args[0]), Number(args[1]) + 1)); return 'OK'; }
    case 'LRANGE': { const l = mem.get(key) || []; return l.slice(Number(args[0]), Number(args[1]) === -1 ? undefined : Number(args[1]) + 1); }
    case 'TTL': { if (!mem.has(key)) return -2; return memExpiry.has(key) ? Math.ceil((memExpiry.get(key) - Date.now()) / 1000) : -1; }
    case 'EXPIRE': {
      if (!mem.has(key) || (args.includes('NX') && memExpiry.has(key))) return 0;
      memExpiry.set(key, Date.now() + Number(args[0]) * 1000);
      return 1;
    }
    default: throw new Error(`dev redis: unsupported ${op}`);
  }
}

/** Run several commands; returns their results in order. */
export async function pipeline(commands) {
  if (!commands.length) return [];
  if (url && token) {
    const res = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands),
    });
    if (!res.ok) throw new Error(`Upstash ${res.status}`);
    const out = await res.json();
    return out.map(r => (r.error ? null : r.result));
  }
  if (dev) return commands.map(memRun);
  throw new Error('Redis not configured');
}

export function pairs(arr) {
  const out = {};
  for (let i = 0; i < (arr?.length || 0); i += 2) out[arr[i]] = Number.isNaN(Number(arr[i + 1])) ? arr[i + 1] : Number(arr[i + 1]);
  return out;
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export const ID_RE = /^[a-z0-9-]{2,40}$/;

/** The visitor's IP address as Vercel reports it. Used only for rate limits, never stored. */
export function clientIp(req) {
  return String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'local').split(',')[0].trim().slice(0, 64);
}

const local = globalThis.__caseworkLimits || (globalThis.__caseworkLimits = new Map());

/**
 * True when this key has been used more than `max` times in the current window. A count in this server's memory
 * is checked first, so a flood from one address is turned away without costing any Redis commands. Then Redis
 * counts across all servers. Fails open: if Redis is down or not set up, nobody is blocked by it.
 */
export async function overLimit(key, max, seconds) {
  const now = Date.now();
  const mine = local.get(key);
  if (!mine || mine.until < now) {
    if (local.size > 20000) local.clear(); // keep memory bounded
    local.set(key, { n: 1, until: now + seconds * 1000 });
  } else if (++mine.n > max) {
    return true;
  }
  if (!configured) return false;
  try {
    // Classic pattern that every Redis supports: the first hit of a window starts its expiry.
    const [n] = await pipeline([['INCR', `rl:${key}`]]);
    if (Number(n) === 1) await pipeline([['EXPIRE', `rl:${key}`, seconds]]);
    if (Number(n) <= max) return false;
    // Over the limit: make sure the counter can still expire, in case setting its expiry ever failed.
    const [ttl] = await pipeline([['TTL', `rl:${key}`]]);
    if (Number(ttl) === -1) await pipeline([['EXPIRE', `rl:${key}`, seconds]]);
    return true;
  } catch {
    return false;
  }
}

/** Compares secrets in constant time, so response timing reveals nothing about the right value. */
export function safeEqual(a, b) {
  const x = Buffer.from(String(a ?? ''));
  const y = Buffer.from(String(b ?? ''));
  return x.length === y.length && timingSafeEqual(x, y);
}
