import { useEffect, useState, type RefObject } from 'react';

/**
 * Si todo el ejercicio cabe sin desplazar la pantalla. Cuando no cabe, deslizar el dedo sobre una tarjeta tiene que
 * mover la pantalla, y entonces solo se arrastra desde su `Grip`.
 */
export function useFits(ref: RefObject<HTMLElement | null>): boolean {
  const [fits, setFits] = useState(false);
  useEffect(() => {
    const element = ref.current;
    const scroller = element?.closest('[data-scroller]');
    if (!element || !scroller) return;
    const observer = new ResizeObserver(() => setFits(scroller.scrollHeight <= scroller.clientHeight));
    observer.observe(element);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [ref]);
  return fits;
}
