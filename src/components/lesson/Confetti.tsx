import { motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';

const COUNT = 36;
const COLORS = ['#fbbf24', '#f59e0b', '#10b981', '#6366f1', '#fb7185'];

const between = (min: number, max: number) => min + Math.random() * (max - min);

/** Un papelito: sale disparado hacia arriba, se abre hacia un lado y cae girando. Medidas en píxeles. */
function makePiece(index: number) {
  return {
    color: COLORS[index % COLORS.length],
    isRound: index % 4 === 0,
    // Alternar los lados reparte los papelitos por igual.
    x: (index % 2 === 0 ? 1 : -1) * between(20, 230),
    peak: -between(10, 70),
    fall: between(420, 800),
    spin: between(-540, 540),
    delay: between(0, 0.15),
    duration: between(2.2, 3.2),
  };
}

/** Confeti que sale una vez de detrás de la paloma. Con «reducir movimiento» no aparece. */
export function Confetti() {
  const still = useReducedMotion();
  const [pieces] = useState(() => Array.from({ length: COUNT }, (_, index) => makePiece(index)));
  if (still) return null;
  return (
    <svg aria-hidden data-confetti className="pointer-events-none absolute inset-0 size-full">
      {/* El origen queda a la altura de la paloma del resumen. */}
      <svg x="50%" y="80" overflow="visible">
        {pieces.map(({ color, isRound, x, peak, fall, spin, delay, duration }, index) => (
          <motion.rect
            key={index}
            x={-4}
            y={isRound ? -4 : -6}
            width={8}
            height={isRound ? 8 : 12}
            rx={isRound ? 4 : 1.5}
            fill={color}
            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
            animate={{
              x,
              y: [0, peak, fall],
              scale: [0, 1, 1],
              rotate: spin,
              opacity: [1, 1, 0],
            }}
            transition={{
              delay: 0.3 + delay,
              duration,
              ease: 'circOut',
              y: { delay: 0.3 + delay, duration, times: [0, 0.25, 1], ease: ['easeOut', 'easeIn'] },
              scale: { delay: 0.3 + delay, duration, times: [0, 0.1, 1] },
              opacity: { delay: 0.3 + delay, duration, times: [0, 0.8, 1] },
            }}
          />
        ))}
      </svg>
    </svg>
  );
}
