import { useAnimate, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';

interface BumpProps {
  /** Cada vez que cambia, el contenido da un pequeño salto. */
  value: number;
  children: ReactNode;
}

export function Bump({ value, children }: BumpProps) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const previous = useRef(value);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    if (!reducedMotion)
      void animate(scope.current, { scale: [1, 1.5, 0.9, 1], y: [0, -6, 0, 0] }, { duration: 0.45 });
  }, [value, reducedMotion, animate, scope]);

  return (
    <span ref={scope} className="inline-block">
      {children}
    </span>
  );
}
