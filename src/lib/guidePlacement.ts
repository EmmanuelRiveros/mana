/** Espacio entre la tarjeta de la guía, lo que señala y los bordes de la pantalla. */
export const GUIDE_GAP = 12;

/**
 * A qué altura va la tarjeta de la guía: debajo de lo que señala, encima si abajo no cabe o, si no cabe en ninguno de
 * los dos lados, pegada al borde inferior. Nunca se sale de la pantalla, para que «Omitir» esté siempre a la vista.
 */
export function placeGuideCard(
  target: { top: number; bottom: number },
  cardHeight: number,
  screenHeight: number,
): number {
  const lowest = screenHeight - GUIDE_GAP - cardHeight;
  const below = target.bottom + GUIDE_GAP;
  if (below <= lowest) return Math.max(GUIDE_GAP, below);
  const above = target.top - GUIDE_GAP - cardHeight;
  return above >= GUIDE_GAP && above <= lowest ? above : Math.max(GUIDE_GAP, lowest);
}
