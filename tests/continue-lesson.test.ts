import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTENT } from '../src/data';
import {
  finishLesson,
  getContinueKind,
  getContinueTarget,
  getDoneCount,
  hasStarted,
  INITIAL_LAST_LESSON,
  type InProgressLesson,
  type LastLesson,
} from '../src/lib/continueLesson';
import { getRouteUnits } from '../src/lib/routes';

const { routes, units } = CONTENT.es;
const [genesis, exodus, gospels, acts] = routes;
const idsOf = (route: typeof genesis) =>
  getRouteUnits(route, units).flatMap((unit) => unit.lessons.map((lesson) => lesson.id));
const allIds = routes.flatMap(idsOf);

/** Lo guardado de la segunda lección del Éxodo, con el primer ejercicio fallado y el segundo acertado. */
const halfway: InProgressLesson = {
  routeId: exodus.id,
  lessonId: 'u1-l2',
  exerciseIndex: 2,
  exerciseCount: 4,
  failedIndexes: [0],
};
const target = (completedLessonIds: string[], last: Partial<LastLesson> = {}, content = units) => {
  const found = getContinueTarget(routes, content, { ...INITIAL_LAST_LESSON, ...last, completedLessonIds });
  return found && { routeId: found.route.id, lessonId: found.lesson.id, point: found.point };
};
const fromStart = (route: typeof genesis, lessonId: string) => ({ routeId: route.id, lessonId, point: null });

test('una persona nueva empieza por la primera lección de la ruta que tiene abierta', () => {
  const fresh = { ...INITIAL_LAST_LESSON, completedLessonIds: [] };
  for (const [openRouteId, routeId, lessonId] of [
    [null, genesis.id, 'g1-l1'],
    [exodus.id, exodus.id, 'u1-l1'],
  ] as const) {
    const found = getContinueTarget(routes, units, fresh, openRouteId)!;
    assert.deepEqual([found.route.id, found.lesson.id, found.point], [routeId, lessonId, null]);
    assert.equal(getContinueKind(found), 'start');
  }
  // Después, la ruta que se mira no cambia a dónde lleva.
  const next = getContinueTarget(routes, units, { ...fresh, completedLessonIds: ['g1-l1'] }, exodus.id)!;
  assert.equal(next.lesson.id, 'g1-l2');
  assert.equal(getContinueKind(next), 'next');
  const started = { ...fresh, completedLessonIds: ['u1-l1'], inProgressLesson: halfway };
  assert.equal(getContinueKind(getContinueTarget(routes, units, started)!), 'resume');
});

test('la guía rápida solo sale sola a quien no ha hecho nada', () => {
  const fresh = { ...INITIAL_LAST_LESSON, completedLessonIds: [], lastStudyDate: null };
  assert.equal(hasStarted(fresh), false);
  assert.equal(hasStarted({ ...fresh, completedLessonIds: ['u1-l1'] }), true);
  assert.equal(hasStarted({ ...fresh, lastLessonId: 'g1-l1' }), true);
  assert.equal(hasStarted({ ...fresh, inProgressLesson: halfway }), true);
  assert.equal(hasStarted({ ...fresh, lastStudyDate: '2026-12-22' }), true);
});

test('quien ya completó todo no ve el botón', () => {
  assert.equal(target(allIds, { lastRouteId: acts.id, lastLessonId: 'h2-l3' }), null);
});

test('una lección a medias sigue donde se quedó, aunque la última abierta sea de otra ruta', () => {
  const point = { exerciseIndex: 2, failedIndexes: [0] };
  const expected = { routeId: exodus.id, lessonId: 'u1-l2', point };
  assert.deepEqual(target(['u1-l1'], { inProgressLesson: halfway }), expected);
  const last = { lastRouteId: genesis.id, lastLessonId: 'g1-l1', inProgressLesson: halfway };
  assert.deepEqual(target(['g1-l1', 'u1-l1'], last), expected);
  assert.equal(getDoneCount(point), 1);
});

test('la primera lección a medias basta para verlo, sin ninguna completada', () => {
  const inProgressLesson = { ...halfway, routeId: genesis.id, lessonId: 'g1-l1' };
  assert.equal(target([], { lastLessonId: 'g1-l1', inProgressLesson })?.lessonId, 'g1-l1');
});

test('recién terminada una lección, toca la siguiente de su ruta', () => {
  const last = finishLesson({ ...INITIAL_LAST_LESSON, inProgressLesson: halfway }, exodus.id, 'u1-l2');
  assert.deepEqual(last, { lastRouteId: exodus.id, lastLessonId: 'u1-l2', inProgressLesson: null });
  assert.deepEqual(target(['g1-l1', 'u1-l1', 'u1-l2'], last), fromStart(exodus, 'u1-l3'));
  // De una unidad se pasa a la siguiente.
  assert.deepEqual(target(['u1-l1', 'u1-l2', 'u1-l3'], last), fromStart(exodus, 'u2-l1'));
});

test('repasar otra lección no borra la que está a medias', () => {
  const last = finishLesson({ ...INITIAL_LAST_LESSON, inProgressLesson: halfway }, genesis.id, 'g1-l1');
  assert.deepEqual(last.inProgressLesson, halfway);
});

test('con la ruta completa, toca la primera pendiente de las demás', () => {
  const last = { lastRouteId: exodus.id, lastLessonId: 'u3-l3' };
  assert.deepEqual(target(idsOf(exodus), last), fromStart(genesis, 'g1-l1'));
  assert.deepEqual(target([...idsOf(genesis), ...idsOf(exodus)], last), fromStart(gospels, 'e1-l1'));
  assert.deepEqual(target(['g1-l1', ...idsOf(exodus)], last), fromStart(genesis, 'g1-l2'));
});

test('un progreso anterior, sin última lección, sigue en la ruta de la última completada', () => {
  assert.deepEqual(target(['g1-l1', 'u1-l1', 'u1-l2']), fromStart(exodus, 'u1-l3'));
  // Una ruta que ya no existe tampoco lo rompe.
  assert.deepEqual(target(['u1-l1'], { lastRouteId: 'otra' }), fromStart(exodus, 'u1-l2'));
});

test('si la lección cambió en una actualización, se abre desde el inicio', () => {
  const changed = structuredClone(units);
  changed
    .flatMap((unit) => unit.lessons)
    .find((lesson) => lesson.id === 'u1-l2')!
    .exercises.pop();
  const last = { lastRouteId: exodus.id, lastLessonId: 'u1-l2', inProgressLesson: halfway };
  assert.deepEqual(target(['u1-l1'], last, changed), fromStart(exodus, 'u1-l2'));
});

test('un punto imposible o una lección que ya no toca se descartan', () => {
  const withPoint = (change: Partial<InProgressLesson>, done = ['u1-l1']) =>
    target(done, { lastRouteId: exodus.id, inProgressLesson: { ...halfway, ...change } });
  assert.deepEqual(withPoint({ exerciseIndex: 5 }), fromStart(exodus, 'u1-l2'));
  assert.deepEqual(withPoint({ failedIndexes: [3] }), fromStart(exodus, 'u1-l2'));
  assert.deepEqual(withPoint({ lessonId: 'ya-no-existe' }), fromStart(exodus, 'u1-l2'));
  assert.deepEqual(withPoint({}, ['u1-l1', 'u1-l2']), fromStart(exodus, 'u1-l3'));
  assert.deepEqual(withPoint({ lessonId: 'u3-l3' }), fromStart(exodus, 'u1-l2'));
});
