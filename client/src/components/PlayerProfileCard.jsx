import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import CountUp from './CountUp.jsx';
import ParticleField from './ParticleField.jsx';

const tiltSpring = { stiffness: 180, damping: 20, mass: 0.6 };

export default function PlayerProfileCard({ player, active, onActivate, onDeactivate, onToggle }) {
  const cardRef = useRef(null);
  const pointerTypeRef = useRef('mouse');
  const [imgFailed, setImgFailed] = useState(false);
  const reduced = useReducedMotion();
  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const rotateX = useSpring(rotateXRaw, tiltSpring);
  const rotateY = useSpring(rotateYRaw, tiltSpring);

  useEffect(() => setImgFailed(false), [player.photo]);

  useEffect(() => {
    if (!active || reduced) {
      rotateXRaw.set(0);
      rotateYRaw.set(0);
    }
  }, [active, reduced, rotateXRaw, rotateYRaw]);

  const handlePointerMove = (e) => {
    if (!active || reduced || e.pointerType !== 'mouse' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rotateYRaw.set(px * 12);
    rotateXRaw.set(-py * 12);
  };

  const handleLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    onDeactivate();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle(player.id);
    } else if (e.key === 'Escape') {
      onDeactivate();
    }
  };

  const initials = player.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <article
      ref={cardRef}
      className={`ppc-card${active ? ' is-active' : ''}`}
      data-reveal="zoom"
      style={{ '--accent': player.accent || 'var(--neon)' }}
      tabIndex={0}
      aria-label={`${player.name}, ${player.subtitle}`}
      aria-expanded={active}
      onPointerDown={(e) => { pointerTypeRef.current = e.pointerType; }}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') onActivate(player.id); }}
      onPointerMove={handlePointerMove}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') handleLeave(); }}
      onClick={(e) => { if (e.detail === 0 || pointerTypeRef.current !== 'mouse') onToggle(player.id); }}
      onKeyDown={handleKeyDown}
    >
      <motion.div className="ppc-tilt" style={{ rotateX, rotateY }}>
        <div className="ppc-backdrop">
          <div className="ppc-sheen" />
          <span className="ppc-number-ghost" aria-hidden="true">{player.ghostText}</span>
          <span className="ppc-code-ghost" aria-hidden="true">SR</span>
          <AnimatePresence>{active && <ParticleField accent={player.accent || 'var(--neon)'} />}</AnimatePresence>
        </div>

        <motion.div
          className="ppc-portrait-layer"
          style={{ zIndex: active ? 10 : 3 }}
          animate={active && !reduced ? { y: -10, x: '-28%', scale: 0.22, rotateX: 0 } : { y: 0, x: 0, scale: 1, rotateX: 0 }}
          transition={{ type: 'spring', stiffness: 190, damping: 22, mass: 0.75 }}
        >
          {player.photo && !imgFailed ? (
            <img
              className={`ppc-portrait${player.transparentPortrait ? ' is-transparent' : ''}`}
              src={player.photo}
              alt={player.name}
              loading="lazy"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="ppc-portrait ppc-fallback" aria-hidden="true">{initials}</div>
          )}
        </motion.div>

        <motion.div
          className="ppc-base"
          animate={active && !reduced ? { paddingLeft: 106 } : { paddingLeft: 22 }}
          transition={{ type: 'spring', stiffness: 190, damping: 22, mass: 0.75 }}
        >
          <span className="ppc-chip">{player.chip}</span>
          <div className="ppc-base-row">
            <h3>{player.name}</h3>
            <span className="ppc-badge">{player.badge}</span>
          </div>
          <div className="ppc-subtitle">{player.subtitle}</div>
        </motion.div>

        <div className="ppc-panel-clip">
          <motion.div
            className="ppc-panel"
            initial={false}
            animate={{ x: active ? '0%' : '70%', opacity: active ? 1 : 0 }}
            transition={{ type: 'spring', stiffness: 230, damping: 28, mass: 0.9 }}
          >
            <div className="ppc-panel-top">
              <span className="ppc-chip">{player.chip}</span>
              <span className="ppc-badge">{player.badge}</span>
            </div>
            <div className="ppc-stats">
              {player.stats.map((s) => (
                <div className="ppc-stat" key={s.label}>
                  <strong><CountUp value={s.value} active={active} /></strong>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
            {player.bio && <p className="ppc-bio">{player.bio}</p>}
            {player.quote && <p className="ppc-quote">{player.quote}</p>}
            <div className="ppc-source">SR Snooker Club</div>
          </motion.div>
        </div>

        <div className="ppc-rim" aria-hidden="true" />
      </motion.div>
    </article>
  );
}
