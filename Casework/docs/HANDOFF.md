# Casework: full handoff (read this first in a new session)

Last updated 23 Dec 2026 (evening). Owner: Neelesh Agrawal (junior designer; cannot verify content facts, wants plain English, no em/en dashes anywhere, no "AI slop" look or copy, everything on free plans until he charges users, changes tested on staging before pushing).

## Where things are
- Code: `D:\Ship69\Day23\Casework` (git root is `D:\Ship69\Day23`, remote github.com/Neelesh-Agrawal/Casework, branch `main`). Vercel project `casework` (Root Directory `Casework`), team `neeleshagrawal2022-8744s-projects`, plan **Hobby (free)**.
- Live site: https://casework.vercel.app, **now running commit 02a5bc2 (pushed 23 Dec 2026)** with everything below.
- Staging (private, Vercel login needed): https://casework-test.vercel.app, deployed from local files with `vercel deploy --yes` run in `D:\Ship69\Day23`, then `vercel alias set <deployment-url> casework-test.vercel.app`. `.vercelignore` in `D:\Ship69\Day23` keeps `.env`, film media, dist, .claude out of uploads.
- All Dec 2026 work is committed and pushed (02a5bc2). Not committed on purpose: `Casework/.claude/`, `Casework/scripts/shoot.mjs`, and `D:\Ship69\Day23\.gitignore` (not ours). Keep testing changes on staging first and ask before pushing.
- Local dev: preview server name `casework` (from `D:\Ship69\.claude\launch.json` or `Casework/.claude/launch.json`), port 5173. Dev uses in-memory Postgres (PGlite) + a fake "Continue as test user" sign-in; admin key locally is `dev`.

