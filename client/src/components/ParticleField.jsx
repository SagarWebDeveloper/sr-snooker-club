import { motion } from 'framer-motion';

const particles = Array.from({ length: 9 }, (_, i) => ({
  x: 10 + ((i * 37) % 80),
  y: 18 + ((i * 53) % 72),
  size: 2 + (i % 3),
  duration: 2.4 + (i % 4) * 0.5,
  delay: (i % 5) * 0.16
}));

export default function ParticleField({ accent }) {
  return (
    <div className="ppc-particles" aria-hidden="true">
      {particles.map((p, i) => (
        <motion.span
          key={i}
          className="ppc-particle"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            backgroundColor: i % 3 === 0 ? 'var(--neon)' : accent
          }}
          initial={{ opacity: 0, y: 10, scale: 0.5 }}
          animate={{ opacity: [0, 0.55, 0], y: -24, scale: [0.5, 1.15, 0.6] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}
