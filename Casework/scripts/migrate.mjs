// Applies db/schema.sql. Runs before every build; does nothing when no database is connected.
import { readFileSync } from 'node:fs';
import pg from 'pg';

const url = (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || process.env.POSTGRES_URL || '').replace(/sslmode=(require|prefer|verify-ca)\b/, 'sslmode=verify-full') || null;
if (!url) {
  console.log('migrate: no DATABASE_URL, skipping');
  process.exit(0);
}
const client = new pg.Client({ connectionString: url });
await client.connect();
await client.query(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
await client.end();
console.log('migrate: schema is up to date');
