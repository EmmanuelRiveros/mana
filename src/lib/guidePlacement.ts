/** Espacio entre la tarjeta de la guía, lo que señala y los bordes de la pantalla. */
export const GUIDE_GAP = 12;

/**
 * A qué altura va la tarjeta de la guía: debajo de lo que señala, encima si abajo no cabe o, si no cabe en ninguno de
 * los dos lados, pegada al borde inferior. Nunca se sale de la pantalla, para que «Omitir» esté siempre a la vista.
 *
 * `floor` es la altura donde empieza algo que conviene no tapar, como el botón principal. Solo se tapa si la tarjeta
 * no cabe ni entre lo que señala y ese borde, ni encima.
 */
export function placeGuideCard(
  target: { top: number; bottom: number },
  cardHeight: number,
  screenHeight: number,
  floor = screenHeight,
): number {
  const lowest = screenHeight - GUIDE_GAP - cardHeight;
  const below = target.bottom + GUIDE_GAP;
  if (below <= Math.min(lowest, floor - GUIDE_GAP - cardHeight)) return Math.max(GUIDE_GAP, below);
  const above = target.top - GUIDE_GAP - cardHeight;
  if (above >= GUIDE_GAP && above <= lowest) return above;
  return Math.max(GUIDE_GAP, Math.min(below, lowest));
}
