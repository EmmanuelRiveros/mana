import { useDragControls } from 'framer-motion';
import { useRef, type MouseEvent, type PointerEvent } from 'react';

/** Píxeles que hay que moverse para que sea un arrastre. Por debajo, un dedo que tiembla sigue siendo un toque. */
const DRAG_DISTANCE = 6;
/** Queda lejos de cualquier clic. */
const NOT_PRESSED = { x: Infinity, y: Infinity };

/**
 * Deja arrastrar un elemento `motion` que por dentro es un botón: tocarlo sigue funcionando igual. `wholeCard` dice
 * si un dedo lo arrastra desde cualquier punto o solo desde `Grip`; el ratón siempre puede desde cualquiera.
 */
export function useGrab(wholeCard = true) {
  const dragControls = useDragControls();
  const pressedAt = useRef(NOT_PRESSED);
  const dragged = useRef(false);

  return {
    dragControls,
    dragListener: false,
    onDragStart: () => {
      dragged.current = true;
    },
    onPointerDown: (event: PointerEvent) => {
      dragged.current = false;
      pressedAt.current = { x: event.clientX, y: event.clientY };
      const target = event.target as Element;
      // Si la tarjeta aún viaja, puede apartarse antes de soltar el ratón: el clic sigue siendo suyo.
      if (event.pointerType === 'mouse') target.closest('button')?.setPointerCapture(event.pointerId);
      const onGrip = target.closest('[data-grip]') !== null;
      if (event.pointerType === 'touch' && !wholeCard && !onGrip) return;
      dragControls.start(event, { distanceThreshold: DRAG_DISTANCE });
    },
    /** Al soltar tras arrastrar, el navegador también manda un clic. El del teclado llega con `detail` 0. */
    onClickCapture: (event: MouseEvent) => {
      const { x, y } = pressedAt.current;
      // Con el dedo, si la tarjeta pisada se aparta, el clic le llega a la que ocupa su sitio: no es suyo.
      pressedAt.current = NOT_PRESSED;
      const moved = Math.hypot(event.clientX - x, event.clientY - y) >= DRAG_DISTANCE;
      if (event.detail > 0 && (dragged.current || moved)) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
  };
}
