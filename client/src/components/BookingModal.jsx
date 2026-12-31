import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from '../api.js';

const emptyForm = {
  name: '',
  phone: '',
  email: '',
  branch: '',
  tableType: 'Snooker',
  players: '',
  preferredTime: '',
  message: '',
  website: ''
};

export function openBooking() {
  window.dispatchEvent(new Event('booking:open'));
}

export default function BookingModal() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [branches, setBranches] = useState([]);
  const [status, setStatus] = useState({ type: '', text: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const onOpen = () => { setStatus({ type: '', text: '' }); setOpen(true); };
    window.addEventListener('booking:open', onOpen);
    return () => window.removeEventListener('booking:open', onOpen);
  }, []);

  useEffect(() => {
    api('/branches').then(setBranches).catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setStatus({ type: '', text: '' });
    setSending(true);
    try {
      const res = await api('/bookings', { method: 'POST', body: form });
      setStatus({ type: 'ok', text: res.message });
      setForm(emptyForm);
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="booking-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            className="booking-modal card pad"
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="booking-close" type="button" onClick={() => setOpen(false)} aria-label="Close">×</button>
            <p className="sub-top">BOOK A TABLE</p>
            <h2>Reserve Your Frame</h2>
            <p className="muted small">Fill in your details and we will confirm table availability shortly.</p>

            <form className="form-stack booking-form" onSubmit={onSubmit}>
              <input name="name" placeholder="Your name *" value={form.name} onChange={onChange} required maxLength={100} />
              <input name="phone" placeholder="Mobile / WhatsApp number *" value={form.phone} onChange={onChange} required maxLength={20} />
              <input name="email" type="email" placeholder="Email (optional)" value={form.email} onChange={onChange} maxLength={160} />
              <select name="tableType" value={form.tableType} onChange={onChange}>
                <option value="Snooker">Snooker table</option>
                <option value="Pool">Pool table</option>
                <option value="Both">Snooker &amp; Pool</option>
                <option value="Other">Not sure / Other</option>
              </select>
              <select name="branch" value={form.branch} onChange={onChange}>
                <option value="">Select branch (optional)</option>
                {branches.map((b) => (
                  <option key={b._id} value={b.name}>{b.name}</option>
                ))}
              </select>
              <input name="players" placeholder="Number of players (optional)" value={form.players} onChange={onChange} maxLength={40} />
              <input name="preferredTime" placeholder="Preferred date / time (optional)" value={form.preferredTime} onChange={onChange} maxLength={80} />
              <textarea name="message" rows="3" placeholder="Any notes (optional)" value={form.message} onChange={onChange} maxLength={1000} />
              <input className="hp-field" tabIndex="-1" autoComplete="off" name="website" value={form.website} onChange={onChange} aria-hidden="true" />
              <button className="btn solid" type="submit" disabled={sending}>
                {sending ? 'Sending...' : 'Request Table'}
              </button>
              {status.text && <p className={status.type === 'ok' ? 'success' : 'error'}>{status.text}</p>}
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
