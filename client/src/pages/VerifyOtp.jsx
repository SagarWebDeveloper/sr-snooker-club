import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import DevOtpPanel from '../components/DevOtpPanel.jsx';
import OtpInput from '../components/OtpInput.jsx';

export default function VerifyOtp() {
  const nav = useNavigate();
  const { state } = useLocation();
  const [channel] = useState(state?.channel || 'email');
  const [email] = useState(state?.email || '');
  const [phone] = useState(state?.phone || '');
  const [otp, setOtp] = useState('');
  const [msg, setMsg] = useState({ type: '', text: state?.destinationMasked ? `OTP sent to ${state.destinationMasked}` : '' });
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    setLoading(true);
    try {
      const body = { channel, email, phone, otp };
      const res = await api('/auth/verify-otp', { method: 'POST', body, gate: true });
      nav('/admin/reset-password', { state: { resetToken: res.resetToken } });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    setMsg({ type: '', text: '' });
    setResending(true);
    try {
      const body = channel === 'email' ? { channel, email } : { channel, phone };
      const res = await api('/auth/forgot-password', { method: 'POST', body, gate: true });
      setMsg({ type: 'ok', text: res.message });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setResending(false);
    }
  }

  if (!email && !phone) {
    return (
      <section className="section narrow">
        <h2>Verify OTP</h2>
        <div className="card pad form-stack">
          <p className="error">Reset session missing. Start again.</p>
          <Link className="btn" to="/admin/forgot-password">Go to Forgot Password</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="section narrow">
      <p className="sub-top">ADMIN ACCESS</p>
      <h2>Verify OTP</h2>
      <form className="card pad form-stack" onSubmit={onSubmit}>
        <p className="muted small">Verification via <b>{channel}</b>{state?.destinationMasked ? ` - ${state.destinationMasked}` : ''}</p>
        <OtpInput value={otp} onChange={setOtp} disabled={loading} ariaLabel="Password reset code" idPrefix="reset-otp" />
        <button className="btn solid" type="submit" disabled={loading || otp.length !== 6}>
          {loading ? 'Verifying...' : 'Verify Code'}
        </button>
        <button className="btn" type="button" onClick={resend} disabled={resending}>
          {resending ? 'Resending...' : 'Resend code'}
        </button>
        {msg.text && <p className={msg.type === 'error' ? 'error' : 'success'}>{msg.text}</p>}
        <p className="small"><Link to="/admin/forgot-password">Use different email/mobile</Link></p>
        <DevOtpPanel mode="reset" onFill={(code) => setOtp(code)} />
      </form>
    </section>
  );
}
