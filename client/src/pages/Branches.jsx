import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../api.js';
import { branchImages } from '../data/club.js';

const fallbackLocations = [
  { lat: 19.076, lng: 72.8777 },
  { lat: 18.5204, lng: 73.8567 },
  { lat: 12.9716, lng: 77.5946 }
];

const shuffleOffsets = [
  { x: -90, y: 70, rotate: -7 },
  { x: 90, y: -50, rotate: 7 },
  { x: 35, y: 90, rotate: 5 },
  { x: -70, y: -60, rotate: -6 },
  { x: 100, y: 35, rotate: 8 },
  { x: -45, y: 80, rotate: -5 }
];

function pickImage(b, index) {
  if (b.image) return b.image;
  const key = b.slug || b._id || String(index);
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 997;
  return branchImages[Math.abs(hash) % branchImages.length];
}

function mapQuery(b, index) {
  if (b.latitude !== null && b.latitude !== undefined && b.longitude !== null && b.longitude !== undefined) {
    return `${b.latitude},${b.longitude}`;
  }
  if (b.address && !/placeholder/i.test(b.address)) return b.address;
  const loc = fallbackLocations[index % fallbackLocations.length];
  return `${loc.lat},${loc.lng}`;
}

export function branchSlug(b = {}) {
  return String(b.name || b.slug || b._id || 'branch')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'branch';
}

export function BranchesSection() {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/branches')
      .then(setBranches)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <section className="section" id="branches"><p className="muted">Loading branches...</p></section>;
  if (error) return <section className="section" id="branches"><p className="error">{error}</p></section>;
  if (!branches.length) return <section className="section" id="branches"><p className="muted">No branches yet.</p></section>;

  return (
    <section className="section" id="branches">
      <p className="sub-top" data-reveal>EXISTING BRANCHES</p>
      <h2 data-reveal>Our Branches</h2>
      <div className="grid branch-grid">
        {branches.map((b, i) => <BranchCard key={b._id} b={b} index={i} />)}
      </div>
    </section>
  );
}

export default function Branches() {
  return <BranchesSection />;
}

function BranchCard({ b, index }) {
  const navigate = useNavigate();
  const query = mapQuery(b, index);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  const waDigits = (b.whatsapp || '').replace(/\D/g, '');
  const o = shuffleOffsets[index % shuffleOffsets.length];
  const detailPath = `/branches/${branchSlug(b)}`;

  function openDetail(e) {
    if (e.target.closest('a, button')) return;
    navigate(detailPath);
  }

  function openDetailKey(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      navigate(detailPath);
    }
  }

  return (
    <motion.article
      className="card branch-card branch-card-link"
      initial={{ opacity: 0, x: o.x, y: o.y, rotate: o.rotate, scale: 0.9 }}
      whileInView={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ type: 'spring', stiffness: 120, damping: 14, mass: 0.9, delay: index * 0.08 }}
      whileHover={{ y: -10, transition: { type: 'spring', stiffness: 260, damping: 18 } }}
      onClick={openDetail}
      onKeyDown={openDetailKey}
      role="link"
      tabIndex={0}
    >
      <div className="branch-media">
        <div className="card-img branch-img" style={{ backgroundImage: `url(${pickImage(b, index)})` }} />
        <div className="branch-media-overlay" />
        <span className="branch-badge">Branch {String(index + 1).padStart(2, '0')}</span>
        <div className="branch-media-bottom">
          <p className="branch-media-kicker">SR SNOOKER CLUB</p>
          <h3>{b.name}</h3>
        </div>
      </div>

      <div className="card-body branch-body">
        <p className="muted branch-address">{b.address}</p>

        <div className="branch-meta">
          <div className="branch-meta-item">
            <span className="branch-meta-label">Hours</span>
            <strong>{b.openingHours || 'On request'}</strong>
          </div>
          <div className="branch-meta-item">
            <span className="branch-meta-label">Snooker</span>
            <strong>{b.snookerTables} tables</strong>
          </div>
          <div className="branch-meta-item">
            <span className="branch-meta-label">Pool</span>
            <strong>{b.poolTables} tables</strong>
          </div>
        </div>

        {b.description && <p className="muted small branch-desc">{b.description}</p>}

        <div className="btn-row branch-actions">
          <a className="btn solid branch-dir" href={mapUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
            Get Directions <span aria-hidden="true">↗</span>
          </a>
          {b.phone && (
            <a className="btn" href={`tel:${b.phone.replace(/\s/g, '')}`} onClick={(e) => e.stopPropagation()}>Call</a>
          )}
          {waDigits && (
            <a className="btn" href={`https://wa.me/${waDigits}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>WhatsApp</a>
          )}
        </div>
        <p className="branch-view-hint">Click card to view full details →</p>
      </div>
    </motion.article>
  );
}
