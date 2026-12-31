import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="2.7" />
    </svg>
  );
}

export default function Login() {
  const nav = useNavigate();
  const [gateKey, setGateKey] = useState('');
  const [showGateKey, setShowGateKey] = useState(false);
  const [gateOk, setGateOk] = useState(false);
  const [gateError, setGateError] = useState('');
  const [gateLoading, setGateLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    sessionStorage.removeItem('adminGateToken');
    let alive = true;
    api('/auth/admin-gate/status')
      .then(() => { if (!alive) return; })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  async function onGateSubmit(e) {
    e.preventDefault();
    setGateError('');
    setGateLoading(true);
    try {
      const res = await api('/auth/admin-gate/verify', { method: 'POST', body: { accessKey: gateKey } });
      sessionStorage.setItem('adminGateToken', res.gateToken);
      setGateOk(true);
      setGateKey('');
    } catch (err) {
      sessionStorage.removeItem('adminGateToken');
      setGateOk(false);
      setGateKey('');
      setGateError(err.message || 'You are not authorised to access this');
    } finally {
      setGateLoading(false);
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api('/auth/login', { method: 'POST', body: { email, password }, gate: true });
      localStorage.setItem('adminToken', data.token);
      localStorage.setItem('adminProfile', JSON.stringify(data.admin || {}));
      nav('/admin/dashboard');
    } catch (err) {
      if (err.status === 401 && /access key|access session/i.test(err.message || '')) {
        sessionStorage.removeItem('adminGateToken');
        setGateOk(false);
        setGateError(err.message);
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function resetGate() {
    sessionStorage.removeItem('adminGateToken');
    setGateOk(false);
    setGateKey('');
    setGateError('');
    setError('');
  }

  const gateForm = (
    <form className="form-stack" onSubmit={onGateSubmit}>
      <div className="password-wrap">
        <input
          type={showGateKey ? 'text' : 'password'}
          placeholder="Secret access key"
          value={gateKey}
          onChange={(e) => setGateKey(e.target.value)}
          autoComplete="off"
          required
        />
        <button
          type="button"
          className="eye-btn"
          aria-label="Show access key while hovering"
          onMouseEnter={() => setShowGateKey(true)}
          onMouseLeave={() => setShowGateKey(false)}
          onBlur={() => setShowGateKey(false)}
        >
          <EyeIcon />
        </button>
      </div>
      <button className="btn solid" type="submit" disabled={gateLoading}>
        {gateLoading ? 'Checking...' : 'Continue'}
      </button>
      {gateError && <p className="error">{gateError}</p>}
    </form>
  );

  const loginForm = (
    <form className="form-stack" onSubmit={onSubmit}>
      <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <button className="btn solid" type="submit" disabled={loading}>
        {loading ? 'Logging in...' : 'Login'}
      </button>
      {error && <p className="error">{error}</p>}
      <p className="small auth-links">
        <Link to="/admin/forgot-password">Forgot password?</Link>
        <button type="button" className="link-btn" onClick={resetGate}>Change access key</button>
      </p>
    </form>
  );

  return (
    <>
      <section className="section narrow login-mobile">
        <h2>Admin Login</h2>
        <div className="card pad form-stack">
          <p className="muted small">{gateOk ? 'Enter admin credentials.' : 'Enter the secret access key to continue.'}</p>
          {gateOk ? loginForm : gateForm}
        </div>
      </section>

      <section className="section admin-login-section login-desktop">
        <div className="admin-login-shell">
          <div className="admin-login-panel admin-login-setup card pad">
            <p className="sub-top">ADMIN ACCESS</p>
            <h3>Authorized Access Only</h3>
            <p>
              {gateOk
                ? 'Access key verified. Sign in with the owner credentials.'
                : 'Enter the secret access key first. Only the owner/developer should have this key.'}
            </p>
          </div>

          <div className="admin-login-panel admin-login-form card pad">
            <p className="sub-top">SR SNOOKER CLUB</p>
            <h2>Admin Login</h2>
            {gateOk ? loginForm : gateForm}
          </div>
        </div>
      </section>
    </>
  );
}
