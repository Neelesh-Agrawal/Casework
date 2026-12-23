# Switching on accounts, email and people analytics

The site works without any of this. Each part switches itself on when its settings exist in Vercel.
Do them in this order. Steps 1 and 2 are enough for sign-in and the People tab. Email choices stay hidden until step 3 is done. Settings go in Vercel, project **casework**, Settings, Environment Variables, for **Production**. Never paste secrets into chat or code.

## 1. Database (Neon, free)
Vercel, project casework, **Storage**, **Create Database**, **Neon**, Free plan. Pick a region near your functions. Vercel adds `DATABASE_URL` by itself. The tables are created on the next deploy.

Free plan when checked on 21 Dec 2026: 1 GB storage and 100 compute hours a month per project.

## 2. Google sign-in (free)
In https://console.cloud.google.com, open the project you already use, or make a new one.
1. **Google Auth Platform, Branding**: app name Casework, your support email, home page `https://casework.vercel.app`, privacy page `https://casework.vercel.app/privacy`.
2. **Audience**: External, then **Publish app**. Only name and email are requested, so there is no sensitive-data review. Google may leave out the app name and logo on the consent screen until brand verification is done.
3. **Clients, Create client, Web application**. Authorised JavaScript origins: `https://casework.vercel.app`, `http://localhost`, `http://localhost:5173`. Authorised redirect URI: `https://casework.vercel.app/api/google` (iPhones and iPads need it). No client secret is needed.
4. Copy the **Client ID** into Vercel as `GOOGLE_CLIENT_ID`. It is public, not a secret.

A client from another project works too, but people would see that project's name.

## 3. Email: Gmail (free, chosen Dec 2026)
1. Create a separate Gmail account just for Casework, for example casework.daily@gmail.com.
2. In that account turn on **2-Step Verification** (myaccount.google.com, Security). App passwords need it.
3. Go to **myaccount.google.com/apppasswords**, name it `Casework`, copy the 16-letter password (no spaces).
4. In Vercel, casework, Settings, Environment Variables, add for **Production and Preview**, type Sensitive:
   - `GMAIL_USER`: the Gmail address
   - `GMAIL_APP_PASSWORD`: the 16-letter app password
   Never paste the password into chat or code.
5. `CRON_SECRET` is already set (production and preview).
Gmail allows about 500 emails a day; Casework stops at 95 (`MAIL_DAILY_CAP`). Send only to people who switched email on.

## 3b. Email: Resend instead (later, needs a domain you own)
Resend only sends to your own address until you verify a domain you own. `casework.vercel.app` cannot be used, because Vercel owns `vercel.app`.
1. Buy a domain. If you also want it for the site, add it to the Vercel project, to the Google origins above, and set `SITE_URL`.
2. In Resend, **Domains, Add domain**, then add the DNS records it shows. Also add a DMARC record (`_dmarc`, TXT, `v=DMARC1; p=none;`).
3. In Vercel add:
   - `RESEND_API_KEY`: a Resend key with sending access only
   - `MAIL_FROM`: `Casework <daily@your-domain>`
   - `CRON_SECRET`: a long random string, which stops strangers from triggering the send
   - `SITE_URL`: only if the site is not `https://casework.vercel.app`
   - `MAIL_ADDRESS`: a postal address for the footer. US law (CAN-SPAM) asks for one in commercial email; a PO box is fine.
   - `MAIL_DAILY_CAP`: leave out on the free plan (95). Raise it if you upgrade.

## 4. Choose how firmly to ask (optional)
| Setting | Value | What happens |
|---|---|---|
| `LOGIN_NEW` | `after-first` (default) | New players play one case, can say "Maybe later" once for three more, then must sign in |
| | `start` | New players sign in before their first case |
| | `optional` | Nobody is ever required to sign in |
| `LOGIN_EXISTING_PERCENT` | `10` (default), up to `100` | Share of existing players who see an invitation. They can dismiss it, and are never blocked |

Raise existing players in steps, for example 10, 30, 100, a few days apart. Check the People tab and feedback between steps.

**Do not move the game to a new web address** until existing players have signed in. Progress saved in a browser belongs to `casework.vercel.app` and cannot be read from another address. A domain used only for email is safe.

## 5. Redeploy, then check
- Sign in on a real iPhone (Safari), a real Android phone, and from a LinkedIn message.
- Sign in on the site, answer a case, then sign in on your phone. The answer should be there.
- `/admin`, **People** tab shows your account.
- Set the email time on Your desk to the current hour. The email arrives within about an hour if you have not played that day's case.

## How it works
- **Email** goes out once an hour to people whose chosen local time has come, who have not played that day. Vercel's free plan runs each job once a day, so `vercel.json` has 24 entries. After 14 quiet days, daily becomes Mondays only. After 60 it stops.
- **Data**: Upstash keeps live counters and votes. Neon keeps accounts, answers, every event and the email log. Tables: `db/schema.sql`.
- **Local**: `npm run dev` uses a temporary database and a test user. Nothing is sent. Tests: `npm test`.
- **Daily order**: `src/v2/content/daily/order.js`. New cases start on day 74 (22 Dec 2026) and last 200 days, then the first 50 return.

## Security checklist (do once)
Built into the code: rate limits on every route (checked in memory first, so a flood can't burn your Upstash quota), constant-time key checks, a cap on saved answers per account, origin checks on everything that changes data, HttpOnly session cookies, security headers that block other sites' scripts and stop the site being framed, and trimmed fields on feedback before it reaches your Google Sheet.

Things only you can do, in Vercel:
1. **Delete `VITE_ANTHROPIC_API_KEY` and `VITE_GROQ_API_KEY`** from the casework project. Nothing uses them now, but any variable starting with `VITE_` is put into the public website if code ever reads it. Then revoke both keys at Anthropic and Groq.
2. **Make `ADMIN_KEY` long:** 24 or more random characters, for example from a password manager. The dashboard allows 30 tries per 10 minutes per address.
3. **Turn on Vercel's firewall rate limit** if traffic ever looks like an attack: project, Firewall, Configure. Vercel's plans include some firewall features; check what yours offers.
