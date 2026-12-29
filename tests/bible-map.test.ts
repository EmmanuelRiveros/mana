import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTENT, MAP } from '../src/data';
import { LANGUAGES } from '../src/i18n';
import {
  createProjection,
  getDistanceKm,
  getMapHeight,
  getViewAround,
  placePins,
  settleWaters,
  toPath,
  type Box,
} from '../src/lib/bibleMap';
import { getRouteTarget, isPlace } from '../src/lib/glossary';
import { MAP_REGIONS } from '../src/types/map';

const JERICHO = { lat: 31.8711, lon: 35.4439 };
const JERUSALEM = { lat: 31.778, lon: 35.2353 };
const near = (actual: number, expected: number, margin: number) =>
  assert.ok(Math.abs(actual - expected) <= margin, `${actual} no está cerca de ${expected}`);

test('la proyección lleva las esquinas del mapa a las del dibujo', () => {
  for (const region of MAP_REGIONS) {
    const { bounds } = MAP[region];
    const project = createProjection(bounds, 350);
    const northWest = project({ lat: bounds.north, lon: bounds.west });
    const southEast = project({ lat: bounds.south, lon: bounds.east });
    assert.deepEqual(northWest, { x: 0, y: 0 });
    near(southEast.x, 350, 1e-9);
    near(southEast.y, getMapHeight(bounds, 350), 1e-9);
  }
});

test('la proyección no deforma: la distancia en el dibujo es la real a escala', () => {
  const { bounds } = MAP.holy_land;
  const project = createProjection(bounds, 1000);
  const kmPerPixel =
    getDistanceKm({ lat: 32, lon: 35 }, { lat: 33, lon: 35 }) / (getMapHeight(bounds, 1000) / 2.2);
  const [a, b] = [project(JERICHO), project(JERUSALEM)];
  assert.ok(a.x > b.x && a.y < b.y, 'Jericó está al este y algo al norte de Jerusalén');
  near(Math.hypot(a.x - b.x, a.y - b.y) * kmPerPixel, getDistanceKm(JERICHO, JERUSALEM), 0.3);
});

test('mide distancias conocidas', () => {
  near(getDistanceKm(JERICHO, JERUSALEM), 22.3, 0.5);
  assert.equal(getDistanceKm(JERICHO, JERICHO), 0);
});

test('los contornos son los reales: cada punto cae en tierra o en agua donde debe', () => {
  /** Cuántos contornos rodean el punto. Impar es dentro (regla par-impar, la misma del dibujo). */
  const isWithin = (rings: number[][], { lat, lon }: { lat: number; lon: number }) =>
    rings.reduce((inside, ring) => {
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const [x1, y1, x2, y2] = [ring[i], ring[i + 1], ring[j], ring[j + 1]];
        if (y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) inside = !inside;
      }
      return inside;
    }, false);
  const { holy_land: close, near_east: wide } = MAP;
  const deadSea = { lat: 31.55, lon: 35.48 };
  const galilee = { lat: 32.82, lon: 35.59 };
  const mediterranean = { lat: 32.5, lon: 34.4 };
  for (const lake of [deadSea, galilee]) {
    assert.ok(isWithin(close.lakes, lake));
    assert.ok(isWithin(close.land, lake));
  }
  for (const { land } of [close, wide]) assert.ok(!isWithin(land, mediterranean));
  assert.ok(!isWithin(wide.land, { lat: 26.8, lon: 35 }), 'el Mar Rojo');
  assert.ok(isWithin(wide.land, { lat: 35.1, lon: 33.2 }), 'Chipre');
  for (const { coords, mapRegion } of CONTENT.es.glossary.filter(isPlace)) {
    assert.ok(isWithin(MAP[mapRegion].land, coords));
    assert.ok(!isWithin(MAP[mapRegion].lakes, coords));
  }
});

