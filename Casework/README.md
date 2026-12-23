# Casework

A free web game for practising design judgment. Each case is a short work situation: read it, choose what you would do, then see what happened and the principle behind it.

Live at https://casework.vercel.app

## Run it

```bash
npm install
npm run dev
```

Local development needs no accounts or keys. It uses a temporary in-memory database and a test sign-in, and sends no email.

- `npm test`: server tests (sign-in, saving progress, email, analytics)
- `npm run lint`
- `npm run build`: production build (also updates the database schema when one is connected)
- `node scripts/validate-content.mjs` and `node scripts/validate-daily.mjs`: check every case against the writing rules
- `node scripts/tells.mjs`: find wording that gives answers away

## Where things are

- `src/v2`: the game. `src/v2/content` holds every case.
- `api`: Vercel functions (accounts, progress, analytics, daily email).
- `db/schema.sql`: the Postgres tables.
- `docs/SETUP.md`: switching on sign-in, email and the People dashboard, plus the security checklist.
- `docs/content-guide.md` and `docs/daily/BRIEF.md`: how cases are written.

Made by [Neelesh Agrawal](https://www.linkedin.com/in/neelesh-agrawal-92472b278/) as part of Ship69.
