import { useEffect, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';

export default function CountUp({ value, decimals = 0, active }) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(active ? 0 : value);

  useEffect(() => {
    if (!active || reduced) {
      setDisplay(value);
      return undefined;
    }
    setDisplay(0);
    const controls = animate(0, value, {
      duration: 1.15,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(latest)
    });
    return () => controls.stop();
  }, [active, value, reduced]);

  return display.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}
