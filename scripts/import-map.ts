/**
 * Descarga los contornos de Natural Earth 1:10m y guarda en src/data/map.json solo lo que usa el mapa de «Explorar»,
 * recortado y simplificado. Ya viene hecho; solo hace falta repetirlo para cambiar las zonas o el detalle:
 * npm run import:map [-- carpeta-con-los-geojson]
 */
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { MapBounds, MapData, MapRegionData } from '../src/types/map';

type Point = [lon: number, lat: number];
interface Feature {
  properties: { name?: string | null };
  geometry: { type: string; coordinates: unknown } | null;
}

const SOURCE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson';
/** Huella de cada archivo revisado. Si no coincide, los contornos han cambiado: míralos antes de actualizarla. */
const FILES = {
  ne_10m_land: '1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416',
  ne_10m_lakes: '2d036f53dedec578001c5c30c2959ee7d4eebc1306900fa4367c49929ec8f2d9',
  ne_10m_rivers_lake_centerlines: 'bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a',
};

/**
 * Solo aguas naturales, por su nombre en Natural Earth: sin canales ni embalses modernos, que no existían entonces.
 * «Lake Centerline» es el cauce de un río dentro de un lago o un embalse: une sus tramos.
 */
const LAKES = ['Dead Sea', 'Sea of Galilee', 'Lake Van', 'Lake Urmia', 'Lake Sevan', 'Lake Tuz'];
const RIVERS = [
  'Jordan',
  'Nile',
  'Rosetta Branch',
  'Damietta Branch',
  'Tigris',
  'Dicle',
  'Euphrates',
  'Al Furat',
  'Firat',
  'Shatt al Arab',
];

/** Lo que abarca cada mapa. `tolerance` es cuánto se puede apartar una línea simplificada de la original, en grados. */
const REGIONS: Record<keyof MapData, { bounds: MapBounds; tolerance: number; decimals: number }> = {
  holy_land: { bounds: { west: 34.1, east: 36.2, south: 31, north: 33.2 }, tolerance: 0.002, decimals: 3 },
  near_east: { bounds: { west: 23, east: 48, south: 26, north: 42 }, tolerance: 0.025, decimals: 2 },
};

async function readFeatures(name: keyof typeof FILES): Promise<Feature[]> {
  let data: Buffer;
  if (process.argv[2]) data = await readFile(join(process.argv[2], `${name}.geojson`));
  else {
    const response = await fetch(`${SOURCE}/${name}.geojson`);
    if (!response.ok) throw new Error(`No se pudo descargar ${name}: HTTP ${response.status}`);
    data = Buffer.from(await response.arrayBuffer());
  }
  const hash = createHash('sha256').update(data).digest('hex');
  if (hash !== FILES[name]) throw new Error(`${name} no es el archivo revisado. Huella recibida: ${hash}`);
  return JSON.parse(data.toString('utf8')).features;
}

/** Los contornos de un polígono (con sus huecos) o los tramos de una línea, uno por elemento. */
function getLines(features: Feature[], names?: string[]): Point[][] {
  return features
    .filter(({ properties, geometry }) => geometry && (!names || names.includes(properties.name ?? '')))
    .flatMap(({ geometry }) => {
      const { type, coordinates } = geometry!;
      if (type === 'LineString') return [coordinates as Point[]];
      if (type === 'MultiPolygon') return (coordinates as Point[][][]).flat();
      return coordinates as Point[][];
    });
}

/** Los 4 bordes del recorte. El margen deja fuera de la vista los lados rectos que crea al cortar. */
function getEdges({ west, east, south, north }: MapBounds) {
  const margin = (east - west) * 0.03;
  return [
    { axis: 0, limit: west - margin, sign: 1 },
    { axis: 0, limit: east + margin, sign: -1 },
    { axis: 1, limit: south - margin, sign: 1 },
    { axis: 1, limit: north + margin, sign: -1 },
  ].map(({ axis, limit, sign }) => ({
    isInside: (point: Point) => (point[axis] - limit) * sign >= 0,
    cross(a: Point, b: Point): Point {
      const ratio = (limit - a[axis]) / (b[axis] - a[axis]);
      return [a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio];
    },
  }));
}

