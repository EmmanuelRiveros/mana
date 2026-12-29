import type { Transition, Variants } from 'framer-motion';

/**
 * Animaciones comunes. Los springs llegan a su sitio en `visualDuration` segundos, se pasan un poco según
 * `bounce` y vuelven. Nunca hay que esperar a que acaben para seguir jugando. Con «reducir movimiento»
 * activado en el dispositivo, `MotionConfig` (en main.tsx) quita los desplazamientos y deja los fundidos.
 */

/** Panel que sube desde abajo: se pasa cerca de un 12 % de su alto. */
export const PANEL_SPRING: Transition = { type: 'spring', visualDuration: 0.35, bounce: 0.45 };

/** Lo que cambia de sitio: las fichas de una frase y las tarjetas de la línea de tiempo. */
export const MOVE_SPRING: Transition = { type: 'spring', visualDuration: 0.4, bounce: 0.5 };

/** Lo que aparece de golpe, como un icono o una fila del resumen. */
export const POP_SPRING: Transition = { type: 'spring', visualDuration: 0.3, bounce: 0.55 };

/** Lo que se acaba de tocar se levanta mientras viaja y se posa al llegar. */
export const LIFTED = { scale: 1.25, rotate: -6 };
export const LANDED = { scale: 1, rotate: 0 };

/** Lo que se arrastra va por encima de todo lo demás, con sombra. */
export const DRAGGED = { zIndex: 20, boxShadow: '0 10px 24px rgb(0 0 0 / 0.22)' };
/** Vuelta a su sitio de lo que se suelta: rápida y casi sin rebote. */
export const SNAP_BACK = { bounceStiffness: 500, bounceDamping: 36 };

/** Cambio de pantalla: la actual sale hacia la izquierda y la siguiente entra por la derecha. */
export const SLIDE: Variants = {
  enter: { x: 96, opacity: 0 },
  center: {
    x: 0,
    opacity: 1,
    transition: { x: { type: 'spring', visualDuration: 0.3, bounce: 0.25 }, opacity: { duration: 0.2 } },
  },
  exit: { x: -64, opacity: 0, transition: { duration: 0.12, ease: 'easeIn' } },
};

/** Reacción del ejercicio al comprobar: un pop si se acierta y una sacudida si se falla. */
export const REACTION: Variants = {
  correct: { scale: [1, 1.06, 0.98, 1], transition: { duration: 0.45 } },
  wrong: { x: [0, -14, 14, -10, 10, -4, 0], transition: { duration: 0.45 } },
};

/** Sacudida breve y suave de una ficha que no va con la otra. Con «reducir movimiento» no se mueve. */
export const NUDGE: Variants = {
  still: { x: 0 },
  wrong: { x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.35 } },
};

/** Entrada escalonada del resumen. */
export const STAGGER: Variants = {
  visible: { transition: { delayChildren: 0.15, staggerChildren: 0.12 } },
};
export const STAGGER_ITEM: Variants = {
  hidden: { y: 48, scale: 0.85, opacity: 0 },
  visible: { y: 0, scale: 1, opacity: 1, transition: { ...POP_SPRING, opacity: { duration: 0.2 } } },
};
