import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { owner } from '../data/club.js';
import { api } from '../api.js';

export function OwnerSection() {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let alive = true;
    api('/owner/profile')
      .then((res) => { if (alive && res.owner) setProfile(res.owner); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const name = profile?.name || owner.name;
  const photo = profile?.avatar || owner.photo;
  const tagline = profile?.tagline || owner.tagline;
  const quote = profile?.quote || owner.quote;
  const bio = profile?.bio
    ? profile.bio.split(/\n+/).map((s) => s.trim()).filter(Boolean)
    : owner.bio;

  return (
    <>
      <section className="section owner-section" id="owner">
        <div className="owner-hero">
          <div className="owner-photo" data-reveal="left">
            <img src={photo} alt={name} />
          </div>
          <div className="owner-info" data-reveal="right">
            <p className="sub-top">THE PERSON BEHIND THE CLUB</p>
            <h2>{name}</h2>
            <p className="owner-role">{owner.role}</p>
            <p className="owner-tagline">{tagline}</p>
            {bio.map((text, i) => <p key={i} className="muted owner-bio">{text}</p>)}
            {profile && (profile.address || profile.shopNumber || profile.phone) && (
              <div className="owner-contact muted small">
                {profile.shopNumber && <p>Shop No: {profile.shopNumber}</p>}
                {profile.address && <p>{profile.address}</p>}
                {profile.phone && <p>Phone: {profile.phone}</p>}
              </div>
            )}
            <div className="btn-row">
              <Link className="btn solid" to="/contact">Get in Touch</Link>
              <Link className="btn" to="/players">Meet Our Players</Link>
            </div>
          </div>
        </div>

        <div className="owner-highlights">
          {owner.highlights.map((h) => (
            <div key={h.label} className="highlight" data-reveal="zoom">
              <span>{h.value}</span>
              <p className="muted">{h.label}</p>
            </div>
          ))}
        </div>

        <blockquote className="owner-quote" data-reveal>“{quote}”</blockquote>
      </section>
    </>
  );
}

export default function Owner() {
  return <OwnerSection />;
}
