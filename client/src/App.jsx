import { useEffect } from 'react';
import { Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Branches from './pages/Branches.jsx';
import Owner from './pages/Owner.jsx';
import Players from './pages/Players.jsx';
import Contact from './pages/Contact.jsx';
import Login from './pages/Login.jsx';
import Admin from './pages/Admin.jsx';

function ScrollManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return null;
}

export default function App() {
  function goHome() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <>
      <ScrollManager />
      <header className="nav">
        <Link to="/" className="logo" onClick={goHome}>SR SNOOKER CLUB</Link>
        <nav className="nav-links">
          <Link to="/" onClick={goHome}>Home</Link>
          <Link to="/branches">Branches</Link>
          <Link to="/owner">Owner</Link>
          <Link to="/players_champions">Players &amp; Champions</Link>
          <Link to="/contact">Contact</Link>
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/branches" element={<Branches />} />
          <Route path="/owner" element={<Owner />} />
          <Route path="/players" element={<Navigate to="/players_champions" replace />} />
          <Route path="/players_chamions" element={<Navigate to="/players_champions" replace />} />
          <Route path="/players_champions" element={<Players />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/admin/login" element={<Login />} />
          <Route path="/admin" element={<Admin />} />
          <Route
            path="*"
            element={
              <section className="section">
                <h2>Page not found</h2>
                <Link to="/">Go home</Link>
              </section>
            }
          />
        </Routes>
      </main>

      <footer className="footer">
        © {new Date().getFullYear()} SR SNOOKER CLUB · <Link to="/contact">Contact</Link> · <Link to="/admin/login">Admin</Link>
      </footer>
    </>
  );
}
