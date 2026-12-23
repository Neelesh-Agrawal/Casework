// Verifies a Google Identity Services ID token on the server: signature, issuer, audience and expiry.
import { createPublicKey, verify } from 'node:crypto';

const CERTS = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);
let cache = { at: 0, keys: [] };

async function getKey(kid) {
  const find = () => cache.keys.find(k => k.kid === kid);
  // Google rotates keys: refetch hourly, or when a new key id appears (at most once a minute).
  if (Date.now() - cache.at > 3_600_000 || (!find() && Date.now() - cache.at > 60_000)) {
    const res = await fetch(CERTS);
    if (!res.ok) throw new Error('Could not load Google keys');
    cache = { at: Date.now(), keys: (await res.json()).keys };
  }
  return find();
}

const decode = (part) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

/** Returns { sub, email, name } or throws. `keyFor` can be replaced in tests. */
export async function verifyGoogleToken(token, clientId, { keyFor = getKey, now = Date.now() } = {}) {
  const parts = String(token || '').split('.');
  if (!clientId || parts.length !== 3) throw new Error('Malformed token');
  const header = decode(parts[0]);
  if (header.alg !== 'RS256') throw new Error('Unexpected algorithm');
  const jwk = await keyFor(header.kid);
  if (!jwk) throw new Error('Unknown signing key');
  const ok = verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(parts[2], 'base64url'));
  if (!ok) throw new Error('Bad signature');
  const p = decode(parts[1]);
  if (!ISSUERS.has(p.iss)) throw new Error('Wrong issuer');
  if (p.aud !== clientId) throw new Error('Wrong audience');
  if (!(p.exp * 1000 > now)) throw new Error('Expired token');
  if (!p.sub || !p.email || p.email_verified !== true) throw new Error('Email not verified');
  return { sub: p.sub, email: String(p.email).toLowerCase(), name: String(p.name || '').slice(0, 80) };
}
