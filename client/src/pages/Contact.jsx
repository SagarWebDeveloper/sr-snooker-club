import { useEffect, useState } from 'react';
import { api } from '../api.js';

const emptyForm = { name: '', email: '', phone: '', branch: '', service: '', preferredTime: '', message: '', website: '' };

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
  const phone = ownerProfile?.phone || '';
  const phoneHref = phone ? `tel:${phone.replace(/\s/g, '')}` : '';
  const waHref = phone ? `https://wa.me/${phone.replace(/\D/g, '')}` : '';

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
        <p className="sub-top">BOOK A TABLE / ENQUIRE</p>
        <h2>Contact Us</h2>
        <p className="muted">Call, WhatsApp, or send an enquiry. We will confirm availability and help you plan your visit.</p>
        <div className="contact-points">
          {ownerProfile?.name && <p><span className="contact-label">Owner</span><span>{ownerProfile.name}</span></p>}
          {ownerProfile?.shopNumber && <p><span className="contact-label">Shop No.</span><span>{ownerProfile.shopNumber}</span></p>}
          {ownerProfile?.address && <p><span className="contact-label">Address</span><span>{ownerProfile.address}</span></p>}
          {ownerProfile?.phone && <p><span className="contact-label">Phone</span><a href={phoneHref}>{ownerProfile.phone}</a></p>}
          {ownerProfile?.email && <p><span className="contact-label">Email</span><a href={`mailto:${ownerProfile.email}`}>{ownerProfile.email}</a></p>}
        </div>
        <div className="btn-row">
          {phone && <a className="btn solid" href={phoneHref}>Call Now</a>}
          {phone && <a className="btn" href={waHref} target="_blank" rel="noreferrer">WhatsApp</a>}
        </div>
        <div className="contact-branch-list">
          <p className="muted small contact-label-block">Existing Branches</p>
          {branches.length === 0 && <p className="small muted">Branch details will appear here.</p>}
          {branches.map((b) => (
            <p key={b._id} className="small contact-branch-item"><span className="dot" aria-hidden="true" />{b.name}</p>
          ))}
        </div>
      </div>

      <form className="card pad form-grid" onSubmit={onSubmit} data-reveal="right">
        <h3>Enquiry Form</h3>
        <input name="name" placeholder="Your name *" value={form.name} onChange={onChange} required maxLength={100} />
        <input name="email" type="email" placeholder="Email *" value={form.email} onChange={onChange} required />
        <input name="phone" placeholder="Phone / WhatsApp" value={form.phone} onChange={onChange} maxLength={20} />
        <select name="branch" value={form.branch} onChange={onChange}>
          <option value="">Select branch (optional)</option>
          <optgroup label="Existing Branches">
            {branches.map((b) => (
              <option key={b._id} value={b.name}>{b.name}</option>
            ))}
          </optgroup>
        </select>
        <select name="service" value={form.service} onChange={onChange}>
          <option value="">What are you looking for?</option>
          <option value="Table booking">Table booking</option>
          <option value="Snooker practice">Snooker practice</option>
          <option value="Pool table">Pool table</option>
          <option value="Coaching">Coaching</option>
          <option value="Tournament / event">Tournament / event</option>
          <option value="Membership enquiry">Membership enquiry</option>
          <option value="Other">Other</option>
        </select>
        <input name="preferredTime" placeholder="Preferred date / time (optional)" value={form.preferredTime} onChange={onChange} maxLength={80} />
        <textarea name="message" rows="4" placeholder="Your message * (min 5 characters)" value={form.message} onChange={onChange} required minLength={5} maxLength={1000} />
        <input className="hp-field" tabIndex="-1" autoComplete="off" name="website" value={form.website} onChange={onChange} aria-hidden="true" />
        <div className="btn-row">
          <button className="btn solid" type="submit" disabled={sending}>
            {sending ? 'Sending...' : 'Send Enquiry'}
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
