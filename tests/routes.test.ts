import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkRoutes } from '../scripts/content-rules';
import { CONTENT } from '../src/data';
import { getLessonStatus } from '../src/lib/progress';
import { getCurrentRoute, getRouteUnits } from '../src/lib/routes';

const { routes, units } = CONTENT.es;
const [genesis, exodus, gospels, acts] = routes;
const idsOf = (route: typeof genesis) =>
  getRouteUnits(route, units).flatMap((unit) => unit.lessons.map((lesson) => lesson.id));

test('las lecciones que ya existían conservan su id y su orden', () => {
  const ids = ['u1-l1', 'u1-l2', 'u1-l3', 'u2-l1', 'u2-l2', 'u2-l3', 'u3-l1', 'u3-l2', 'u3-l3'];
  assert.deepEqual(idsOf(exodus), ids);
});

test('la primera lección de cada ruta está abierta sin completar nada', () => {
  for (const route of routes) {
    const statuses = idsOf(route).map((id, _, ids) => getLessonStatus(id, ids, []));
    assert.equal(statuses[0], 'available');
    assert.ok(statuses.slice(1).every((status) => status === 'locked'));
  }
});

test('una ruta nueva no toca lo ya completado y empieza con su primera lección abierta', () => {
  const older = [genesis, exodus, gospels];
  const done = older.flatMap(idsOf);
  const statusesIn = (route: typeof genesis) =>
    idsOf(route).map((id, _, ids) => getLessonStatus(id, ids, done));
  assert.ok(older.every((route) => statusesIn(route).every((status) => status === 'completed')));
  assert.deepEqual(statusesIn(acts), ['available', ...Array(9).fill('locked')]);
  assert.equal(getCurrentRoute(routes, units, null, done).id, gospels.id);
});

test('sin elegir ruta se abre la de la última lección completada', () => {
  const current = (chosenId: string | null, done: string[]) =>
    getCurrentRoute(routes, units, chosenId, done).id;
  assert.equal(current(null, []), genesis.id);
  assert.equal(current(null, ['u1-l1', 'u1-l2']), exodus.id);
  assert.equal(current(null, ['u1-l1', 'g1-l1']), genesis.id);
  assert.equal(current(genesis.id, ['u1-l1']), genesis.id);
  assert.equal(current('una-que-ya-no-existe', ['u1-l1']), exodus.id);
  assert.equal(current(null, ['una-que-ya-no-existe']), genesis.id);
});

test('detecta rutas mal repartidas', () => {
  const errorsWith = (change: (copy: typeof routes) => void) => {
    const copy = structuredClone(routes);
    change(copy);
    return checkRoutes(copy, units).join('\n');
  };
  assert.equal(
    errorsWith(() => {}),
    '',
  );
  assert.match(
    errorsWith((r) => r[0].unitIds.pop()),
    /cada unidad debe estar en una ruta/,
  );
  assert.match(
    errorsWith((r) => r[0].unitIds.push('u1')),
    /solo en una/,
  );
  assert.match(
    errorsWith((r) => r.reverse()),
    /no van en el orden/,
  );
  assert.match(
    errorsWith((r) => (r[1].id = r[0].id)),
    /ids repetidos/,
  );
  assert.match(
    errorsWith((r) => (r[0].title = ' ')),
    /falta el título/,
  );
});
