import { useState } from 'react';

/** Conserva el último valor mientras `hold` sea true. Así el HUD salta al volver al mapa y no detrás de la lección. */
export function useHeld<T>(value: T, hold: boolean): T {
  const [held, setHeld] = useState(value);
  if (!hold && held !== value) setHeld(value);
  return hold ? held : value;
}
