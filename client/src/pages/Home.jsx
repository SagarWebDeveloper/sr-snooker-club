import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { heroVideo, heroPoster, heroBoardImage, site } from '../data/club.js';
import { openBooking } from '../components/BookingModal.jsx';
import { BranchesSection } from './Branches.jsx';
import { OwnerSection } from './Owner.jsx';
import { PlayersSection } from './Players.jsx';
import { ContactSection } from './Contact.jsx';
import { GallerySection } from './Gallery.jsx';

function Counter({ to, label }) {
  const [n, setN] = useState(0);

  useEffect(() => {
    if (to === 0) { setN(0); return; }
    let current = 0;
    const step = Math.max(1, Math.ceil(to / 40));
    const id = setInterval(() => {
      current = Math.min(to, current + step);
      setN(current);
      if (current >= to) clearInterval(id);
    }, 35);
    return () => clearInterval(id);
  }, [to]);

  return (
    <div className="stat" data-reveal="zoom">
      <span>{n}+</span>
      <p className="muted">{label}</p>
    </div>
  );
}

export default function Home() {
  const [branches, setBranches] = useState([]);
  const [ownerProfile, setOwnerProfile] = useState(null);
  const videoRef = useRef(null);

  useEffect(() => {
    api('/branches').then(setBranches).catch(() => {});
    api('/owner/profile').then((res) => setOwnerProfile(res.owner || null)).catch(() => {});
  }, []);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  const tables = branches.reduce((sum, b) => sum + (Number(b.snookerTables) || 0) + (Number(b.poolTables) || 0), 0);
  const phone = ownerProfile?.phone || site.phone;
  const phoneHref = phone ? `tel:${phone.replace(/\s/g, '')}` : '/contact';
  const waHref = phone ? `https://wa.me/${phone.replace(/\D/g, '')}` : '/contact';

  return (
    <>
      <section className="hero">
        <video ref={videoRef} className="hero-video" autoPlay muted loop playsInline poster={heroPoster} onClick={togglePlay}>
          <source src={heroVideo} type="video/mp4" />
        </video>
        <div className="hero-overlay" />
        <div className="hero-content">
          <div className="hero-board">
            <div className="hero-board-photo" style={{ backgroundImage: `url(${heroBoardImage})` }} aria-hidden="true" />
            <div className="hero-board-shade" aria-hidden="true" />
            <div className="hero-board-inner">
              <h1 className="hero-brand-name">{site.shortName}</h1>
              <p className="hero-brand-tagline">WHERE LEGENDS ARE MADE.</p>
              <p className="hero-brand-slogan">PLAY. COMPETE. CONQUER.</p>
              <p className="hero-lead">Premium snooker &amp; pool tables, a focused playing atmosphere, and a club built for serious frames.</p>
              <div className="btn-row">
                <button className="btn solid" type="button" onClick={openBooking}>Book a Table</button>
                <a className="btn" href={phone ? waHref : '#contact'} target={phone ? '_blank' : undefined} rel={phone ? 'noreferrer' : undefined}>WhatsApp</a>
                <Link className="btn" to="/branches">Explore Branches</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="marquee">
        <div className="track">
          <span>PRECISION • PASSION • PERFORMANCE • LEGACY • PROFESSIONAL TABLES • FAIR PLAY • </span>
          <span>PRECISION • PASSION • PERFORMANCE • LEGACY • PROFESSIONAL TABLES • FAIR PLAY • </span>
        </div>
      </div>

      <section className="section stats">
        <Counter to={branches.length || 1} label="Branches" />
        <Counter to={tables || 1} label="Tables" />
        <Counter to={1200} label="Players & Members" />
        <Counter to={40} label="Tournaments Hosted" />
      </section>

      <section className="section">
        <p className="sub-top" data-reveal>WHY SR SNOOKER CLUB</p>
        <h2 data-reveal>Built for Serious Play</h2>
        <div className="grid feature-grid">
          <article className="card pad feature-card" data-reveal="zoom"><h3>Professional Tables</h3><p className="muted">Well-maintained snooker and pool tables for practice, casual frames, and competitive play.</p></article>
          <article className="card pad feature-card" data-reveal="zoom"><h3>Focused Atmosphere</h3><p className="muted">A clean, comfortable club environment where players can focus and enjoy the game.</p></article>
          <article className="card pad feature-card" data-reveal="zoom"><h3>Community & Competition</h3><p className="muted">From friendly matches to tournaments, SR Snooker Club brings players together.</p></article>
          <article className="card pad feature-card" data-reveal="zoom"><h3>Easy Booking</h3><p className="muted">Call, WhatsApp, or send an enquiry to check availability and reserve your table.</p></article>
        </div>
      </section>

      <BranchesSection />
      <OwnerSection />
      <PlayersSection />
      <GallerySection />
      <ContactSection />
    </>
  );
}
