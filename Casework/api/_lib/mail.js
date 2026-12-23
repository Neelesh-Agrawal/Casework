// The daily case email, and how it is sent.
// Two ways, whichever is set up in Vercel:
//   Gmail:  GMAIL_USER + GMAIL_APP_PASSWORD (a dedicated Gmail account with an app password). Free, up to ~500 a day.
//   Resend: RESEND_API_KEY + MAIL_FROM (needs a domain you own). Used instead of Gmail when both are set.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const siteUrl = () => (process.env.SITE_URL || 'https://casework.vercel.app').replace(/\/$/, '');

export function dailyEmail({ user, number, caseData, logId, streak, reviews = 0, site = siteUrl() }) {
  const play = `${site}/daily/${number}?mail=${logId}`;
  const settings = `${site}/email?t=${user.unsub_token}`;
  const oneClick = `${site}/api/unsubscribe?t=${user.unsub_token}`;
  const first = (user.name || '').split(' ')[0];
  const often = { daily: 'every day', weekdays: 'on weekdays', weekly: 'once a week' }[user.email_freq];
  const why = `You get this ${often} because you asked for it on Casework.`;
  const address = process.env.MAIL_ADDRESS || '';
  const streakText = streak > 1 ? `You have played ${streak} days in a row.` : '';
  const reviewText = reviews ? `${reviews === 1 ? '1 case you missed is' : `${reviews} cases you missed are`} back for review` : '';
  const streakLine = [streakText, reviewText ? `${reviewText}: ${site}/review` : ''].filter(Boolean).join(' ');

  const text = [
    `Daily case #${number}: ${caseData.title}`, '', first ? `Hi ${first},` : 'Hi,', '', caseData.situation, '', caseData.ask, '',
    `Make your call: ${play}`, '', streakLine, '', why, `Change how often, or stop: ${settings}`, address,
  ].filter((l, i, a) => l || a[i - 1]).join('\n');

  const evidence = caseData.evidence.map(e => `<tr><td style="padding:8px 12px 8px 0;font-weight:700;color:#1F1A14;vertical-align:top;white-space:nowrap">${esc(e.value)}</td><td style="padding:8px 0;color:#5A5146">${esc(e.label)}</td></tr>`).join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(caseData.title)}</title></head>
<body style="margin:0;background:#F3ECE0;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;font-size:16px;line-height:1.55;color:#1F1A14">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td style="background:#FFFBF4;border-radius:16px;padding:32px 24px">
<p style="margin:0 0 8px;font-size:14px;color:#5A5146">Casework, daily case #${number}</p>
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">${esc(caseData.title)}</h1>
<p style="margin:0 0 16px">${esc(caseData.situation)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px;font-size:15px">${evidence}</table>
<p style="margin:0 0 24px;font-weight:700">${esc(caseData.ask)}</p>
<a href="${esc(play)}" style="display:inline-block;background:#C2410C;color:#fff;text-decoration:none;font-weight:700;padding:14px 24px;border-radius:12px">Make your call</a>
${streakLine ? `<p style="margin:24px 0 0;color:#5A5146">${esc(streakText)}${streakText && reviewText ? ' ' : ''}${reviewText ? `<a href="${esc(`${site}/review`)}" style="color:#C2410C;font-weight:700">${esc(reviewText)}</a>.` : ''}</p>` : ''}
</td></tr><tr><td style="padding:16px 24px;font-size:13px;color:#5A5146">
${why} <a href="${esc(settings)}" style="color:#5A5146">Change how often, or stop</a>.${address ? `<br>${esc(address)}` : ''}
</td></tr></table></td></tr></table></body></html>`;

  return {
    from: fromAddress(), to: [user.email], subject: `${caseData.title}: what would you do?`, html, text,
    headers: { 'List-Unsubscribe': `<${oneClick}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

export const mailProvider = () => (process.env.RESEND_API_KEY && process.env.MAIL_FROM ? 'resend' : process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD ? 'gmail' : null);

function fromAddress() {
  if (mailProvider() === 'resend') return process.env.MAIL_FROM;
  return `Casework <${process.env.GMAIL_USER}>`;
}

/**
 * Sends the emails and returns one result per email, in order: { id } or { error }.
 * `transport` can be replaced in tests.
 */
export async function sendAll(emails, idempotencyKey, { transport } = {}) {
  if (mailProvider() === 'resend') {
    try {
      const ids = await sendBatch(emails, idempotencyKey);
      return ids.map(id => ({ id }));
    } catch (e) {
      return emails.map(() => ({ error: e.message }));
    }
  }
  const t = transport || await gmailTransport();
  const out = [];
  for (const m of emails) {
    try {
      const info = await t.sendMail({ from: m.from, to: m.to.join(', '), subject: m.subject, html: m.html, text: m.text, headers: m.headers });
      out.push({ id: info.messageId || 'sent' });
    } catch (e) {
      out.push({ error: String(e.message || e).slice(0, 300) });
    }
  }
  return out;
}

async function gmailTransport() {
  const { default: nodemailer } = await import('nodemailer');
  return nodemailer.createTransport({
    host: 'smtp.gmail.com', port: 465, secure: true, pool: true, maxConnections: 1,
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
  });
}

/** Sends up to 100 emails in one request through Resend. Returns one Resend id per email, in order. */
export async function sendBatch(emails, idempotencyKey) {
  const res = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(emails),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Resend ${res.status}: ${body.message || 'unknown error'}`);
  return body.data.map(d => d.id);
}
