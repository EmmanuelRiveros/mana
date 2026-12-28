import { useLanguage, useMessages } from '../../hooks/useLanguage';
import { useWidth } from '../../hooks/useWidth';

interface ElevationProfileProps {
  from: { title: string; metres: number };
  to: { title: string; metres: number };
  distance: string;
}

const HEIGHT = 128;
/** Entre estas alturas va la cuesta. Encima caben los nombres. */
const TOP = 42;
const BOTTOM = 120;

/** La subida o la bajada de una ruta: una cuesta simple entre sus dos extremos y el nivel del mar. */
export function ElevationProfile({ from, to, distance }: ElevationProfileProps) {
  const t = useMessages();
  const language = useLanguage();
  const [ref, width] = useWidth<HTMLDivElement>();
  const difference = to.metres - from.metres;
  const format = (metres: number, signDisplay: 'exceptZero' | 'never') =>
    // Un espacio fino tras «~»: pegado al signo menos parecería un solo trazo.
    `~${signDisplay === 'never' ? '' : '\u202f'}${metres.toLocaleString(language, { signDisplay }).replace('-', '−')} m`;
  const title = (difference > 0 ? t.glossary.climb : t.glossary.descent)(
    format(difference, 'never'),
    distance,
  );

  const low = Math.min(from.metres, to.metres);
  const getY = (metres: number) => BOTTOM - ((metres - low) / Math.abs(difference)) * (BOTTOM - TOP);
  const [startY, endY] = [getY(from.metres), getY(to.metres)];
  const crossesSea = low < 0 && Math.max(from.metres, to.metres) > 0;
  const ends = [
    { ...from, x: 4, y: startY, anchor: 'start' as const },
    { ...to, x: width - 4, y: endY, anchor: 'end' as const },
  ];
  // El rótulo del mar va dentro de la cuesta, por el lado alto, donde nunca pisa los nombres.
  const sea = { x: difference > 0 ? width - 6 : 6, anchor: difference > 0 ? 'end' : 'start' } as const;

  return (
    <figure data-elevation-profile className="space-y-1">
      <figcaption className="text-sm font-bold">{title}</figcaption>
      <div
        ref={ref}
        role="img"
        aria-label={ends.map(({ title, metres }) => `${title}: ${format(metres, 'exceptZero')}`).join('. ')}
        style={{ height: HEIGHT }}
      >
        {width > 0 && (
          <svg aria-hidden width={width} height={HEIGHT} className="block text-xs">
            <path d={`M4 ${HEIGHT}V${startY}L${width - 4} ${endY}V${HEIGHT}Z`} className="fill-map-land" />
            {crossesSea && (
              <>
                <line
                  x1={4}
                  x2={width - 4}
                  y1={getY(0)}
                  y2={getY(0)}
                  strokeDasharray="4 4"
                  className="stroke-sky-700"
                />
                <text x={sea.x} y={getY(0) - 5} textAnchor={sea.anchor} className="fill-sky-900">
                  {t.glossary.seaLevel}
                </text>
              </>
            )}
            <line
              x1={4}
              y1={startY}
              x2={width - 4}
              y2={endY}
              strokeWidth={3}
              strokeLinecap="round"
              className="stroke-rose-800"
            />
            {ends.map(({ title, metres, x, y, anchor }) => {
              // El extremo bajo sube su nombre por encima de la línea del mar.
              const base = Math.min(y, crossesSea ? getY(0) : y) - 8;
              return (
                <text key={title} textAnchor={anchor} className="fill-stone-800">
                  <tspan x={x} y={base - 15} className="font-bold">
                    {title}
                  </tspan>
                  <tspan x={x} y={base}>
                    {format(metres, 'exceptZero')}
                  </tspan>
                </text>
              );
            })}
          </svg>
        )}
      </div>
      <p className="text-sm text-stone-600">{t.glossary.profileNote}</p>
    </figure>
  );
}
