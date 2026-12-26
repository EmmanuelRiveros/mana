import type { Transition, Variants } from 'framer-motion';

/**
 * Tiempos comunes de las animaciones, entre 150 y 300 ms. Con «reducir movimiento» activado en el
 * dispositivo, `MotionConfig` (en main.tsx) quita los desplazamientos y deja solo los fundidos.
 */
export const SPRING: Transition = { type: 'spring', duration: 0.3, bounce: 0.25 };

/** Cambio de pantalla, 300 ms en total: la actual sale hacia la izquierda y la siguiente entra por la derecha. */
export const SLIDE: Variants = {
  enter: { x: 48, opacity: 0 },
  center: { x: 0, opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } },
  exit: { x: -48, opacity: 0, transition: { duration: 0.1, ease: 'easeIn' } },
};

/** Reacción del ejercicio al comprobar: un pop si se acierta y una sacudida si se falla. */
export const REACTION: Variants = {
  correct: { scale: [1, 1.03, 1], transition: { duration: 0.25 } },
  wrong: { x: [0, -8, 8, -5, 5, 0], transition: { duration: 0.3 } },
};

/** Entrada escalonada del resumen. */
export const STAGGER: Variants = {
  visible: { transition: { delayChildren: 0.15, staggerChildren: 0.1 } },
};
export const STAGGER_ITEM: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: SPRING },
};