## What was built (Dec 2026)
1. **200 new daily cases** (`src/v2/content/daily/b01.js` to `b10.js`, ids daily-51 to daily-250), each with a source link, level (foundation/working/senior) and topic. Written by expert-persona agents, then blind-reviewed (reviewers answered without the key; all matched; 29 then 35 cases fixed and re-checked). Order: `src/v2/content/daily/order.js`. Days 1 to 73 unchanged; new cases from day 74 (22 Dec 2026), a different subject each day, 250-day cycle. Daily cases load per batch (lazy).
2. **Answer giveaways removed**: sweeping words (always/every/never...) no longer mark wrong options (159 to 21 of 406). Check: `node scripts/tells.mjs`. Validators: `scripts/validate-content.mjs`, `scripts/validate-daily.mjs [--links]`. Blind review tool: `scripts/blind-review.mjs make|score`.
3. **Google sign-in** (own ID-token check, no Firebase): `api/auth.js`, `api/google.js` (iPhone redirect mode), `api/_lib/google.js`, `api/_lib/session.js` (HttpOnly cookie, 90 days, sliding). Client: `src/v2/engine/account.js`, `src/v2/ui/SignIn.jsx` (Google dark button, email checkbox).
4. **Database (Neon Postgres, free)**: `db/schema.sql` (users, sessions, progress, events, sid_links, email_log), applied on every build by `scripts/migrate.mjs`. Client `api/_lib/db.js` (sslmode forced to verify-full). Redis (Upstash) still holds counters, votes, disagreements.
5. **Progress sync and safe migration**: `api/account.js` + `store.js` (allEntries, mergeEntries, backupOnce in `casework.v2.backup`). Existing players keep everything; sign-in copies browser progress up; sign-out only clears the browser after the server confirms. Tested with 176 answers + 40 dailies.
6. **Staged sign-in rollout** (`src/v2/engine/rollout.js`, env in `api/auth.js`): `LOGIN_NEW` = after-first (default: 1 free case, "Maybe later" once for 3 more, then required) / start / optional. `LOGIN_EXISTING_PERCENT` default 10 (dismissible invitation on home and track pages); **set to 100 in production on 23 Dec 2026** (owner wants everyone invited, no slow rollout). In-app browsers (LinkedIn, Instagram...) are never gated (Google blocks sign-in there).
7. **Daily email** (Resend): `api/daily-email.js` (Vercel cron, 24 hourly entries in `vercel.json` because Hobby crons run once a day each), `api/_lib/mail.js` (template, one-click unsubscribe headers, review link), `api/unsubscribe.js`, `src/v2/pages/EmailPage.jsx`. Sends at the person's chosen local hour, never twice a day, not if already played, daily drops to weekly after 14 quiet days and stops after 60, cap `MAIL_DAILY_CAP` default 95 (Resend free = 100/day). Email UI appears everywhere; until `RESEND_API_KEY` + `MAIL_FROM` + `CRON_SECRET` exist it says "starting soon" and saves the choice.
8. **Missed ideas come back** (spaced review): `/review`, `src/v2/pages/ReviewPage.jsx`, store `review` map. Missed case returns after 3 days, then 10, then 30; wrong resets to 3; max 5 a day; options hidden until "Show the options".
9. **I disagree** button on every answer: stored in Redis `cw:disagree` (one per browser per case); admin Feedback tab lists them and the most disputed cases.
10. **Calendar as archive** (`src/v2/pages/DailyHistory.jsx`): planner-page design (hairline grid, tint + ribbon per call, streak ribbon joins, hatched missed days). Every past day links to `/daily/N?from=cal` (practice, saved as track `daily` answers, never changes streak, dashed ribbon). Arrows go back to Oct 2026.
11. **Shared links** `/daily/N` (`SharedCase.jsx`) open that exact case; share text uses them; WhatsApp share added.
12. **Answer screen redesign** (`Lesson.jsx`): verdict line, each option shows what it led to (others behind "What would have happened"), one dark lesson card (principle, why others tempt, source), footer with "I disagree with this" + Next. Labels: Strong call / Fair call / Costly call.
13. **Admin** (`AdminPage.jsx` tabs Overview, People, Daily case, Tracks, Feedback; `AdminPeople.jsx`; `api/people.js`): flat sections, number strips, north star "two-day practisers" with 8-week bars, "Before accounts" history line from Redis, retention, learning, sources (`?src=`), sign-in funnel, accounts table.
14. **Your desk account card** (`AccountCard.jsx`): name/email + Sign out, experience select, email on/off switch with how often + time, quiet delete link.
15. **Security**: rate limits on all routes (memory first, then Redis INCR + EXPIRE on first hit, self-healing TTL), constant-time key checks, origin checks, saved-answer cap 1,500, feedback route whitelisted, CSP and security headers in `vercel.json` (mirrored in `vite preview`), privacy page `/privacy`.
17. **What's new tour** (`src/v2/ui/WhatsNew.jsx`, `src/v2/ui/news.js` `NEWS_VERSION = '2026-12'`): 4 slides, each a 5 to 7 second silent looping clip recorded from the real app with a visible pointer (`public/whatsnew/{progress,daily,calendar,review}.{webm,mp4,jpg}`; jpg shown when the device asks for reduced motion), then a final step: signed in = Your level chips + daily email; signed out = Sign in with Google / Maybe later. No Skip or Close until the last step; arrow keys work; Escape closes but it only counts as seen after reaching the end. Shown after sign-in and once to existing players (never over a case). Footer link on home reopens it. To re-record clips: recorder script: `scripts/record-whatsnew.mjs` (Playwright recordVideo 720x450 on the dev server, then ffmpeg from imageio_ffmpeg to H.264 mp4 crf 26 + VP9 webm crf 38). Bump NEWS_VERSION for the next announcement.
19. Cron paths are `/api/daily-email?h=0` to `?h=23` (one per hour). A forced deploy once failed with Vercel `duplicated_cron_job` when all 24 shared one path; unique paths fixed it.
18. Test email (`/api/daily-email?test=1`) is marked "[Test]", has no made-up streak or review lines, and links to the site it was sent from.
16. Copy cleanup: no em/en dashes in current code/docs; slogan-style taglines rewritten plainly; idioms removed; duplicate titles renamed.

## Tests
- `npm test` (9 server tests on in-memory Postgres), `npm run lint` on `src/v2 api scripts tests` (old v1 files in `src/App.jsx`, `src/components`, `src/gameData*`, `src/hooks`, `src/lib` are dead code with 33 lint errors; owner has not yet said whether to delete them).
- Browser test scripts live in the system temp folder (`$TEMP/*.mjs`: migrate, review, share, keys, calnav, crawl, stress, navw, emailsw); they use Playwright from `D:/Ship69/Day6/type-or-die-arcade`. They are throwaway, not in the repo.

## Vercel environment (names only)
Set: DATABASE_URL (+ Neon extras), GOOGLE_CLIENT_ID (production + preview), ADMIN_KEY (production + preview), KV_REST_API_* (Upstash), GOOGLE_SHEETS_WEBHOOK_URL, FEEDBACK_WEBHOOK_SECRET.
Still needed for email: RESEND_API_KEY, MAIL_FROM ("Casework <daily@verified-domain>"), CRON_SECRET, optional MAIL_ADDRESS, SITE_URL.
Owner should delete unused VITE_ANTHROPIC_API_KEY and VITE_GROQ_API_KEY, and make ADMIN_KEY 24+ random characters.

