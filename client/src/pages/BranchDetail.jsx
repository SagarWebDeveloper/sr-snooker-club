import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { branchImages } from '../data/club.js';

const fallbackLocations = [
  { lat: 19.076, lng: 72.8777 },
  { lat: 18.5204, lng: 73.8567 },
  { lat: 12.9716, lng: 77.5946 }
];

function branchSlug(b = {}) {
  return String(b.name || b.slug || b._id || 'branch')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'branch';
}

function pickImage(b, index) {
  if (b.image) return b.image;
  const key = b.slug || b._id || String(index);
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 997;
  return branchImages[Math.abs(hash) % branchImages.length];
}

function mapQuery(b, index = 0) {
  if (b.latitude !== null && b.latitude !== undefined && b.longitude !== null && b.longitude !== undefined) {
    return `${b.latitude},${b.longitude}`;
  }
  if (b.address && !/placeholder/i.test(b.address)) return b.address;
  const loc = fallbackLocations[index % fallbackLocations.length];
  return `${loc.lat},${loc.lng}`;
}

function galleryForBranch(b, index = 0) {
  const hero = pickImage(b, index);
  const key = b.slug || b.name || b._id || String(index);
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 997;
  const start = Math.abs(hash) % branchImages.length;
  const picks = [];
  for (let i = 0; i < branchImages.length && picks.length < 6; i += 1) {
    const img = branchImages[(start + i) % branchImages.length];
    if (img !== hero && !picks.includes(img)) picks.push(img);
  }
  return [hero, ...picks].slice(0, 6);
}

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.55, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] } })
};

