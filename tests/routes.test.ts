import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkRoutes } from '../scripts/content-rules';
import { CONTENT } from '../src/data';
import { getLessonStatus } from '../src/lib/progress';
import { INITIAL_LAST_LESSON, type LastLesson } from '../src/lib/continueLesson';
import {
  findLessonRoute,
  getCurrentRoute,
  getRouteUnits,
  migrateChosenRoute,
  updateLessonRoutes,
} from '../src/lib/routes';

const { routes, units } = CONTENT.es;
const [genesis, exodus] = routes;
const idsOf = (route: typeof genesis) =>
  getRouteUnits(route, units).flatMap((unit) => unit.lessons.map((lesson) => lesson.id));

/** Las lecciones publicadas cuando Éxodo incluía Josué y los cuatro Evangelios eran una sola ruta. */
const BEFORE_BOOKS: Record<string, string[]> = {
  exodus: ['u1-l1', 'u1-l2', 'u1-l3', 'u2-l1', 'u2-l2', 'u2-l3', 'u3-l1', 'u3-l2', 'u3-l3'],
  gospels: ['e1-l1', 'e1-l2', 'e1-l3', 'e2-l1', 'e2-l2', 'e2-l3', 'e3-l1', 'e3-l2', 'e3-l3'],
};
const progressOf = (completedLessonIds: string[], last: Partial<LastLesson> = {}) => ({
  ...INITIAL_LAST_LESSON,
  ...last,
  completedLessonIds,
});

test('cada libro tiene su ruta, y las lecciones que ya existían conservan su id y su orden', () => {
  const lessonsIn = (id: string) => idsOf(routes.find((route) => route.id === id)!);
  const published: Record<string, string[]> = {
    exodus: ['u1-l1', 'u1-l2', 'u1-l3', 'u2-l1', 'u2-l2', 'u2-l3'],
    joshua: ['u3-l1', 'u3-l2', 'u3-l3'],
    matthew: ['e1-l3', 'e2-l1', 'e2-l3', 'e3-l3'],
    mark: ['e1-l2'],
    luke: ['e1-l1', 'e2-l2', 'e3-l1', 'e3-l2'],
  };
  // Un libro puede ganar lecciones, pero las de antes siguen en él y en el mismo orden.
  for (const [id, ids] of Object.entries(published))
    assert.deepEqual(
      lessonsIn(id).filter((lessonId) => ids.includes(lessonId)),
      ids,
    );
});

/** Las que se insertaron después de dividir las rutas. Hay que completarlas para abrir la que va justo después. */
const INSERTED = [
  ...['u1-l4', 'u1-l5', 'u2-l4'],
  ...['mt1-l1', 'mt1-l2', 'mt2-l1', 'mt2-l2', 'mt2-l3'],
  ...['lk1-l1', 'lk1-l2', 'lk2-l1', 'lk2-l2', 'lk2-l3'],
];

test('en cualquier punto de una ruta que se dividió, solo las lecciones insertadas pueden cerrar el paso', () => {
  for (const ids of Object.values(BEFORE_BOOKS)) {
    for (let count = 0; count < ids.length; count++) {
      const done = ids.slice(0, count);
      const route = findLessonRoute(routes, units, ids[count])!;
      const inRoute = idsOf(route);
      // Las insertadas que van justo antes están abiertas una tras otra, así que nadie se queda sin salida.
      const before = inRoute.slice(0, inRoute.indexOf(ids[count]));
      const pending = before.slice(before.findLastIndex((id) => !INSERTED.includes(id)) + 1);
      for (const [index, next] of [...pending, ids[count]].entries())
        assert.equal(
          getLessonStatus(next, inRoute, [...done, ...pending.slice(0, index)]),
          'available',
          next,
        );
      for (const id of done)
        assert.equal(getLessonStatus(id, idsOf(findLessonRoute(routes, units, id)!), done), 'completed', id);
    }
  }
});

