import { useLayoutEffect, useRef, useState } from 'react';

/** El ancho de un elemento, en píxeles. Es 0 hasta que se puede medir. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setWidth(element.clientWidth);
    measure();
    // Dentro de un panel, al principio mide 0: el panel se abre después.
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}
