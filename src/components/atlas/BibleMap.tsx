import { useMemo } from 'react';
import { MAP, MAP_WATERS } from '../../data';
import { useLanguage } from '../../hooks/useLanguage';
import {
  createProjection,
  getMapHeight,
  LABEL_GAP,
  placePins,
  settleWaters,
  toPath,
  type Box,
  type PlacedPin,
} from '../../lib/bibleMap';
import type { Place } from '../../lib/glossary';
import type { MapBounds, MapRegion } from '../../types/map';

interface BibleMapProps {
  region: MapRegion;
  /** La parte que se ve. */
  view: MapBounds;
  /** En píxeles reales: así los nombres y lo que se toca miden igual en cualquier pantalla. */
  width: number;
  places: Place[];
  selectedId?: string;
  /** Si está, los lugares se pueden tocar. Si no, el mapa es solo un dibujo. */
  onSelect?: (id: string) => void;
}

/** Lado mínimo de lo que se toca, en píxeles. */
const TOUCH_SIZE = 44;

let canvas: CanvasRenderingContext2D | null | undefined;
/** Lo que mide un texto con la letra de la app. */
function measureText(text: string, font: string) {
  canvas ??= document.createElement('canvas').getContext('2d');
  if (!canvas) return text.length * 8;
  canvas.font = font;
  return Math.ceil(canvas.measureText(text).width);
}

/** El mapa: tierra, aguas y lugares, dibujados con coordenadas reales. Sin fronteras ni ciudades modernas. */
export function BibleMap({ region, view, width, places, selectedId, onSelect }: BibleMapProps) {
  const language = useLanguage();
  const height = getMapHeight(view, width);
  const project = useMemo(() => createProjection(view, width), [view, width]);
  const paths = useMemo(() => {
    const draw = (lines: number[][], isClosed: boolean) =>
      lines.map((line) => toPath(line, project, isClosed)).join('');
    const { land, lakes, rivers } = MAP[region];
    return { land: draw(land, true), lakes: draw(lakes, true), rivers: draw(rivers, false) };
  }, [region, project]);

  // La letra crece con la del teléfono, igual que el resto de la app.
  const { fontSize, fontFamily } = getComputedStyle(document.documentElement);
  const labelSize = parseFloat(fontSize) * 0.875;
  const waterSize = parseFloat(fontSize) * 0.6875;

  const waters = MAP_WATERS.filter((water) => water.region === region).map(({ id, coords, align, names }) => {
    const { x, y } = project(coords);
    // En dos líneas: «Mar de / Galilea».
    const name = names[language];
    const lines = [name.slice(0, name.lastIndexOf(' ')), name.slice(name.lastIndexOf(' ') + 1)];
    const textWidth = Math.max(
      ...lines.map((line) => measureText(line, `italic ${waterSize}px ${fontFamily}`)),
    );
    const left = { start: x, middle: x - textWidth / 2, end: x - textWidth }[align];
    const box: Box = { x: left, y: y - waterSize, width: textWidth, height: waterSize * 2.4 };
    return { id, x, y, align, lines, box };
  });
  const pins = places.map(({ id, title, coords }) => ({
    id,
    title,
    ...project(coords),
    labelWidth: measureText(title, `700 ${labelSize}px ${fontFamily}`),
    labelHeight: labelSize * 1.4,
  }));
  const placed = placePins(
    pins,
    { width, height },
    onSelect ? TOUCH_SIZE : 0,
    waters.map(({ box }) => box),
  );
  /** Los puntos cuentan con su halo, que crece al elegirlos. */
  const taken = [
    ...placed.map(({ label }) => label),
    ...pins.map(({ x, y }) => ({ x: x - 11, y: y - 11, width: 22, height: 22 })),
  ];
  const shifts = settleWaters(
    waters.map(({ box }) => box),
    taken,
    { width, height },
  );
  const shownWaters = waters.flatMap((water, index) => {
    const shift = shifts[index];
    return shift === undefined ? [] : [{ ...water, y: water.y + shift }];
  });
  const selected = places.find(({ id }) => id === selectedId);
  const target = selected && places.find(({ id }) => id === selected.routeRef?.placeId);
  const route = selected && target && [project(selected.coords), project(target.coords)];

  return (
    <div className="relative" style={{ width, height }}>
      <svg aria-hidden width={width} height={height} className="block">
        <rect width={width} height={height} className="fill-map-water" />
        <path d={paths.land} fillRule="evenodd" className="fill-map-land stroke-map-coast" />
        <path d={paths.rivers} fill="none" strokeWidth={1.5} className="stroke-map-river" />
        <path d={paths.lakes} fillRule="evenodd" className="fill-map-water stroke-map-river" />
        {shownWaters.map(({ id, x, y, align, lines }) => (
          <text key={id} textAnchor={align} fontSize={waterSize} className="fill-sky-900 italic">
            {lines.map((line, index) => (
              <tspan key={index} x={x} y={y + index * waterSize * 1.1}>
                {line}
              </tspan>
            ))}
          </text>
        ))}
        {route && (
          <line
            data-route
            x1={route[0].x}
            y1={route[0].y}
            x2={route[1].x}
            y2={route[1].y}
            strokeWidth={2.5}
            strokeDasharray="1 5"
            strokeLinecap="round"
            className="stroke-rose-800"
          />
        )}
        {pins.map(({ id, x, y }) => (
          <g key={id}>
            {id === selectedId && <circle cx={x} cy={y} r={11} className="fill-rose-700/25" />}
            <circle
              cx={x}
              cy={y}
              r={id === selectedId ? 7 : 5}
              strokeWidth={2}
              className={`stroke-white ${id === selectedId ? 'fill-rose-700' : 'fill-stone-700'}`}
            />
          </g>
        ))}
      </svg>
      {placed.map((pin, index) => {
        const { x, y, title } = pins[index];
        const style = { left: pin.box.x, top: pin.box.y, width: pin.box.width, height: pin.box.height };
        const label = (
          <span
            aria-hidden={!onSelect}
            style={{ ...getLabelStyle(pin, { x, y }), fontSize: labelSize }}
            className="absolute leading-none font-bold whitespace-nowrap text-stone-900 [text-shadow:0_0_3px_white,0_0_3px_white,0_0_3px_white]"
          >
            {title}
          </span>
        );
        return onSelect ? (
          <button
            key={pin.id}
            type="button"
            data-place={pin.id}
            aria-pressed={pin.id === selectedId}
            onClick={() => onSelect(pin.id)}
            style={style}
            className="absolute rounded-lg"
          >
            {label}
          </button>
        ) : (
          <div key={pin.id} style={style} className="absolute">
            {label}
          </div>
        );
      })}
    </div>
  );
}

/** Dónde va el nombre dentro de su caja: al lado del punto, a su misma altura, o centrado encima o debajo. */
function getLabelStyle({ side, box }: PlacedPin, pin: { x: number; y: number }) {
  const [x, y] = [pin.x - box.x, pin.y - box.y];
  switch (side) {
    case 'right':
      return { left: x + LABEL_GAP, top: y, transform: 'translateY(-50%)' };
    case 'left':
      return { right: box.width - x + LABEL_GAP, top: y, transform: 'translateY(-50%)' };
    case 'bottom':
      return { left: '50%', top: y + LABEL_GAP - 2, transform: 'translateX(-50%)' };
    case 'top':
      return { left: '50%', bottom: box.height - y + LABEL_GAP - 2, transform: 'translateX(-50%)' };
  }
}
