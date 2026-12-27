/** Margen alrededor de un hueco en el que soltar también cuenta, en píxeles. */
const DROP_MARGIN = 20;
/** Franja de arriba en la que la pantalla sube sola: estrecha, para no mover un hueco que ya se ve. Y lo que sube como mucho en cada fotograma. */
const EDGE = 32;
const MAX_STEP = 10;

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** El hueco más cercano al punto, o -1 si no hay ninguno a menos de `DROP_MARGIN`. */
export function closestBox(boxes: Box[], x: number, y: number): number {
  const distances = boxes.map(({ left, right, top, bottom }) =>
    Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)),
  );
  const nearest = Math.min(...distances);
  return nearest <= DROP_MARGIN ? distances.indexOf(nearest) : -1;
}

/**
 * El valor de `data-blank` del hueco que hay bajo el dedo. No usa el punto que da Framer Motion, porque ese cuenta lo
 * desplazado en la página que queda detrás del diálogo.
 */
export function blankUnder(
  root: HTMLElement | null,
  event: MouseEvent | TouchEvent | PointerEvent,
): string | undefined {
  // Al cancelarse el gesto, el navegador no da una posición real.
  if (!root || !('clientX' in event) || event.type === 'pointercancel') return undefined;
  const blanks = [...root.querySelectorAll<HTMLElement>('[data-blank]')];
  const boxes = blanks.map((blank) => blank.getBoundingClientRect());
  return blanks[closestBox(boxes, event.clientX, event.clientY)]?.dataset.blank;
}

/**
 * Sube la pantalla al arrastrar algo hacia su borde de arriba, por si la frase no se ve entera. Desplazarla hace que
 * Framer Motion vuelva a llamar a `onDrag`: por eso sigue subiendo aunque el dedo esté quieto.
 */
export function scrollUpNearEdge(
  root: HTMLElement | null,
  event: MouseEvent | TouchEvent | PointerEvent,
  offsetY: number,
) {
  const scroller = root?.closest('[data-scroller]');
  if (!scroller || !('clientY' in event) || offsetY >= 0) return;
  const distance = event.clientY - scroller.getBoundingClientRect().top;
  if (distance < EDGE) scroller.scrollTop -= MAX_STEP * Math.min(1, 1 - distance / EDGE);
}

/**
 * Pone una ficha en un hueco. Si venía de otro, las dos se cambian el sitio; si venía del banco, la que estuviera ahí
 * vuelve al banco.
 */
export function placeChip(
  placed: Record<number, number>,
  chip: number,
  blank: number,
): Record<number, number> {
  const next = { ...placed };
  const from = Object.keys(placed)
    .map(Number)
    .find((other) => placed[other] === chip);
  if (from !== undefined) {
    delete next[from];
    if (blank in placed) next[from] = placed[blank];
  }
  next[blank] = chip;
  return next;
}
