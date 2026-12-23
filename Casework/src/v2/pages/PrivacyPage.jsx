// Plain-language privacy page. Google's sign-in setup asks for this link. Keep it true to the code.
export default function PrivacyPage() {
  return (
    <main className="page page--narrow prose">
      <h1 className="display page-title">Privacy</h1>
      <p className="muted">Last updated 21 December 2026. Casework is made by Neelesh Agrawal.</p>

      <h2 className="display">Without an account</h2>
      <p>Your answers and streak are kept in your browser. We also record what happens on the site, such as cases opened and answers chosen, the website you came from, and a random id for your browser. We do not record your name, email or IP address with it.</p>

      <h2 className="display">With an account</h2>
      <p>When you sign in with Google we store your name, email address, time zone, answers, email choice, and your experience level if you tell us. We never see your Google password, and we cannot read your email. What this browser recorded before you signed in is linked to your account.</p>

      <h2 className="display">What we use it for</h2>
      <p>To save your progress, to send the daily case if you ask for it, and to see which cases work and whether people get better with practice. The maker of Casework can see account names, emails and results. We do not sell your data or use it for advertising.</p>

      <h2 className="display">Email</h2>
      <p>You only get the daily case if you choose it. Every email has a link to change how often, or stop. We record when someone opens Casework from an email. We do not use hidden tracking images.</p>

      <h2 className="display">Services we use</h2>
      <p>Vercel (hosting), Neon (accounts and activity), Upstash (counters and votes), Resend (email), and Google (sign-in, fonts, and a spreadsheet for written feedback). They process data for us, and it may be stored outside your country.</p>

      <h2 className="display">Cookies</h2>
      <p>One cookie keeps you signed in for up to 90 days. There are no advertising cookies.</p>

      <h2 className="display">Delete your data</h2>
      <p>Your desk has a “Delete my account” button. It removes your account, answers and linked activity straight away. Vote totals and counters stay, because they hold no link to you. For anything else, message <a className="link" href="https://www.linkedin.com/in/neelesh-agrawal-92472b278/" target="_blank" rel="noreferrer">Neelesh on LinkedIn</a>.</p>
    </main>
  );
}
