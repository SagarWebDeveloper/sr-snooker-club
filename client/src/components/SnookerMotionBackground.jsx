import { useEffect, useState } from 'react';
import { useMotionValue, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import FloatingBall from './FloatingBall.jsx';
import AnimatedCueStick from './AnimatedCueStick.jsx';

const ballConfigs = [
  { color: '#d31f28', size: 58, x: 8, y: 18, driftX: 220, driftY: 520, depth: 0.9, opacity: 0.28, duration: 9, delay: 0, rotate: 140, tier: 'all' },
  { color: '#e8c53a', size: 44, x: 84, y: 12, driftX: -180, driftY: 640, depth: 0.7, opacity: 0.24, duration: 11, delay: 1.4, rotate: -120, tier: 'all' },
  { color: '#2b7ad1', size: 52, x: 68, y: 46, driftX: -260, driftY: -180, depth: 0.85, opacity: 0.26, duration: 10, delay: 0.7, rotate: 90, tier: 'all' },
  { color: '#1f9d55', size: 40, x: 20, y: 72, driftX: 160, driftY: -420, depth: 0.55, opacity: 0.22, duration: 12, delay: 2.1, rotate: -160, tier: 'all' },
  { color: '#8c552b', size: 48, x: 90, y: 66, driftX: -240, driftY: -520, depth: 0.8, opacity: 0.2, duration: 13, delay: 0.4, rotate: 110, tier: 'tablet' },
  { color: '#e07aa6', size: 38, x: 46, y: 84, driftX: 120, driftY: -760, depth: 0.6, opacity: 0.18, duration: 10.5, delay: 1.8, rotate: -90, tier: 'desktop' },
  { color: '#171b18', size: 62, x: 12, y: 42, driftX: 300, driftY: 260, depth: 1, opacity: 0.18, duration: 14, delay: 3, rotate: 180, tier: 'desktop' }
];

const cueConfigs = [
  { angle: -32, length: 380, x: 76, y: 26, driftX: -140, driftY: 380, rotDelta: 18, depth: 0.7, opacity: 0.16, duration: 12, delay: 0, tier: 'all' },
  { angle: 24, length: 320, x: 4, y: 64, driftX: 180, driftY: -300, rotDelta: -14, depth: 0.6, opacity: 0.13, duration: 14, delay: 1.5, tier: 'all' },
  { angle: -12, length: 420, x: 52, y: 86, driftX: -220, driftY: -460, rotDelta: 10, depth: 0.85, opacity: 0.1, duration: 16, delay: 2.5, tier: 'desktop' }
];

function getTier() {
  if (typeof window === 'undefined') return 'desktop';
  if (window.innerWidth < 640) return 'mobile';
  if (window.innerWidth < 1024) return 'tablet';
  return 'desktop';
}

const tierRank = { all: 0, tablet: 1, desktop: 2 };
const scaleByTier = { mobile: 0.72, tablet: 0.82, desktop: 1 };

export default function SnookerMotionBackground() {
  const [tier, setTier] = useState(getTier);
  const [paused, setPaused] = useState(false);
  const [enabled, setEnabled] = useState(() => localStorage.getItem('smbEnabled') !== '0');
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 60, damping: 24, mass: 0.6, restDelta: 0.0005 });

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const mouse = {
    x: useSpring(mouseX, { stiffness: 40, damping: 20, mass: 0.8 }),
    y: useSpring(mouseY, { stiffness: 40, damping: 20, mass: 0.8 })
  };

  useEffect(() => {
    const onResize = () => setTier(getTier());
    window.addEventListener('resize', onResize, { passive: true });
    const onVisibility = () => setPaused(document.hidden);
    const syncEnabled = () => setEnabled(localStorage.getItem('smbEnabled') !== '0');
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('smb:settings', syncEnabled);
    window.addEventListener('storage', syncEnabled);
    return () => {
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('smb:settings', syncEnabled);
      window.removeEventListener('storage', syncEnabled);
    };
  }, []);

  useEffect(() => {
    if (reduced) {
      mouseX.set(0);
      mouseY.set(0);
      return undefined;
    }
    const onPointerMove = (e) => {
      const pointerType = e.pointerType || 'mouse';
      if (tier === 'mobile' && pointerType === 'mouse') return;
      mouseX.set((e.clientX / window.innerWidth - 0.5) * 2);
      mouseY.set((e.clientY / window.innerHeight - 0.5) * 2);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [tier, reduced, mouseX, mouseY]);

  if (!enabled) return null;

  const scale = scaleByTier[tier];
  const balls = ballConfigs.filter((c) => tierRank[c.tier] <= tierRank[tier]);
  const cues = cueConfigs.filter((c) => tierRank[c.tier] <= tierRank[tier]);

  return (
    <div
      className={`smb-root${paused ? ' is-paused' : ''}`}
      data-tier={tier}
      style={{ '--smb-scale': scale }}
      aria-hidden="true"
    >
      <div className="smb-ambient" />
      <div className="smb-baize-glow" />
      {balls.map((config, i) => (
        <FloatingBall
          key={`ball-${i}`}
          progress={progress}
          mouse={mouse}
          config={{ ...config, size: Math.round(config.size * scale) }}
          reduced={reduced}
        />
      ))}
      {cues.map((config, i) => (
        <AnimatedCueStick
          key={`cue-${i}`}
          progress={progress}
          mouse={mouse}
          config={{ ...config, length: Math.round(config.length * scale) }}
          reduced={reduced}
        />
      ))}
    </div>
  );
}
