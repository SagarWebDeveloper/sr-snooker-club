import { motion, useTransform } from 'framer-motion';

export default function FloatingBall({ progress, mouse, config, reduced }) {
  const { color, size, x, y, driftX, driftY, depth, opacity, duration, delay, rotate } = config;

  const scrollX = useTransform(progress, [0, 0.5, 1], [0, driftX * 0.45, driftX]);
  const scrollY = useTransform(progress, [0, 0.5, 1], [0, driftY * 0.5, driftY]);
  const scrollRot = useTransform(progress, [0, 1], [0, rotate]);
  const scrollScale = useTransform(progress, [0, 0.5, 1], [1, 1 + depth * 0.1, 1]);
  const mouseOffsetX = useTransform(mouse.x, (v) => (reduced ? 0 : v * depth * 26));
  const mouseOffsetY = useTransform(mouse.y, (v) => (reduced ? 0 : v * depth * 18));
  const tx = useTransform([scrollX, mouseOffsetX], ([a, b]) => a + b);
  const ty = useTransform([scrollY, mouseOffsetY], ([a, b]) => a + b);

  return (
    <motion.div
      className="smb-object smb-ball-wrap"
      style={{ left: `${x}%`, top: `${y}%`, x: tx, y: ty, rotate: scrollRot, scale: scrollScale, opacity }}
      aria-hidden="true"
    >
      <div
        className={`smb-ball${reduced ? '' : ' is-floating'}`}
        style={{
          '--ball-color': color,
          '--ball-size': `${size}px`,
          '--float-duration': `${duration}s`,
          '--float-delay': `${delay}s`
        }}
      />
    </motion.div>
  );
}