test('una ruta elegida que se dividió lleva al libro que se estaba usando', () => {
  const migrate = (chosenId: string | null, done: string[], last?: Partial<LastLesson>) =>
    migrateChosenRoute(routes, units, chosenId, progressOf(done, last));
  // Sin haberla empezado, al primero de sus libros.
  assert.equal(migrate('exodus', []), 'exodus');
  assert.equal(migrate('gospels', ['g1-l1']), 'matthew');
  assert.equal(migrate('exodus', ['u1-l1']), 'exodus');
  assert.equal(migrate('exodus', BEFORE_BOOKS.exodus.slice(0, 7)), 'joshua');
  assert.equal(migrate('gospels', ['e1-l1']), 'luke');
  assert.equal(migrate('gospels', ['e1-l1', 'e1-l2']), 'mark');
  // Cuenta lo último que se usó, aunque después se completara otra cosa en otro libro.
  assert.equal(migrate('exodus', ['u3-l1', 'g1-l1']), 'joshua');
  assert.equal(migrate('gospels', ['e1-l1', 'e1-l2'], { lastLessonId: 'e1-l3' }), 'matthew');
  // Las que ya eran de un libro, y no haber elegido ninguna, no cambian.
  for (const id of ['genesis', 'acts', null]) assert.equal(migrate(id, ['u3-l1']), id);
});

test('la ruta guardada con la última lección se corrige por la lección', () => {
  const inProgressLesson = {
    routeId: 'gospels',
    lessonId: 'e2-l2',
    exerciseIndex: 1,
    exerciseCount: 4,
    failedIndexes: [0],
  };
  const old = { lastRouteId: 'exodus', lastLessonId: 'u3-l1', inProgressLesson, xp: 5 };
  const updated = updateLessonRoutes(routes, units, old);
  assert.deepEqual(updated, {
    ...old,
    lastRouteId: 'joshua',
    inProgressLesson: { ...inProgressLesson, routeId: 'luke' },
  });
  assert.deepEqual(updateLessonRoutes(routes, units, updated), updated);
  // Lo que no se conoce o no está se deja como estaba.
  assert.deepEqual(updateLessonRoutes(routes, units, INITIAL_LAST_LESSON), INITIAL_LAST_LESSON);
  assert.deepEqual(updateLessonRoutes(routes, units, {}), {});
  const unknown = { ...INITIAL_LAST_LESSON, lastRouteId: 'otra', lastLessonId: 'z1-l1' };
  assert.deepEqual(updateLessonRoutes(routes, units, unknown), unknown);
});

test('la primera lección de cada ruta está abierta sin completar nada', () => {
  for (const route of routes) {
    const statuses = idsOf(route).map((id, _, ids) => getLessonStatus(id, ids, []));
    assert.equal(statuses[0], 'available');
    assert.ok(statuses.slice(1).every((status) => status === 'locked'));
  }
});

test('una ruta nueva no toca lo ya completado y empieza con su primera lección abierta', () => {
  const older = routes.slice(0, -1);
  const newest = routes.at(-1)!;
  const done = older.flatMap(idsOf);
  const statusesIn = (route: typeof genesis) =>
    idsOf(route).map((id, _, ids) => getLessonStatus(id, ids, done));
  assert.ok(older.every((route) => statusesIn(route).every((status) => status === 'completed')));
  assert.deepEqual(statusesIn(newest), ['available', ...Array(idsOf(newest).length - 1).fill('locked')]);
  assert.equal(getCurrentRoute(routes, units, null, progressOf(done)).id, older.at(-1)!.id);
});

test('sin elegir ruta se abre la de la última lección completada', () => {
  const current = (chosenId: string | null, done: string[]) =>
    getCurrentRoute(routes, units, chosenId, progressOf(done)).id;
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
    return checkRoutes(copy, units, 'es').join('\n');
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
  // Josué dentro de Éxodo, como antes de «1 ruta = 1 libro».
  const mixed = errorsWith((r) => {
    r[1].unitIds.push('u3');
    r.splice(2, 1);
  });
  assert.match(mixed, /u3-l1: está en la ruta «exodus», pero su versículo es Josué 2:11/);
  assert.match(
    errorsWith((r) => (r[1].book = 'GEN')),
    /dos rutas del mismo libro/,
  );
  assert.match(
    errorsWith((r) => (r[0].book = 'XXX')),
    /no existe el libro/,
  );
  assert.match(
    errorsWith((r) => (r[0].testament = 'otro' as 'old')),
    /no existe el testamento/,
  );
  assert.match(
    errorsWith((r) => (r[0].testament = 'new')),
    /el Antiguo Testamento va antes/,
  );
  assert.match(
    errorsWith((r) => (r[0].unitIds = [])),
    /genesis: no tiene lecciones/,
  );
});
