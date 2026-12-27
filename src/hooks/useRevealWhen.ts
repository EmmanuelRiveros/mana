import { useEffect, useRef, type RefObject } from 'react';

/**
 * Desplaza el elemento hasta que se vea cuando `active` pasa a true. Evita que el feedback tape la solución. Con
 * `end` se ve siempre su final, aunque sea más alto que la pantalla.
 */
export function useRevealWhen<T extends HTMLElement>(
  active: boolean,
  block: 'nearest' | 'end' = 'nearest',
): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block });
  }, [active, block]);
  return ref;
}
