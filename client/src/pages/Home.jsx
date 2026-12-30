import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { heroVideo, heroPoster } from '../data/club.js';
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
    const id = setInterval(() => {
      current += 1;
      setN(current);
      if (current >= to) clearInterval(id);
    }, 200);
    return () => clearInterval(id);
  }, [to]);

  return (
    <div className="stat" data-reveal="zoom">
      <span>{n}</span>
      <p className="muted">{label}</p>
    </div>
  );
}

export default function Home() {
  const [branches, setBranches] = useState([]);
  const videoRef = useRef(null);

  useEffect(() => {
    api('/branches').then(setBranches).catch(() => {});
  }, []);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  const tables = branches.reduce((sum, b) => sum + b.snookerTables + b.poolTables, 0);

  return (
    <>
      <section className="hero">
        <video
          ref={videoRef}
          className="hero-video"
          autoPlay
          muted
          loop
          playsInline
          poster={heroPoster}
          onClick={togglePlay}
        >
          <source src={heroVideo} type="video/mp4" />
        </video>
        <div className="hero-overlay" />
        <div className="hero-content">
          <p className="sub-top">SR SNOOKER CLUB</p>
          <h1>WHERE LEGENDS ARE MADE.</h1>
          <p className="sub">PLAY. COMPETE. CONQUER.</p>
          <div className="btn-row">
            <Link className="btn solid" to="/branches">Explore Club</Link>
            <Link className="btn" to="/contact">Contact Us</Link>
          </div>
        </div>
      </section>

      <div className="marquee">
        <div className="track">
          <span>PRECISION • PASSION • PERFORMANCE • LEGACY • </span>
          <span>PRECISION • PASSION • PERFORMANCE • LEGACY • </span>
        </div>
      </div>

      <section className="section stats">
        <Counter to={branches.length} label="Branches" />
        <Counter to={tables} label="Tables" />
      </section>

      <BranchesSection />
      <OwnerSection />
      <PlayersSection />
      <GallerySection />
      <ContactSection />
    </>
  );
}
