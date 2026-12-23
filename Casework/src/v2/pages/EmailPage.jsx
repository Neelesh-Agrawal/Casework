// Email settings reached from an email. No sign-in needed: the link's token identifies the person.
import { useEffect, useState } from 'react';
import FreqPicker from '../ui/FreqPicker';
import { FREQS } from '../ui/freqs';

export default function EmailPage() {
  const token = new URLSearchParams(window.location.search).get('t') || '';
  const [freq, setFreq] = useState(null);
  const [status, setStatus] = useState({ busy: true });
  const url = `/api/unsubscribe?t=${encodeURIComponent(token)}`;

  useEffect(() => {
    fetch(url).then(async (r) => {
      const json = await r.json();
      if (!r.ok) throw new Error(json.error);
      setFreq(json.emailFreq); setStatus({});
    }).catch(e => setStatus({ error: e.message, dead: true }));
  }, [url]);

  const save = async (next) => {
    const before = freq;
    setFreq(next); setStatus({ busy: true });
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ freq: next }) });
      const json = await r.json();
      if (!r.ok) throw new Error(json.error);
      setStatus({ saved: next === 'off' ? 'Done. You will not get any more email from Casework.' : `Saved: ${FREQS.find(f => f.id === next).label.toLowerCase()}.` });
    } catch (e) {
      setFreq(before); setStatus({ error: e.message });
    }
  };

  return (
    <main className="page page--narrow">
      <h1 className="display page-title">Email settings</h1>
      {!status.dead && freq && (
        <div className="card">
          <FreqPicker value={freq} onChange={save} name="email-freq" disabled={status.busy} />
          {freq !== 'off' && <button type="button" className="btn btn-ghost btn-sm" onClick={() => save('off')} disabled={status.busy}>Stop all email</button>}
        </div>
      )}
      <p role="status">{status.saved || ''}</p>
      {status.error && <p className="c-bad" role="alert">{status.error}</p>}
    </main>
  );
}
