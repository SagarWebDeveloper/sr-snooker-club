import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { champions, players as clubPlayers, testimonials } from '../data/club.js';
import PlayerProfileCard from '../components/PlayerProfileCard.jsx';

const fallbackDocs = [
  ...champions.map((c) => ({ ...c, category: 'champion', specialty: '' })),
  ...clubPlayers.map((p) => ({ ...p, category: 'player', title: p.specialty, trophies: 0, quote: '' }))
];

function toCard(doc, index) {
  const isChampion = doc.category === 'champion';
  return {
    id: doc._id || doc.code || `${doc.category || 'player'}-${doc.name}-${index}`,
    name: doc.name,
    photo: doc.photo || '',
    transparentPortrait: !!doc.transparentPortrait,
    chip: doc.chip || (isChampion ? 'HALL OF FAME' : 'THE SQUAD'),
    badge: doc.badge || (isChampion ? `${Number(doc.trophies) || 0} Trophies` : (doc.rank || 'Member')),
    subtitle: isChampion ? (doc.title || 'Club Champion') : (doc.specialty || doc.title || 'Club Player'),
    accent: isChampion ? 'var(--gold)' : 'var(--neon)',
    ghostText: String(isChampion ? (Number(doc.trophies) || 0) : (Number(doc.highestBreak) || 0)),
    stats: [
      { label: 'Highest Break', value: Number(doc.highestBreak) || 0 },
      { label: 'Matches Won', value: Number(doc.matchesWon) || 0 },
      ...(isChampion ? [{ label: 'Trophies', value: Number(doc.trophies) || 0 }] : [])
    ],
    bio: doc.bio || '',
    quote: doc.quote ? `“${doc.quote}”` : ''
  };
}

function Stars({ count }) {
  return <div className="stars" aria-label={`${count} out of 5 stars`}>{'★'.repeat(count)}{'☆'.repeat(5 - count)}</div>;
}

export function PlayersSection() {
  const [docs, setDocs] = useState(fallbackDocs);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    let alive = true;
    api('/players')
      .then((data) => {
        if (alive && Array.isArray(data)) setDocs(data.length ? data : fallbackDocs);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const championCards = docs.filter((d) => d.category === 'champion').map(toCard);
  const playerCards = docs.filter((d) => d.category !== 'champion').map(toCard);
  const activate = (id) => setActiveId(id);
  const deactivate = () => setActiveId(null);
  const toggle = (id) => setActiveId((prev) => (prev === id ? null : id));

  return (
    <div id="players">
      <section className="section">
        <p className="sub-top" data-reveal>HALL OF FAME</p>
        <h2 data-reveal>Our Champions</h2>
        <p className="muted ppc-intro" data-reveal>Hover or tap a player to bring their portrait forward and reveal club stats.</p>
        <div className="ppc-grid">
          {championCards.map((card) => (
            <PlayerProfileCard
              key={card.id}
              player={card}
              active={activeId === card.id}
              onActivate={activate}
              onDeactivate={deactivate}
              onToggle={toggle}
            />
          ))}
        </div>
      </section>

      <section className="section">
        <p className="sub-top" data-reveal>THE SQUAD</p>
        <h2 data-reveal>Our Players</h2>
        <p className="muted ppc-intro" data-reveal>Hover or tap a player to bring their portrait forward and reveal club stats.</p>
        <div className="ppc-grid">
          {playerCards.map((card) => (
            <PlayerProfileCard
              key={card.id}
              player={card}
              active={activeId === card.id}
              onActivate={activate}
              onDeactivate={deactivate}
              onToggle={toggle}
            />
          ))}
        </div>
      </section>

      <section className="section">
        <p className="sub-top" data-reveal>FROM THE TABLE</p>
        <h2 data-reveal>Testimonials</h2>
        <div className="champ-grid">
          {testimonials.map((t) => (
            <article key={t.name} className="card testimonial-card" data-reveal="zoom">
              <div className="card-body">
                <Stars count={t.rating} />
                <p className="quote">“{t.quote}”</p>
                <div className="testimonial-author">
                  <img src={t.photo} alt={t.name} />
                  <div>
                    <h3>{t.name}</h3>
                    <p className="muted small">{t.role}</p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function Players() {
  return <PlayersSection />;
}
