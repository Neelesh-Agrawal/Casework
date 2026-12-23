// Postgres access. In production: DATABASE_URL (set by Neon's Vercel integration; any Postgres works).
// In local dev without a URL, an in-memory Postgres (PGlite) stands in, so sign-in and admin work offline.
// Ask for full certificate checks by name: pg treats 'require' that way today, warns about it, and will weaken it later.
const url = (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').replace(/sslmode=(require|prefer|verify-ca)\b/, 'sslmode=verify-full') || null;
const dev = process.env.CASEWORK_DEV === '1' && !process.env.VERCEL;

export const dbConfigured = Boolean(url) || dev;

async function connect() {
  if (url) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
    return (text, params) => pool.query(text, params).then(r => r.rows);
  }
  if (!dev) throw new Error('Database not configured');
  const lite = '@electric-sql/pglite'; // a variable, so Vercel doesn't bundle the dev database
  const { PGlite } = await import(/* @vite-ignore */ lite);
  const { readFileSync } = await import('node:fs');
  const db = new PGlite();
  await db.exec(readFileSync('db/schema.sql', 'utf8'));
  return (text, params) => db.query(text, params).then(r => r.rows);
}

/** Runs one parameterised query and returns its rows. */
export async function sql(text, params = []) {
  globalThis.__caseworkDb ||= connect().catch((e) => { globalThis.__caseworkDb = null; throw e; });
  return (await globalThis.__caseworkDb)(text, params);
}