test('un contorno se convierte en un trazo de SVG', () => {
  const project = ({ lat, lon }: { lat: number; lon: number }) => ({ x: lon, y: -lat });
  assert.equal(toPath([1, 2, 3, 4], project, false), 'M1.0 -2.0L3.0 -4.0');
  assert.equal(toPath([1, 2, 3, 4], project, true), 'M1.0 -2.0L3.0 -4.0Z');
});

test('el mini-mapa se centra en el lugar sin salirse del mapa', () => {
  const { bounds } = MAP.holy_land;
  const view = getViewAround([JERICHO, JERUSALEM], bounds, 1.6, 1.75);
  near((view.west + view.east) / 2, 35.3396, 1e-3);
  near((view.south + view.north) / 2, 31.8246, 1e-3);
  near(getMapHeight(view, 350), 200, 0.5);
  const corner = getViewAround([{ lat: bounds.south, lon: bounds.west }], bounds, 1.6, 1.75);
  near(corner.west, bounds.west, 1e-9);
  near(corner.south, bounds.south, 1e-9);
});

test('ningún nombre tapa a otro ni se sale, en ningún idioma ni ancho de pantalla', () => {
  const overlap = (a: Box, b: Box) =>
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  for (const language of LANGUAGES)
    for (const region of MAP_REGIONS)
      for (const width of [280, 350, 408]) {
        const { bounds } = MAP[region];
        const height = getMapHeight(bounds, width);
        const project = createProjection(bounds, width);
        const pins = CONTENT[language].glossary
          .filter(isPlace)
          .filter(({ mapRegion }) => mapRegion === region)
          .map(({ id, title, coords }) => ({
            id,
            ...project(coords),
            labelWidth: title.length * 9,
            labelHeight: 20,
          }));
        const placed = placePins(pins, { width, height }, 44);
        assert.equal(placed.length, pins.length);
        placed.forEach(({ box }, index) => {
          const pin = pins[index];
          assert.ok(box.width >= 44 && box.height >= 44);
          assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height);
          assert.ok(
            pin.x > box.x && pin.x < box.x + box.width && pin.y > box.y && pin.y < box.y + box.height,
          );
          for (const other of placed.slice(index + 1)) assert.ok(!overlap(box, other.box), pin.id);
        });
      }
});

test('si no hay sitio para todos los nombres, ningún lugar desaparece', () => {
  const pins = ['a', 'b', 'c'].map((id) => ({ id, x: 25, y: 25, labelWidth: 40, labelHeight: 20 }));
  assert.deepEqual(
    placePins(pins, { width: 50, height: 50 }, 44).map(({ id }) => id),
    ['a', 'b', 'c'],
  );
});

test('el nombre de un agua se aparta de lo que tapa y, si no cabe, no sale', () => {
  const map = { width: 200, height: 200 };
  const water = { x: 100, y: 100, width: 40, height: 20 };
  assert.deepEqual(settleWaters([water], [], map), [0]);
  assert.deepEqual(settleWaters([water], [{ x: 90, y: 90, width: 40, height: 14 }], map), [5]);
  assert.deepEqual(settleWaters([water], [{ x: 90, y: 116, width: 40, height: 14 }], map), [-5]);
  assert.deepEqual(settleWaters([water], [{ x: 0, y: 0, width: 200, height: 200 }], map), [undefined]);
  // Tampoco se pisan entre sí ni se salen por un lado.
  assert.deepEqual(settleWaters([water, water], [], map), [0, 20]);
  assert.deepEqual(settleWaters([{ ...water, x: 170 }], [], map), [undefined]);
});

test('la ruta de un lugar lleva a otro del glosario', () => {
  const { glossary } = CONTENT.es;
  const find = (id: string) => glossary.find((entry) => entry.id === id)!;
  assert.equal(getRouteTarget(find('jerico'), glossary)?.id, 'jerusalen');
  assert.equal(getRouteTarget(find('egipto'), glossary), undefined);
});