export default function BranchDetail() {
  const { branchKey = '' } = useParams();
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImg, setActiveImg] = useState(0);

  useEffect(() => {
    api('/branches')
      .then(setBranches)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const raw = String(branchKey || '');
  let decoded = raw;
  try { decoded = decodeURIComponent(raw); } catch { decoded = raw; }
  decoded = decoded.trim().toLowerCase();

  const match = useMemo(() => {
    const index = branches.findIndex((b) => {
      const name = String(b.name || '').trim().toLowerCase();
      const slug = String(b.slug || '').trim().toLowerCase();
      return name === decoded || slug === decoded || branchSlug(b) === decoded || String(b._id || '') === raw;
    });
    return { branch: index >= 0 ? branches[index] : null, index };
  }, [branches, decoded, raw]);

  useEffect(() => { setActiveImg(0); }, [branchKey]);

  if (loading) return <section className="section"><p className="muted">Loading branch details...</p></section>;
  if (error) return <section className="section"><p className="error">{error}</p><Link className="btn" to="/branches">Back to Branches</Link></section>;

  const b = match.branch;
  if (!b) {
    return (
      <section className="section">
        <p className="sub-top">BRANCH</p>
        <h2>Branch not found</h2>
        <p className="muted">The branch you requested does not exist.</p>
        <div className="btn-row"><Link className="btn solid" to="/branches">Back to Branches</Link></div>
      </section>
    );
  }

  const index = match.index;
  const query = mapQuery(b, index);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  const waDigits = (b.whatsapp || '').replace(/\D/g, '');
  const telHref = b.phone ? `tel:${b.phone.replace(/\s/g, '')}` : '';
  const gallery = galleryForBranch(b, index);
  const totalTables = (Number(b.snookerTables) || 0) + (Number(b.poolTables) || 0);

  return (
    <motion.section className="section branch-detail" initial="hidden" animate="show">
      <div className="branch-detail-glow branch-detail-glow-a" aria-hidden="true" />
      <div className="branch-detail-glow branch-detail-glow-b" aria-hidden="true" />

      <motion.div className="branch-detail-top" variants={fadeUp} custom={0}>
        <Link className="btn branch-back" to="/branches">
          <span aria-hidden="true">←</span> Back to Branches
        </Link>
        <span className="branch-detail-pill">SR Snooker Club</span>
      </motion.div>

      <div className="branch-detail-hero">
        <div className="branch-detail-copy">
          <motion.p className="sub-top" variants={fadeUp} custom={1}>BRANCH DETAILS</motion.p>
          <motion.h2 className="branch-detail-title" variants={fadeUp} custom={2}>{b.name}</motion.h2>
          <motion.p className="muted branch-detail-lead" variants={fadeUp} custom={3}>
            {b.description || 'A premium SR Snooker Club branch with professional tables, comfortable ambience, and a focused playing environment built for serious frames and relaxed sessions.'}
          </motion.p>

          <motion.div className="branch-quick-strip" variants={fadeUp} custom={4}>
            <div className="branch-quick-pill">
              <span className="branch-quick-label">Hours</span>
              <strong>{b.openingHours || 'On request'}</strong>
            </div>
            <div className="branch-quick-pill">
              <span className="branch-quick-label">Total Tables</span>
              <strong>{totalTables}</strong>
            </div>
            <div className="branch-quick-pill">
              <span className="branch-quick-label">Location</span>
              <strong>{b.address ? 'Open in Maps' : 'Available'}</strong>
            </div>
          </motion.div>

          <motion.div className="branch-detail-actions btn-row" variants={fadeUp} custom={5}>
            <a className="btn solid branch-cta-main" href={mapUrl} target="_blank" rel="noreferrer">
              Get Directions <span aria-hidden="true">↗</span>
            </a>
            {telHref && <a className="btn" href={telHref}>Call Now</a>}
            {waDigits && <a className="btn" href={`https://wa.me/${waDigits}`} target="_blank" rel="noreferrer">WhatsApp</a>}
          </motion.div>
        </div>

        <motion.div className="branch-detail-visual" variants={fadeUp} custom={2}>
          <div className="branch-detail-mainimg">
            <AnimatePresence mode="wait">
              <motion.img
                key={gallery[activeImg]}
                src={gallery[activeImg]}
                alt={`${b.name} photo ${activeImg + 1}`}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              />
            </AnimatePresence>
            <div className="branch-detail-main-overlay" aria-hidden="true" />
            <div className="branch-detail-floating">
              <span className="branch-floating-tag">Live Branch</span>
              <strong>{b.name}</strong>
            </div>
            <div className="branch-detail-count">{String(activeImg + 1).padStart(2, '0')} / {String(gallery.length).padStart(2, '0')}</div>
          </div>
        </motion.div>
      </div>

      <motion.div className="branch-detail-gallery" variants={fadeUp} custom={5}>
        {gallery.map((img, i) => (
          <button
            key={`${img}-${i}`}
            type="button"
            className={`branch-thumb${i === activeImg ? ' is-active' : ''}`}
            onClick={() => setActiveImg(i)}
            aria-label={`Show photo ${i + 1}`}
          >
            <img src={img} alt={`${b.name} thumbnail ${i + 1}`} loading="lazy" />
            <span className="branch-thumb-index">{String(i + 1).padStart(2, '0')}</span>
          </button>
        ))}
      </motion.div>

      <div className="branch-detail-grid">
        <motion.article className="card pad branch-detail-card" variants={fadeUp} custom={6} whileHover={{ y: -4, transition: { duration: 0.2 } }}>
          <div className="branch-card-head">
            <p className="sub-top">CONTACT & LOCATION</p>
            <span className="branch-card-dot" aria-hidden="true" />
          </div>
          <h3>Visit This Branch</h3>
          <div className="branch-detail-list">
            <div className="branch-detail-row">
              <span className="contact-label">Address</span>
              <span className="branch-detail-value">{b.address || '—'}</span>
            </div>
            <div className="branch-detail-row">
              <span className="contact-label">Phone</span>
              <span className="branch-detail-value">{b.phone ? <a href={telHref}>{b.phone}</a> : '—'}</span>
            </div>
            <div className="branch-detail-row">
              <span className="contact-label">WhatsApp</span>
              <span className="branch-detail-value">{waDigits ? <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noreferrer">{b.whatsapp}</a> : '—'}</span>
            </div>
            <div className="branch-detail-row">
              <span className="contact-label">Hours</span>
              <span className="branch-detail-value">{b.openingHours || 'On request'}</span>
            </div>
          </div>
          <a className="branch-inline-link" href={mapUrl} target="_blank" rel="noreferrer">Open location in Google Maps ↗</a>
        </motion.article>

        <motion.article className="card pad branch-detail-card" variants={fadeUp} custom={7} whileHover={{ y: -4, transition: { duration: 0.2 } }}>
          <div className="branch-card-head">
            <p className="sub-top">TABLES & FACILITIES</p>
            <span className="branch-card-dot" aria-hidden="true" />
          </div>
          <h3>Play Setup</h3>
          <div className="branch-facility-grid">
            <div className="branch-facility">
              <strong>{b.snookerTables || 0}</strong>
              <span>Snooker Tables</span>
            </div>
            <div className="branch-facility">
              <strong>{b.poolTables || 0}</strong>
              <span>Pool Tables</span>
            </div>
            <div className="branch-facility branch-facility-accent">
              <strong>{totalTables}</strong>
              <span>Total Tables</span>
            </div>
          </div>
          <ul className="info branch-info-list">
            <li>Professional table setup and maintained playing conditions.</li>
            <li>Comfortable ambience for practice, frames, and match play.</li>
            <li>Call or WhatsApp before visiting to confirm table availability.</li>
          </ul>
        </motion.article>
      </div>
    </motion.section>
  );
}
