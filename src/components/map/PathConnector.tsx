interface PathConnectorProps {
  /** Posición horizontal de cada extremo, en porcentaje del ancho. */
  from: number;
  to: number;
  done: boolean;
}

/** Curva punteada que baja del centro de un nodo al centro del siguiente. Va detrás de los nodos. */
export function PathConnector({ from, to, done }: PathConnectorProps) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={`absolute top-12 left-0 h-full w-full ${done ? 'stroke-amber-400' : 'stroke-stone-300'}`}
    >
      <path
        d={`M ${from} 0 C ${from} 60, ${to} 40, ${to} 100`}
        fill="none"
        strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray="0.1 14"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
