import { motion, useTransform } from 'framer-motion';

export default function AnimatedCueStick({ progress, mouse, config, reduced }) {
  const { angle, length, x, y, driftX, driftY, rotDelta, depth, opacity, duration, delay } = config;

  const scrollX = useTransform(progress, [0, 0.5, 1], [0, driftX * 0.45, driftX]);
  const scrollY = useTransform(progress, [0, 0.5, 1], [0, driftY * 0.5, driftY]);
  const scrollRot = useTransform(progress, [0, 1], [angle, angle + rotDelta]);
  const mouseOffsetX = useTransform(mouse.x, (v) => (reduced ? 0 : v * depth * 20));
  const mouseOffsetY = useTransform(mouse.y, (v) => (reduced ? 0 : v * depth * 14));
  const tx = useTransform([scrollX, mouseOffsetX], ([a, b]) => a + b);
  const ty = useTransform([scrollY, mouseOffsetY], ([a, b]) => a + b);

  return (
    <motion.div
      className="smb-object smb-cue-wrap"
      style={{ left: `${x}%`, top: `${y}%`, x: tx, y: ty, rotate: scrollRot, opacity }}
      aria-hidden="true"
    >
      <div
        className={`smb-cue${reduced ? '' : ' is-drifting'}`}
        style={{
          '--cue-length': `${length}px`,
          '--drift-duration': `${duration}s`,
          '--drift-delay': `${delay}s`
        }}
      />
    </motion.div>
  );
}
