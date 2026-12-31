import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { branchSlug, galleryForBranch } from '../data/branchMedia.js';

export function GallerySection({ standalone = false }) {
  const [ownerItems, setOwnerItems] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all([api('/gallery').catch(() => []), api('/branches').catch(() => [])])
      .then(([gallery, br]) => {
        if (!alive) return;
        setOwnerItems(Array.isArray(gallery) ? gallery : []);
        setBranches(Array.isArray(br) ? br : []);
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const items = useMemo(() => {
    const uploads = ownerItems.map((it) => ({
      _id: `owner-${it._id}`,
      image: it.image,
      title: it.title || 'Club Moments',
      source: 'owner',
      caption: it.title || 'SR Snooker Club',
      link: null
    }));
    const branchPics = branches.flatMap((b, i) =>
      galleryForBranch(b, i).map((image, idx) => ({
        _id: `branch-${b._id || i}-${idx}`,
        image,
        title: b.name,
        source: 'branch',
        caption: b.name,
        link: `/branches/${branchSlug(b)}`
      }))
    );
    return [...uploads, ...branchPics];
  }, [ownerItems, branches]);

  const visible = useMemo(() => {
    if (filter === 'owner') return items.filter((it) => it.source === 'owner');
    if (filter === 'branches') return items.filter((it) => it.source === 'branch');
    return items;
  }, [items, filter]);

  const filters = [
    { key: 'all', label: `All (${items.length})` },
    { key: 'branches', label: `Branches (${items.filter((it) => it.source === 'branch').length})` },
    { key: 'owner', label: `Club Uploads (${items.filter((it) => it.source === 'owner').length})` }
  ];

  useEffect(() => {
    if (lightbox === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowRight') setLightbox((v) => v === null ? null : (v + 1) % visible.length);
      if (e.key === 'ArrowLeft') setLightbox((v) => v === null ? null : (v - 1 + visible.length) % visible.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox, visible.length]);

  if (loading || (!items.length && !standalone)) return null;

  const current = lightbox !== null ? visible[lightbox] : null;

  return (
    <section className="section gallery-section" id="gallery">
      <p className="sub-top" data-reveal>MOMENTS ON THE BAIZE</p>
      <h2 data-reveal>Club Gallery</h2>
      <p className="muted gallery-subtitle" data-reveal>Every branch, every frame, and every moment shared by the club.</p>

      {items.length === 0 ? (
        <p className="muted">No gallery images yet.</p>
      ) : (
        <>
          <div className="gallery-filters" data-reveal>
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`gallery-filter${filter === f.key ? ' is-active' : ''}`}
                onClick={() => { setFilter(f.key); setLightbox(null); }}
              >
                {f.label}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="muted">No images in this category yet.</p>
          ) : (
            <div className="gallery-grid">
              {visible.map((item, i) => (
                <motion.figure
                  key={item._id}
                  className="gallery-card"
                  initial={{ opacity: 0, scale: 0.94, y: 16 }}
                  whileInView={{ opacity: 1, scale: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: Math.min(i, 8) * 0.03 }}
                  whileHover={{ y: -5 }}
                >
                  <button className="gallery-card-btn" type="button" onClick={() => setLightbox(i)} aria-label={`View ${item.caption}`}>
                    <img src={item.image} alt={item.caption} loading="lazy" />
                    <span className="gallery-card-tag">{item.source === 'branch' ? 'Branch' : 'Club'}</span>
                    <span className="gallery-card-zoom" aria-hidden="true">↗</span>
                  </button>
                  <figcaption className="muted small gallery-card-caption">
                    <span>{item.caption}</span>
                    {item.link && <Link to={item.link} className="gallery-card-link">View branch →</Link>}
                  </figcaption>
                </motion.figure>
              ))}
            </div>
          )}
        </>
      )}

      <AnimatePresence>
        {current && (
          <motion.div
            className="gallery-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
          >
            <button className="gallery-lightbox-close" type="button" onClick={() => setLightbox(null)} aria-label="Close">×</button>
            {visible.length > 1 && (
              <button
                className="gallery-lightbox-nav gallery-lightbox-prev"
                type="button"
                onClick={(e) => { e.stopPropagation(); setLightbox((lightbox - 1 + visible.length) % visible.length); }}
                aria-label="Previous"
              >‹</button>
            )}
            <motion.div
              className="gallery-lightbox-inner"
              key={current._id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
            >
              <img src={current.image} alt={current.caption} />
              <div className="gallery-lightbox-bar">
                <span>{current.caption}</span>
                <span className="muted small">{String(lightbox + 1).padStart(2, '0')} / {String(visible.length).padStart(2, '0')}</span>
              </div>
            </motion.div>
            {visible.length > 1 && (
              <button
                className="gallery-lightbox-nav gallery-lightbox-next"
                type="button"
                onClick={(e) => { e.stopPropagation(); setLightbox((lightbox + 1) % visible.length); }}
                aria-label="Next"
              >›</button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default function Gallery() {
  return <GallerySection standalone />;
}
