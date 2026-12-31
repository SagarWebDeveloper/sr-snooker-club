import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function ForgotPassword() {
  const nav = useNavigate();
  const [channel, setChannel] = useState('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    setLoading(true);
    try {
      const body = channel === 'email' ? { channel, email } : { channel, phone };
      const res = await api('/auth/forgot-password', { method: 'POST', body, gate: true });
      setMsg({ type: 'ok', text: res.message });
      nav('/admin/verify-otp', { state: { channel, email, phone, destinationMasked: res.destinationMasked || '' } });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="section narrow">
      <p className="sub-top">ADMIN ACCESS</p>
      <h2>Forgot Password</h2>
      <form className="card pad form-stack" onSubmit={onSubmit}>
        <label className="small muted">OTP channel</label>
        <select value={channel} onChange={(e) => setChannel(e.target.value)}>
          <option value="email">Email OTP</option>
          <option value="mobile">Mobile OTP</option>
        </select>

        {channel === 'email' ? (
          <input type="email" placeholder="Admin email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        ) : (
          <input type="tel" placeholder="Admin mobile number" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        )}

        <button className="btn solid" type="submit" disabled={loading}>
          {loading ? 'Sending OTP...' : 'Send OTP'}
        </button>
        {msg.text && <p className={msg.type === 'ok' ? 'success' : 'error'}>{msg.text}</p>}
        <p className="small"><Link to="/admin/login">Back to login</Link></p>
      </form>
    </section>
  );
}