/** Recorta un contorno cerrado (Sutherland-Hodgman). */
function clipRing(ring: Point[], bounds: MapBounds): Point[] {
  let points = ring.slice(0, -1);
  for (const { isInside, cross } of getEdges(bounds)) {
    points = points.flatMap((point, index) => {
      const previous = points.at(index - 1)!;
      const crossing = isInside(point) !== isInside(previous) ? [cross(previous, point)] : [];
      return isInside(point) ? [...crossing, point] : crossing;
    });
  }
  return points.length > 0 ? [...points, points[0]] : [];
}

/** Recorta una línea abierta. Puede quedar en varios trozos. */
function clipLine(line: Point[], bounds: MapBounds): Point[][] {
  let lines = [line];
  for (const { isInside, cross } of getEdges(bounds)) {
    lines = lines.flatMap((points) => {
      const pieces: Point[][] = [];
      let piece: Point[] = [];
      points.forEach((point, index) => {
        const previous = points[index - 1];
        if (previous && isInside(point) !== isInside(previous)) piece.push(cross(previous, point));
        if (isInside(point)) piece.push(point);
        else if (piece.length > 0) {
          pieces.push(piece);
          piece = [];
        }
      });
      return [...pieces, piece].filter(({ length }) => length > 1);
    });
  }
  return lines;
}

/** Quita los puntos que casi no cambian la forma (Douglas-Peucker). */
function simplify(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points;
  const [start, end] = [points[0], points.at(-1)!];
  const [dx, dy] = [end[0] - start[0], end[1] - start[1]];
  const length = Math.hypot(dx, dy);
  let farthest = 0;
  let distance = -1;
  points.slice(1, -1).forEach(([x, y], index) => {
    const away =
      length === 0
        ? Math.hypot(x - start[0], y - start[1])
        : Math.abs(dy * (x - start[0]) - dx * (y - start[1])) / length;
    if (away > distance) [distance, farthest] = [away, index + 1];
  });
  if (distance <= tolerance) return [start, end];
  const before = simplify(points.slice(0, farthest + 1), tolerance);
  return [...before.slice(0, -1), ...simplify(points.slice(farthest), tolerance)];
}

const [land, lakes, rivers] = await Promise.all([
  readFeatures('ne_10m_land'),
  readFeatures('ne_10m_lakes'),
  readFeatures('ne_10m_rivers_lake_centerlines'),
]);

function buildRegion({ bounds, tolerance, decimals }: (typeof REGIONS)['holy_land']): MapRegionData {
  /** Todo seguido, lon y lat por turnos: pesa la mitad que una lista por punto. */
  const pack = (points: Point[]) =>
    simplify(points, tolerance).flatMap((point) => point.map((value) => Number(value.toFixed(decimals))));
  const packRings = (rings: Point[][]) =>
    rings
      .map((ring) => pack(clipRing(ring, bounds)))
      // Menos de 4 puntos (8 números) no encierran nada: es una isla o un lago que a esta escala no se ve.
      .filter(({ length }) => length >= 8);
  return {
    bounds,
    land: packRings(getLines(land)),
    lakes: packRings(getLines(lakes, LAKES)),
    rivers: getLines(rivers, RIVERS).flatMap((line) => clipLine(line, bounds).map(pack)),
  };
}

const map: MapData = {
  holy_land: buildRegion(REGIONS.holy_land),
  near_east: buildRegion(REGIONS.near_east),
};
const json = JSON.stringify(map) + '\n';
await writeFile(new URL('../src/data/map.json', import.meta.url), json);
console.log(`src/data/map.json guardado: ${(json.length / 1000).toFixed(1)} KB.`);
