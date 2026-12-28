import type { Coords, MapBounds } from '../types/map';

export interface Point {
  x: number;
  y: number;
}
export interface Box extends Point {
  width: number;
  height: number;
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/**
 * Cuánto mide un grado de longitud respecto de uno de latitud, en el centro de una zona. Es menos cuanto más lejos del
 * ecuador (proyección equirrectangular).
 */
const lonScale = ({ south, north }: MapBounds) => Math.cos(toRadians((south + north) / 2));

/** El alto de una zona dibujada a un ancho, sin deformarla. */
export const getMapHeight = (bounds: MapBounds, width: number) =>
  (width * (bounds.north - bounds.south)) / ((bounds.east - bounds.west) * lonScale(bounds));

/** Convierte coordenadas en píxeles, para una zona dibujada a un ancho. La esquina noroeste es (0, 0). */
export function createProjection(bounds: MapBounds, width: number) {
  const pixelsPerLon = width / (bounds.east - bounds.west);
  const pixelsPerLat = pixelsPerLon / lonScale(bounds);
  return ({ lat, lon }: Coords): Point => ({
    x: (lon - bounds.west) * pixelsPerLon,
    y: (bounds.north - lat) * pixelsPerLat,
  });
}

/** Una lista seguida de lon, lat, lon, lat… como el atributo `d` de un <path>. */
export function toPath(line: number[], project: (coords: Coords) => Point, isClosed: boolean): string {
  let path = '';
  for (let index = 0; index < line.length; index += 2) {
    const { x, y } = project({ lon: line[index], lat: line[index + 1] });
    path += `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return isClosed ? `${path}Z` : path;
}

/**
 * El recorte de un mini-mapa: `lonSpan` grados de ancho, con los puntos en el centro y las proporciones pedidas
 * (`aspect` es ancho entre alto). No se sale de `limits`: cerca de un borde, los puntos quedan descentrados.
 */
export function getViewAround(
  points: Coords[],
  limits: MapBounds,
  lonSpan: number,
  aspect: number,
): MapBounds {
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
  const clamp = (center: number, span: number, low: number, high: number) =>
    span >= high - low ? (low + high) / 2 : Math.max(low + span / 2, Math.min(center, high - span / 2));
  const centerLat = middle(points.map(({ lat }) => lat));
  const latSpan = (lonSpan * Math.cos(toRadians(centerLat))) / aspect;
  const lon = clamp(middle(points.map(({ lon }) => lon)), lonSpan, limits.west, limits.east);
  const lat = clamp(centerLat, latSpan, limits.south, limits.north);
  return {
    west: lon - lonSpan / 2,
    east: lon + lonSpan / 2,
    south: lat - latSpan / 2,
    north: lat + latSpan / 2,
  };
}

/** Distancia en línea recta entre dos puntos de la Tierra, en kilómetros (fórmula del haversine). */
export function getDistanceKm(a: Coords, b: Coords): number {
  const half = (from: number, to: number) => Math.sin(toRadians(to - from) / 2) ** 2;
  const chord =
    half(a.lat, b.lat) + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * half(a.lon, b.lon);
  return 2 * 6371 * Math.asin(Math.sqrt(chord));
}

/** Un punto del mapa y lo que mide su nombre escrito. */
export interface Pin extends Point {
  id: string;
  labelWidth: number;
}
export interface PlacedPin {
  id: string;
  /** Lo que se puede tocar: contiene el punto y su nombre, y no pisa a los demás. */
  box: Box;
  /** Lo que ocupa el nombre, con algo de aire alrededor. */
  label: Box;
  /** De qué lado del punto va el nombre. */
  side: 'left' | 'right' | 'top' | 'bottom';
}

/** Lo que sobresale la caja por el lado del punto que no lleva nombre. */
const PIN_MARGIN = 6;
/** Del centro del punto al nombre. */
export const LABEL_GAP = 13;
/** Alto del nombre más el aire que lo separa de los demás. */
const LINE_HEIGHT = 20;

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Los sitios posibles del nombre de un punto, del más natural al más forzado. */
function getPlacements({ id, x, y, labelWidth }: Pin, minSize: number): PlacedPin[] {
  const width = Math.max(minSize, PIN_MARGIN + LABEL_GAP + labelWidth + 4);
  const height = Math.max(minSize, LINE_HEIGHT);
  const wide = Math.max(minSize, labelWidth + 8);
  const tall = Math.max(minSize, PIN_MARGIN + LABEL_GAP + LINE_HEIGHT);
  const slack = (size: number) => [0.5, 0.35, 0.65].map((part) => size * part);
  const beside = slack(height)
    .concat(PIN_MARGIN, height - PIN_MARGIN)
    .flatMap((above): PlacedPin[] => [
      {
        id,
        side: 'right',
        box: { x: x - PIN_MARGIN, y: y - above, width, height },
        label: { x: x + LABEL_GAP, y: y - LINE_HEIGHT / 2, width: labelWidth, height: LINE_HEIGHT },
      },
      {
        id,
        side: 'left',
        box: { x: x + PIN_MARGIN - width, y: y - above, width, height },
        label: {
          x: x - LABEL_GAP - labelWidth,
          y: y - LINE_HEIGHT / 2,
          width: labelWidth,
          height: LINE_HEIGHT,
        },
      },
    ]);
  const stacked = slack(wide)
    .concat(PIN_MARGIN, wide - PIN_MARGIN)
    .flatMap((before): PlacedPin[] => [
      {
        id,
        side: 'bottom',
        box: { x: x - before, y: y - PIN_MARGIN, width: wide, height: tall },
        label: {
          x: x - before + (wide - labelWidth) / 2,
          y: y + LABEL_GAP - 4,
          width: labelWidth,
          height: LINE_HEIGHT,
        },
      },
      {
        id,
        side: 'top',
        box: { x: x - before, y: y + PIN_MARGIN - tall, width: wide, height: tall },
        label: {
          x: x - before + (wide - labelWidth) / 2,
          y: y - LABEL_GAP + 4 - LINE_HEIGHT,
          width: labelWidth,
          height: LINE_HEIGHT,
        },
      },
    ]);
  return [...beside, ...stacked];
}

/**
 * Reparte los nombres para que ninguno tape a otro, ni a los puntos vecinos, ni se salga del mapa. Prueba los sitios
 * en orden y vuelve atrás si un punto se queda sin el suyo. `obstacles` son los nombres de las aguas: se respetan si se
 * puede. `minSize` es el lado mínimo de lo que se toca.
 */
export function placePins(
  pins: Pin[],
  map: { width: number; height: number },
  minSize: number,
  obstacles: Box[] = [],
): PlacedPin[] {
  const options = pins.map((pin) => {
    const others = pins
      .filter((other) => other !== pin)
      .map(({ x, y }) => ({ x: x - 5, y: y - 5, width: 10, height: 10 }));
    return getPlacements(pin, minSize).filter(
      ({ box }) =>
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= map.width &&
        box.y + box.height <= map.height &&
        ![...others, ...obstacles].some((other) => overlaps(box, other)),
    );
  });
  function place(index: number, placed: PlacedPin[]): PlacedPin[] | undefined {
    if (index === pins.length) return placed;
    for (const option of options[index]) {
      if (placed.some(({ box, label }) => overlaps(box, option.box) || overlaps(label, option.label)))
        continue;
      const result = place(index + 1, [...placed, option]);
      if (result) return result;
    }
  }
  const result = place(0, []);
  if (result) return result;
  if (obstacles.length > 0) return placePins(pins, map, minSize);
  // Sin sitio para todos: mejor encimados que ausentes.
  return pins.map((pin) => getPlacements(pin, minSize)[0]);
}
