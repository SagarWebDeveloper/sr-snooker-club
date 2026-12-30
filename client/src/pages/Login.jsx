import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);

  useEffect(() => {
    let alive = true;
    api('/auth/setup-status')
      .then((data) => { if (alive) setSetupRequired(!!data.setupRequired); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api('/auth/login', { method: 'POST', body: { email, password } });
      localStorage.setItem('adminToken', data.token);
      localStorage.setItem('adminProfile', JSON.stringify(data.admin || {}));
      nav('/admin/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const formFields = (
    <>
      <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <button className="btn solid" type="submit" disabled={loading}>
        {loading ? 'Logging in...' : 'Login'}
      </button>
      {error && <p className="error">{error}</p>}
      <p className="small auth-links">
        <Link to="/admin/forgot-password">Forgot password?</Link>
      </p>
    </>
  );

  const setupBanner = (
    <div className="setup-banner card pad">
      <p className="sub-top">FIRST-TIME SETUP</p>
      <p>No owner account exists yet. Create the one-time administrator account to manage the club.</p>
      <Link className="btn solid" to="/admin/setup">Create Owner Account</Link>
    </div>
  );

  return (
    <>
      <section className="section narrow login-mobile">
        <h2>Admin Login</h2>
        {setupRequired && setupBanner}
        <form className="card pad form-stack" onSubmit={onSubmit}>
          {formFields}
        </form>
      </section>

      <section className="section admin-login-section login-desktop">
        <div className="admin-login-shell">
          <div className={`admin-login-panel admin-login-setup card pad${setupRequired ? '' : ' is-idle'}`}>
            <p className="sub-top">{setupRequired ? 'FIRST-TIME SETUP' : 'ADMIN ACCESS'}</p>
            <h3>{setupRequired ? 'Create the Owner Account' : 'Authorized Access Only'}</h3>
            <p>
              {setupRequired
                ? 'No owner account exists yet. Create the one-time administrator account to manage the club.'
                : 'The owner account has already been configured. Sign in with your administrator credentials.'}
            </p>
            {setupRequired && (
              <Link className="btn solid" to="/admin/setup">Create Owner Account</Link>
            )}
          </div>

          <div className="admin-login-panel admin-login-form card pad">
            <p className="sub-top">SR SNOOKER CLUB</p>
            <h2>Admin Login</h2>
            <form className="form-stack" onSubmit={onSubmit}>
              {formFields}
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
