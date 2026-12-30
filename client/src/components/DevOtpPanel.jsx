import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function DevOtpPanel({ mode = 'setup', onFill, onFillBoth }) {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    const load = () => {
      api('/auth/dev-otps')
        .then((res) => { if (alive && res.devPreview) setData(res); })
        .catch(() => {});
    };
    load();
    const id = window.setInterval(load, 3000);
    return () => { alive = false; window.clearInterval(id); };
  }, []);

  if (!data) return null;

  if (mode === 'reset') {
    const entry = data.reset;
    if (!entry) return null;
    return (
      <div className="dev-tools">
        <button className="dev-tools-toggle" type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          Developer tools {open ? '−' : '+'}
        </button>
        {open && (
          <div className="dev-tools-body">
            <p className="small"><b>{entry.channel}</b> → {entry.to}</p>
            <p className="small">OTP: <span className="dev-otp-code">{entry.otp}</span></p>
            <button className="btn" type="button" onClick={() => onFill(entry.otp)}>Apply code</button>
          </div>
        )}
        {err && <p className="error small">{err}</p>}
      </div>
    );
  }

  if (!data.email && !data.mobile) return null;
  return (
    <div className="dev-tools">
      <button className="dev-tools-toggle" type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        Developer tools {open ? '−' : '+'}
      </button>
      {open && (
        <div className="dev-tools-body">
          <p className="small"><b>Email</b> → {data.email?.to || '—'} : <span className="dev-otp-code">{data.email?.otp || '—'}</span></p>
          <p className="small"><b>Mobile</b> → {data.mobile?.to || '—'} : <span className="dev-otp-code">{data.mobile?.otp || '—'}</span></p>
          <button
            className="btn"
            type="button"
            disabled={!data.email || !data.mobile}
            onClick={() => {
              try {
                if (onFillBoth) onFillBoth(data.email.otp, data.mobile.otp);
                setOpen(false);
              } catch (e) {
                setErr(e.message);
              }
            }}
          >
            Apply codes
          </button>
        </div>
      )}
      {err && <p className="error small">{err}</p>}
    </div>
  );
}
