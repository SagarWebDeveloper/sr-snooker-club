import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import DevOtpPanel from '../components/DevOtpPanel.jsx';
import OtpInput from '../components/OtpInput.jsx';

const emptyForm = { name: '', email: '', phone: '', password: '', confirmPassword: '' };

const passwordRules = [
  { id: 'len', label: '6–12 characters', test: (v) => v.length >= 6 && v.length <= 12 },
  { id: 'upper', label: 'One uppercase letter (A–Z)', test: (v) => /[A-Z]/.test(v) },
  { id: 'lower', label: 'One lowercase letter (a–z)', test: (v) => /[a-z]/.test(v) },
  { id: 'num', label: 'One number (0–9)', test: (v) => /[0-9]/.test(v) },
  { id: 'special', label: 'One special character', test: (v) => /[^A-Za-z0-9\s]/.test(v) },
  { id: 'nospace', label: 'No spaces', test: (v) => v.length > 0 && !/\s/.test(v) }
];

function validateForm(f) {
  const name = f.name.replace(/\s+/g, ' ').trim();
  if (!name) return 'Full name is required';
  if (/[\u0000-\u001f\u007f-\u009f]/.test(name)) return 'Full name contains invalid characters';
  if (name.length < 2 || name.length > 60) return 'Full name must be 2–60 characters';
  if (!/^[\p{L}\p{M}][\p{L}\p{M}\s'.-]*$/u.test(name)) return 'Full name contains invalid characters';

  const email = f.email.trim().toLowerCase();
  if (!email) return 'Email address is required';
  if (email.length > 254 || email.split('@')[0].length > 64) return 'Email address is too long';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'Enter a valid email address';

  let digits = f.phone.trim().replace(/[\s\-().]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  else if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2);
  if (!/^[6-9]\d{9}$/.test(digits.replace(/\D/g, ''))) return 'Enter a valid 10-digit Indian mobile number';

  for (const rule of passwordRules) {
    if (!rule.test(f.password)) return `Password must have ${rule.label.toLowerCase()}`;
  }
  if (f.password !== f.confirmPassword) return 'Passwords do not match';
  return '';
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6" y="2" width="12" height="20" rx="2" />
      <path d="M11 18h2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12 5 5L19 7" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2 4 5v6c0 5.2 3.4 9.4 8 11 4.6-1.6 8-5.8 8-11V5l-8-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export default function AdminSetup() {
  const nav = useNavigate();
  const [checking, setChecking] = useState(true);
  const [setupAvailable, setSetupAvailable] = useState(false);
  const [step, setStep] = useState('form');
  const [form, setForm] = useState(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [masked, setMasked] = useState({ email: '', phone: '' });
  const [emailOtp, setEmailOtp] = useState('');
  const [mobileOtp, setMobileOtp] = useState('');
  const [verified, setVerified] = useState({ email: false, mobile: false });
  const [cooldown, setCooldown] = useState(0);
  const [creating, setCreating] = useState(false);
  const autoVerifyLock = useRef(false);

  useEffect(() => {
    let alive = true;
    api('/auth/setup-status')
      .then((data) => { if (alive) setSetupAvailable(!!data.setupRequired); })
      .catch(() => { if (alive) setNotice({ type: 'error', text: 'Could not check setup status. Please retry.' }); })
      .finally(() => { if (alive) setChecking(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    if (busy) return;
    const err = validateForm(form);
    if (err) return setNotice({ type: 'error', text: err });
    setNotice({ type: '', text: '' });
    setBusy(true);
    try {
      const res = await api('/auth/setup-request-otp', { method: 'POST', body: form });
      setSessionId(res.sessionId);
      setMasked({ email: res.emailMasked, phone: res.phoneMasked });
      setVerified({ email: false, mobile: false });
      setEmailOtp('');
      setMobileOtp('');
      setStep('verify');
      setCooldown(60);
      setNotice({ type: 'ok', text: 'Verification codes sent to your email and mobile number.' });
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function verify({ eOtp, mOtp }) {
    if (autoVerifyLock.current || creating) return;
    const payload = { sessionId };
    if (eOtp) payload.emailOtp = eOtp;
    if (mOtp) payload.mobileOtp = mOtp;
    if (!payload.emailOtp && !payload.mobileOtp) return;

    autoVerifyLock.current = true;
    setCreating(true);
    setNotice({ type: '', text: '' });
    try {
      const res = await api('/auth/setup', { method: 'POST', body: payload });
      setVerified({ email: !!res.emailVerified, mobile: !!res.mobileVerified });
      if (res.token) {
        localStorage.setItem('adminToken', res.token);
        localStorage.setItem('adminProfile', JSON.stringify(res.admin || {}));
        setNotice({ type: 'ok', text: 'Owner account created. Opening dashboard...' });
        nav('/admin/dashboard', { replace: true });
        return;
      }
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
      if (error.status === 400 && /email/i.test(error.message || '')) setEmailOtp('');
      if (error.status === 400 && /mobile/i.test(error.message || '')) setMobileOtp('');
    } finally {
      autoVerifyLock.current = false;
      setCreating(false);
    }
  }

  useEffect(() => {
    if (step !== 'verify' || creating) return;
    const eReady = emailOtp.length === 6;
    const mReady = mobileOtp.length === 6;
    if ((eReady && !verified.email) || (mReady && !verified.mobile)) {
      verify({ eOtp: eReady && !verified.email ? emailOtp : '', mOtp: mReady && !verified.mobile ? mobileOtp : '' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emailOtp, mobileOtp, step]);

  async function resend() {
    if (busy || cooldown > 0) return;
    setBusy(true);
    setNotice({ type: '', text: '' });
    try {
      await api('/auth/setup-resend-otp', { method: 'POST', body: { sessionId } });
      setCooldown(60);
      setNotice({ type: 'ok', text: 'New verification codes sent.' });
      setEmailOtp('');
      setMobileOtp('');
      setVerified({ email: false, mobile: false });
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return (
      <section className="section narrow">
        <div className="card pad"><p className="muted">Checking setup status...</p></div>
      </section>
    );
  }

  if (!setupAvailable && step === 'form') {
    return (
      <section className="section narrow">
        <p className="sub-top">ADMIN ACCESS</p>
        <h2>Owner Setup</h2>
        <div className="card pad form-stack">
          <p className="muted">The owner account has already been created. Public setup is permanently disabled.</p>
          <Link className="btn solid" to="/admin/login">Go to Admin Login</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="section admin-setup">
      <div className="setup-shell card pad">
        <div className="setup-head">
          <div className="setup-brand-mark"><ShieldIcon /></div>
          <p className="sub-top">SR SNOOKER CLUB · OWNER SETUP</p>
          <h2>{step === 'form' ? 'Create Owner Account' : 'Verify Your Identity'}</h2>
          <p className="muted small">
            {step === 'form'
              ? 'This one-time setup creates the club administrator. Both email and mobile verification are required.'
              : 'Enter the 6-digit codes sent to your email address and mobile number. Your account is created automatically once both are verified.'}
          </p>
          <div className="setup-steps" aria-label="Setup progress">
            <span className={step === 'form' ? 'is-active' : 'is-done'}>
              <span className="setup-step-num">1</span> Account Details
            </span>
            <span className="setup-step-line" />
            <span className={step === 'verify' ? 'is-active' : ''}>
              <span className="setup-step-num">2</span> Two-Factor Verification
            </span>
          </div>
        </div>

        {notice.text && <p className={notice.type === 'ok' ? 'success' : 'error'}>{notice.text}</p>}

        {step === 'form' ? (
          <form className="setup-form" onSubmit={onSubmit} noValidate>
            <div className="field">
              <label htmlFor="setup-name">Full Name</label>
              <input id="setup-name" name="name" placeholder="e.g. Rajesh Sharma" value={form.name} onChange={onChange} autoComplete="name" maxLength={60} required />
            </div>

            <div className="field">
              <label htmlFor="setup-email">Email Address</label>
              <input id="setup-email" name="email" type="email" placeholder="owner@example.com" value={form.email} onChange={onChange} autoComplete="email" maxLength={254} required />
            </div>

            <div className="field">
              <label htmlFor="setup-phone">Mobile Number</label>
              <input id="setup-phone" name="phone" type="tel" placeholder="10-digit Indian mobile (optionally +91)" value={form.phone} onChange={onChange} autoComplete="tel" required />
            </div>

            <div className="field">
              <label htmlFor="setup-password">Password</label>
              <div className="setup-password">
                <input
                  id="setup-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a strong password"
                  value={form.password}
                  onChange={onChange}
                  autoComplete="new-password"
                  maxLength={12}
                  required
                />
                <button className="btn setup-toggle" type="button" onClick={() => setShowPassword((v) => !v)}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <ul className="setup-rules">
                {passwordRules.map((r) => (
                  <li key={r.id} className={r.test(form.password) ? 'is-ok' : ''}>
                    <span>{r.test(form.password) ? '✓' : '○'}</span> {r.label}
                  </li>
                ))}
              </ul>
            </div>

            <div className="field">
              <label htmlFor="setup-confirm">Confirm Password</label>
              <input
                id="setup-confirm"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                placeholder="Re-enter your password"
                value={form.confirmPassword}
                onChange={onChange}
                autoComplete="new-password"
                maxLength={12}
                required
              />
              {form.confirmPassword && form.confirmPassword !== form.password && (
                <p className="error small">Passwords do not match</p>
              )}
            </div>

            <button className="btn solid setup-submit" type="submit" disabled={busy}>
              {busy ? 'Sending verification codes...' : 'Continue to Verification'}
            </button>
            <p className="small setup-footnote"><Link to="/admin/login">Back to Admin Login</Link></p>
          </form>
        ) : (
          <div className="setup-form">
            <div className={`setup-otp-box${verified.email ? ' is-verified' : ''}`}>
              <div className="setup-otp-head">
                <div className="setup-otp-identity">
                  <span className="setup-otp-icon"><MailIcon /></span>
                  <div>
                    <h3>Email Verification</h3>
                    <p className="muted small">Code sent to <b>{masked.email}</b></p>
                  </div>
                </div>
                <span className={`setup-pill${verified.email ? ' is-ok' : ''}`}>
                  {verified.email ? <><CheckIcon /> Verified</> : 'Pending'}
                </span>
              </div>
              <OtpInput
                value={emailOtp}
                onChange={setEmailOtp}
                disabled={verified.email || creating}
                ariaLabel="Email verification code"
                idPrefix="setup-email-otp"
              />
              {!verified.email && <p className="muted small">Codes expire in 5 minutes. Entering the code verifies automatically.</p>}
            </div>

            <div className={`setup-otp-box${verified.mobile ? ' is-verified' : ''}`}>
              <div className="setup-otp-head">
                <div className="setup-otp-identity">
                  <span className="setup-otp-icon"><PhoneIcon /></span>
                  <div>
                    <h3>Mobile Verification</h3>
                    <p className="muted small">Code sent to <b>{masked.phone}</b></p>
                  </div>
                </div>
                <span className={`setup-pill${verified.mobile ? ' is-ok' : ''}`}>
                  {verified.mobile ? <><CheckIcon /> Verified</> : 'Pending'}
                </span>
              </div>
              <OtpInput
                value={mobileOtp}
                onChange={setMobileOtp}
                disabled={verified.mobile || creating}
                ariaLabel="Mobile verification code"
                idPrefix="setup-mobile-otp"
              />
              {!verified.mobile && <p className="muted small">Separate 6-digit code sent via SMS to your registered mobile.</p>}
            </div>

            <div className="setup-verify-footer">
              {creating && <p className="muted small">Verifying codes and creating your owner account...</p>}
              {(!verified.email || !verified.mobile) && (
                <button className="btn setup-resend" type="button" onClick={resend} disabled={busy || cooldown > 0 || creating}>
                  {cooldown > 0 ? `Resend codes in ${cooldown}s` : (busy ? 'Sending...' : 'Resend verification codes')}
                </button>
              )}
            </div>

            <DevOtpPanel mode="setup" onFillBoth={(eOtp, mOtp) => { setEmailOtp(eOtp); setMobileOtp(mOtp); }} />
          </div>
        )}
      </div>
    </section>
  );
}
