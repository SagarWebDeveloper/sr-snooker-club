import { useEffect, useState } from 'react';
import { Routes, Route, Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import { motion, useScroll, useSpring } from 'framer-motion';
import Home from './pages/Home.jsx';
import Branches from './pages/Branches.jsx';
import BranchDetail from './pages/BranchDetail.jsx';
import Owner from './pages/Owner.jsx';
import Players from './pages/Players.jsx';
import Contact from './pages/Contact.jsx';
import Gallery from './pages/Gallery.jsx';
import Login from './pages/Login.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import VerifyOtp from './pages/VerifyOtp.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Admin from './pages/Admin.jsx';
import SnookerMotionBackground from './components/SnookerMotionBackground.jsx';
import ScrollReveal from './components/ScrollReveal.jsx';
import BookingModal, { openBooking } from './components/BookingModal.jsx';
import { api } from './api.js';

function ScrollManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    const id = requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    return () => cancelAnimationFrame(id);
  }, [pathname]);
  return null;
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 26, restDelta: 0.001 });
  return <motion.div className="scroll-progress" style={{ scaleX }} aria-hidden="true" />;
}

export default function App() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [ownerAvatar, setOwnerAvatar] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const { pathname } = useLocation();

  useEffect(() => {
    let alive = true;
    const load = () => api('/owner/profile')
      .then((res) => { if (alive) { setOwnerAvatar(res.owner?.avatar || ''); setOwnerPhone(res.owner?.phone || ''); } })
      .catch(() => {});
    load();
    window.addEventListener('owner:updated', load);
    return () => { alive = false; window.removeEventListener('owner:updated', load); };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  function goHome() { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  const phoneHref = ownerPhone ? `tel:${ownerPhone.replace(/\s/g, '')}` : '/contact';
  const waHref = ownerPhone ? `https://wa.me/${ownerPhone.replace(/\D/g, '')}` : '/contact';

  return (
    <>
      <ScrollManager />
      <ScrollReveal />
      <ScrollProgress />
      <SnookerMotionBackground />
      <BookingModal />
      <header className={`nav${scrolled ? ' is-scrolled' : ''}`}>
        <Link to="/" className="logo" onClick={goHome}>SR SNOOKER CLUB</Link>
        <div className="nav-actions">
          <button className="btn solid nav-cta" type="button" onClick={openBooking}>Book Table</button>
          <button className="nav-toggle" type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="main-nav" onClick={() => setMenuOpen((v) => !v)}>
            <span className={`nav-toggle-bars${menuOpen ? ' is-open' : ''}`} aria-hidden="true"><i /><i /><i /></span>
          </button>
        </div>
        <nav id="main-nav" className={`nav-links${menuOpen ? ' is-open' : ''}`}>
          <NavLink to="/" end onClick={goHome} className={({ isActive }) => isActive ? 'is-active' : undefined}>Home</NavLink>
          <NavLink to="/branches" className={({ isActive }) => isActive ? 'is-active' : undefined}>Branches</NavLink>
          <NavLink to="/owner" className={({ isActive }) => isActive ? 'is-active' : undefined}>
            {ownerAvatar && <img className="nav-avatar" src={ownerAvatar} alt="" />}
            Owner
          </NavLink>
          <NavLink to="/players_champions" className={({ isActive }) => isActive ? 'is-active' : undefined}>Players &amp; Champions</NavLink>
          <NavLink to="/gallery" className={({ isActive }) => isActive ? 'is-active' : undefined}>Gallery</NavLink>
          <NavLink to="/contact" className={({ isActive }) => isActive ? 'is-active' : undefined}>Contact</NavLink>
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/branches" element={<Branches />} />
          <Route path="/branches/:branchKey" element={<BranchDetail />} />
          <Route path="/owner" element={<Owner />} />
          <Route path="/players" element={<Navigate to="/players_champions" replace />} />
          <Route path="/players_chamions" element={<Navigate to="/players_champions" replace />} />
          <Route path="/players_champions" element={<Players />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Navigate to="/admin/login" replace />} />
          <Route path="/admin/login" element={<Login />} />
          <Route path="/admin/setup" element={<Navigate to="/admin/login" replace />} />
          <Route path="/admin/forgot-password" element={<ForgotPassword />} />
          <Route path="/admin/verify-otp" element={<VerifyOtp />} />
          <Route path="/admin/reset-password" element={<ResetPassword />} />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<Admin />} />
          <Route path="/admin/enquiries" element={<Admin />} />
          <Route path="/admin/branches" element={<Admin />} />
          <Route path="/admin/players" element={<Admin />} />
          <Route path="/admin/gallery" element={<Admin />} />
          <Route path="/admin/motion" element={<Admin />} />
          <Route path="/admin/profile" element={<Admin />} />
          <Route path="*" element={<section className="section"><h2>Page not found</h2><p className="muted">The page you requested does not exist.</p><div className="btn-row"><Link className="btn solid" to="/">Go Home</Link><Link className="btn" to="/contact">Contact Us</Link></div></section>} />
        </Routes>
      </main>

      <footer className={`footer${pathname.startsWith('/admin') ? ' is-hidden-on-admin' : ''}`}>
        <div className="footer-inner">
          <div>
            <p className="footer-brand">SR SNOOKER CLUB</p>
            <p className="muted small">Premium snooker &amp; pool club. Play with focus. Compete with class.</p>
          </div>
          <div className="footer-links">
            <Link to="/branches">Branches</Link>
            <Link to="/gallery">Gallery</Link>
            <Link to="/contact">Contact</Link>
            <a href={phoneHref}>Call</a>
          </div>
          <p className="muted small footer-copy">© {new Date().getFullYear()} SR Snooker Club. All rights reserved.</p>
        </div>
      </footer>
    </>
  );
}
