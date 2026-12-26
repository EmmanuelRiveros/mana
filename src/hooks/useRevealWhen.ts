import { useEffect, useRef, type RefObject } from 'react';

/** Desplaza el elemento hasta que se vea cuando `active` pasa a true. Evita que el feedback tape la solución. */
export function useRevealWhen<T extends HTMLElement>(active: boolean): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [active]);
  return ref;
}