## Google Cloud
New project "Casework" on a separate Google account (old account hit the project limit). Web client created. Authorised origins: casework.vercel.app, localhost, localhost:5173 (+ casework-test.vercel.app to add). Redirect URIs: casework.vercel.app/api/google (+ casework-test.vercel.app/api/google). App published as External.

## Decisions and preferences
- Keep the site on casework.vercel.app: browser progress belongs to that address. A domain for email only is fine.
- One shared daily number (like Wordle); personal counting was discussed, not built. No "Today's case" headline change wanted.
- Owner wants: premium, subtle, not generic visuals; plain copy; test on staging; ask before pushing; free plans only (Vercel Hobby, Neon free, Upstash free, Resend free; domain is the only cost).
- Research (not yet acted on): `docs/research/*.md` (learning and habit, market and growth, Duolingo). Suggested next builds: preview images for shared links, harder senior cases (about 15 still easy), teacher page.

## Resend status (checked 23 Dec 2026)
Connected via the Resend connector. Free plan: 100 emails/day, 3,000/month, 3 domains allowed, 0 domains added, nothing sent. Existing API keys (Portfolio V2, portfolio, dev, Onboarding) belong to other projects; Casework needs its own sending-only key. **No verified domain = cannot email users.** Domain options checked via Vercel (USD, 1 year): playcasework.com 11.90 (renews 11.90), caseworkdaily.com 11.90, playcasework.xyz 1.99 (renews 14.29), casework.design 19.99 (renews 56.25). Owner has not chosen or bought one yet. If bought through Vercel, DNS records for Resend (SPF, DKIM, DMARC) can be added with the Vercel connector. Site stays on casework.vercel.app; domain is for email only (MAIL_FROM "Casework <daily@that-domain>").

## Email decision (23 Dec 2026)
Owner chose **Gmail** (free) instead of buying a domain: he creates a dedicated Gmail account, 2-Step Verification, an app password, and adds `GMAIL_USER` + `GMAIL_APP_PASSWORD` to Vercel (production + preview). Code: `api/_lib/mail.js` `sendAll()` uses Resend if RESEND_API_KEY + MAIL_FROM exist, else Gmail via nodemailer 11 (smtp.gmail.com:465), each email marked sent/failed individually. `CRON_SECRET` already added to production and preview (preview value kept only in the local file `$TEMP/casework-cron-preview.secret` for test sends; never print it). Email UI flips from "starting soon" to on once CRON_SECRET + a sender exist. "What's new" emails must go only to people with email switched on (privacy page promise).
To test: owner signs in on casework-test.vercel.app, turns email on with "Send after" = current hour, then call `/api/daily-email` on the staging deployment with header `Authorization: Bearer <preview secret>` (staging is Vercel-protected: use a share link cookie).

## Status at last update
- GMAIL_USER and GMAIL_APP_PASSWORD are in Vercel (production + preview). Staging shows email as ON (`emailReady=true`).
- Test send (`/api/daily-email?test=1` with the preview CRON_SECRET; one sample to the Casework Gmail inbox) **WORKS** after the owner replaced GMAIL_APP_PASSWORD with a real 16-letter app password (first attempt failed with 534-5.7.9 when the normal password was saved). The test reply also reports harmless checks (masked account, password length) to debug login problems.
- Full retest after Gmail code: validators 0 errors, 10/10 server tests, lint clean, build ok, npm audit 0 vulnerabilities, browser flows all pass (migrate 12, calendar 10, review 11, share 5, email switch 10, keys 4, 10 phone widths fit).
- `api/daily-email.js` `?dry=1` now returns only a count (no emails), `?test=1` sends the sample.

## Launch check (23 Dec 2026, after push)
Production build READY, `migrate: schema is up to date`, live `/api/auth`: sign-in configured, Google client set, email ready, rollout after-first / 10%. Security headers present. `/daily/80`, `/review`, `/privacy`, `/whatsnew/*.mp4` serve; `/api/people` refuses without key. A fresh visitor sees the What's new tour first and the video plays (desktop and phone). No runtime errors.
What's new rule now: shown first thing to anyone who hasn't finished it (any page except /admin, /email, /privacy); after sign-in, people who already watched it get only the setup step (`casework.setupSeen`).

## Next steps (as of this note)
1. Owner confirms the test email arrived; optionally a real daily send to the owner's own signed-in account on staging (email on, Send after = current hour).
2. Owner tests staging (sign-in on laptop + phone, calendar, reviews, admin).
3. Done: pushed and live. Owner to sign in once on casework.vercel.app (laptop + phone) to confirm real Google sign-in.
4. Product Hunt launch and message to the mentor who suggested Google sign-in.
