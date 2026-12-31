import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function ResetPassword() {
  const nav = useNavigate();
  const { state } = useLocation();
  const resetToken = state?.resetToken || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    if (newPassword.length < 8) return setMsg({ type: 'error', text: 'Password must be at least 8 characters.' });
    if (newPassword !== confirmPassword) return setMsg({ type: 'error', text: 'Passwords do not match.' });
    setLoading(true);
    try {
      const res = await api('/auth/reset-password', { method: 'POST', body: { resetToken, newPassword, confirmPassword }, gate: true });
      setMsg({ type: 'ok', text: res.message });
      setTimeout(() => nav('/admin/login', { replace: true }), 1200);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  if (!resetToken) {
    return (
      <section className="section narrow">
        <h2>Reset Password</h2>
        <div className="card pad form-stack">
          <p className="error">Reset session missing or expired. Verify OTP again.</p>
          <Link className="btn" to="/admin/forgot-password">Go to Forgot Password</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="section narrow">
      <p className="sub-top">ADMIN ACCESS</p>
      <h2>Set New Password</h2>
      <form className="card pad form-stack" onSubmit={onSubmit}>
        <input type="password" placeholder="New password (min 8 chars)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
        <input type="password" placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
        <button className="btn solid" type="submit" disabled={loading}>
          {loading ? 'Updating...' : 'Reset Password'}
        </button>
        {msg.text && <p className={msg.type === 'ok' ? 'success' : 'error'}>{msg.text}</p>}
        <p className="small"><Link to="/admin/login">Back to login</Link></p>
      </form>
    </section>
  );
}
