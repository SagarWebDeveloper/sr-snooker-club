import { useEffect, useState } from 'react';
import { api } from '../api.js';

export function GallerySection({ standalone = false }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    api('/gallery')
      .then((res) => { if (alive) setItems(res || []); })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  if (loading || (!items.length && !standalone)) return null;

  return (
    <section className="section gallery-section" id="gallery">
      <p className="sub-top" data-reveal>MOMENTS ON THE BAIZE</p>
      <h2 data-reveal>Club Gallery</h2>
      {items.length === 0 ? (
        <p className="muted">No gallery images yet.</p>
      ) : (
        <div className="gallery-grid">
          {items.map((item) => (
            <figure key={item._id} className="gallery-card" data-reveal="zoom">
              <img src={item.image} alt={item.title || 'SR Snooker Club'} loading="lazy" />
              {item.title && <figcaption className="muted small">{item.title}</figcaption>}
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}

export default function Gallery() {
  return <GallerySection standalone />;
}
