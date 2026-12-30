import { useEffect, useState } from 'react';
import { api } from '../api.js';

const emptyForm = { name: '', email: '', phone: '', branch: '', message: '' };

export function ContactSection() {
  const [form, setForm] = useState(emptyForm);
  const [branches, setBranches] = useState([]);
  const [ownerProfile, setOwnerProfile] = useState(null);
  const [status, setStatus] = useState({ type: '', text: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api('/branches').then(setBranches).catch(() => {});
    api('/owner/profile').then((res) => setOwnerProfile(res.owner)).catch(() => {});
  }, []);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setStatus({ type: '', text: '' });
    setSending(true);
    try {
      const res = await api('/enquiries', { method: 'POST', body: form });
      setStatus({ type: 'ok', text: res.message });
      setForm(emptyForm);
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="section split" id="contact">
      <div data-reveal="left">
        <p className="sub-top">GET IN TOUCH</p>
        <h2>Contact Us</h2>
        {ownerProfile?.name && <p className="muted">Owner: {ownerProfile.name}</p>}
        {ownerProfile?.shopNumber && <p className="muted">Shop No: {ownerProfile.shopNumber}</p>}
        {ownerProfile?.address && <p className="muted">Address: {ownerProfile.address}</p>}
        {ownerProfile?.phone && <p className="muted">Phone: {ownerProfile.phone}</p>}
        {ownerProfile?.email && <p className="muted">Email: {ownerProfile.email}</p>}
        <p className="muted">Existing Branches: {branches.length || 'Loading...'}</p>
        {branches.map((b) => (
          <p key={b._id} className="small">📍 {b.name}</p>
        ))}
      </div>

      <form className="card pad form-grid" onSubmit={onSubmit} data-reveal="right">
        <h3>Enquiry Form</h3>
        <input name="name" placeholder="Your name *" value={form.name} onChange={onChange} required />
        <input name="email" type="email" placeholder="Email *" value={form.email} onChange={onChange} required />
        <input name="phone" placeholder="Phone" value={form.phone} onChange={onChange} />
        <select name="branch" value={form.branch} onChange={onChange}>
          <option value="">Select branch (optional)</option>
          <optgroup label="Existing Branches">
            {branches.map((b) => (
              <option key={b._id} value={b.name}>{b.name}</option>
            ))}
          </optgroup>
        </select>
        <textarea name="message" rows="4" placeholder="Your message * (min 5 characters)" value={form.message} onChange={onChange} required />
        <div className="btn-row">
          <button className="btn solid" type="submit" disabled={sending}>
            {sending ? 'Sending…' : 'Send Enquiry'}
          </button>
        </div>
        {status.text && (
          <p className={status.type === 'ok' ? 'success' : 'error'}>{status.text}</p>
        )}
      </form>
    </section>
  );
}

export default function Contact() {
  return <ContactSection />;
}
