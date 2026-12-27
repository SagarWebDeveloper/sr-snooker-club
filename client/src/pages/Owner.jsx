import { Link } from 'react-router-dom';
import { owner } from '../data/club.js';

export function OwnerSection() {
  return (
    <>
      <section className="section owner-section" id="owner">
        <div className="owner-hero">
          <div className="owner-photo">
            <img src={owner.photo} alt={owner.name} />
          </div>
          <div className="owner-info">
            <p className="sub-top">THE PERSON BEHIND THE CLUB</p>
            <h2>{owner.name}</h2>
            <p className="owner-role">{owner.role}</p>
            <p className="owner-tagline">{owner.tagline}</p>
            {owner.bio.map((text, i) => <p key={i} className="muted owner-bio">{text}</p>)}
            <div className="btn-row">
              <Link className="btn solid" to="/contact">Get in Touch</Link>
              <Link className="btn" to="/players">Meet Our Players</Link>
            </div>
          </div>
        </div>

        <div className="owner-highlights">
          {owner.highlights.map((h) => (
            <div key={h.label} className="highlight">
              <span>{h.value}</span>
              <p className="muted">{h.label}</p>
            </div>
          ))}
        </div>

        <blockquote className="owner-quote">“{owner.quote}”</blockquote>
      </section>
    </>
  );
}

export default function Owner() {
  return <OwnerSection />;
}
