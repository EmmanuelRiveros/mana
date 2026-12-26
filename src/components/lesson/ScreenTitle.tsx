import { useEffect, useRef, type ReactNode } from 'react';

/** Título de cada pantalla. Recibe el foco al aparecer para que los lectores de pantalla anuncien el cambio. */
export function ScreenTitle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <h2 ref={ref} tabIndex={-1} className="text-2xl leading-tight font-bold outline-hidden">
      {children}
    </h2>
  );
}
