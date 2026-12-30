import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { branchImages } from '../data/club.js';

const fallbackLocations = [
  { lat: 19.076, lng: 72.8777 },
  { lat: 18.5204, lng: 73.8567 },
  { lat: 12.9716, lng: 77.5946 }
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

  if (loading) return <section className="section" id="branches"><p className="muted">Loading branches…</p></section>;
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
  const query = mapQuery(b, index);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=14&output=embed`;
  const waDigits = (b.whatsapp || '').replace(/\D/g, '');

  return (
    <article className="card branch-card" data-reveal="zoom">
      <div
        className="card-img"
        style={{ backgroundImage: `url(${pickImage(b, index)})` }}
      />
      <div className="card-body">
        <h3>{b.name}</h3>
        <p className="muted">{b.address}</p>
        <ul className="info">
          <li>🕒 {b.openingHours || 'Hours on request'}</li>
          <li>🎱 Snooker tables: {b.snookerTables}</li>
          <li>🎯 Pool tables: {b.poolTables}</li>
        </ul>
        {b.description && <p className="muted small">{b.description}</p>}
        <div className="minimap">
          <iframe
            title={`Map of ${b.name}`}
            src={embedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
        <div className="btn-row">
          <a className="btn" href={mapUrl} target="_blank" rel="noreferrer">Get Directions</a>
          {b.phone && (
            <a className="btn solid" href={`tel:${b.phone.replace(/\s/g, '')}`}>Call Now</a>
          )}
          {waDigits && (
            <a className="btn" href={`https://wa.me/${waDigits}`} target="_blank" rel="noreferrer">WhatsApp</a>
          )}
        </div>
      </div>
    </article>
  );
}
