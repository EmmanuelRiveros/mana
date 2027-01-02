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
import { getCurrentRoute, getRouteUnits } from '../src/lib/routes';

const { routes, units } = CONTENT.es;
const [genesis, exodus, joshua, matthew] = routes;
const acts = routes.at(-1)!;
const idsOf = (route: typeof genesis) =>
  getRouteUnits(route, units).flatMap((unit) => unit.lessons.map((lesson) => lesson.id));
const allIds = routes.flatMap(idsOf);

/** Lo que va antes de `u1-l2` en Éxodo. */
const beforePassover = ['u1-l4', 'u1-l1', 'u1-l5'];
/** Lo guardado de «La noche de la Pascua», en Éxodo, con el primer ejercicio fallado y el segundo acertado. */
const halfway: InProgressLesson = {
  routeId: exodus.id,
  lessonId: 'u1-l2',
  exerciseIndex: 2,
  exerciseCount: 4,
  failedIndexes: [0],
};
const target = (
  completedLessonIds: string[],
  last: Partial<LastLesson> = {},
  { content = units, openRouteId = null as string | null } = {},
) => {
  const progress = { ...INITIAL_LAST_LESSON, ...last, completedLessonIds };
  const found = getContinueTarget(
    routes,
    content,
    progress,
    getCurrentRoute(routes, content, openRouteId, progress),
  );
  return found && { routeId: found.route.id, lessonId: found.lesson.id, point: found.point };
};
const fromStart = (route: typeof genesis, lessonId: string) => ({ routeId: route.id, lessonId, point: null });

test('el botón sigue siempre al libro abierto', () => {
  const fresh = { ...INITIAL_LAST_LESSON, completedLessonIds: [] };
  for (const [openRoute, routeId, lessonId] of [
    [genesis, genesis.id, 'g1-l1'],
    [exodus, exodus.id, 'u1-l4'],
  ] as const) {
    const found = getContinueTarget(routes, units, fresh, openRoute)!;
    assert.deepEqual([found.route.id, found.lesson.id, found.point], [routeId, lessonId, null]);
    assert.equal(getContinueKind(found), 'start');
  }
  // Con progreso, también.
  const next = getContinueTarget(routes, units, { ...fresh, completedLessonIds: ['g1-l1'] }, exodus)!;
  assert.equal(next.lesson.id, 'u1-l4');
  assert.equal(getContinueKind(next), 'next');
  const started = { ...fresh, completedLessonIds: beforePassover, inProgressLesson: halfway };
  assert.equal(getContinueKind(getContinueTarget(routes, units, started, exodus)!), 'resume');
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

test('una lección a medias sigue donde se quedó, aunque la última abierta sea de otro libro', () => {
  const point = { exerciseIndex: 2, failedIndexes: [0] };
  const expected = { routeId: exodus.id, lessonId: 'u1-l2', point };
  assert.deepEqual(target(beforePassover, { inProgressLesson: halfway }), expected);
  const last = { lastRouteId: genesis.id, lastLessonId: 'g1-l1', inProgressLesson: halfway };
  assert.deepEqual(target(['g1-l1', ...beforePassover], last), expected);
  assert.equal(getDoneCount(point), 1);
  // Mirando otro libro, el botón es de ese libro. Al volver, sigue la que estaba a medias.
  const at = (openRouteId: string) => target(['g1-l1', ...beforePassover], last, { openRouteId });
  assert.deepEqual(at(genesis.id), fromStart(genesis, 'g1-l2'));
  assert.deepEqual(at(exodus.id), expected);
});

test('la primera lección a medias basta para verlo, sin ninguna completada', () => {
  const inProgressLesson = { ...halfway, routeId: genesis.id, lessonId: 'g1-l1' };
  assert.equal(target([], { lastLessonId: 'g1-l1', inProgressLesson })?.lessonId, 'g1-l1');
});

test('recién terminada una lección, toca la siguiente de su ruta', () => {
  const last = finishLesson({ ...INITIAL_LAST_LESSON, inProgressLesson: halfway }, exodus.id, 'u1-l2');
  assert.deepEqual(last, { lastRouteId: exodus.id, lastLessonId: 'u1-l2', inProgressLesson: null });
  assert.deepEqual(target(['g1-l1', ...beforePassover, 'u1-l2'], last), fromStart(exodus, 'u1-l3'));
  // De una unidad se pasa a la siguiente.
  assert.deepEqual(target([...beforePassover, 'u1-l2', 'u1-l3'], last), fromStart(exodus, 'u2-l1'));
});

test('repasar otra lección no borra la que está a medias', () => {
  const last = finishLesson({ ...INITIAL_LAST_LESSON, inProgressLesson: halfway }, genesis.id, 'g1-l1');
  assert.deepEqual(last.inProgressLesson, halfway);
});

test('con el libro completo, toca el siguiente con lecciones pendientes y, al final, los de antes', () => {
  const last = { lastRouteId: exodus.id, lastLessonId: 'u2-l3' };
  assert.deepEqual(target(idsOf(exodus), last), fromStart(joshua, 'u3-l1'));
  assert.deepEqual(target([...idsOf(exodus), ...idsOf(joshua)], last), fromStart(matthew, 'mt1-l1'));
  const pending = ['g1-l2', 'g1-l4', 'g1-l3'];
  const almostAll = allIds.filter((id) => !pending.includes(id));
  assert.deepEqual(target(almostAll, last), fromStart(genesis, 'g1-l2'));
  // Lo que quedó a medias en otro libro va antes que uno sin empezar.
  const inProgressLesson = { ...halfway, routeId: genesis.id, lessonId: 'g1-l2' };
  assert.equal(
    target(['g1-l1', ...idsOf(exodus)], { ...last, inProgressLesson }, { openRouteId: exodus.id })?.lessonId,
    'g1-l2',
  );
});

test('un progreso anterior, sin última lección, sigue en la ruta de la última completada', () => {
  assert.deepEqual(target(['g1-l1', ...beforePassover, 'u1-l2']), fromStart(exodus, 'u1-l3'));
  // Una ruta que ya no existe tampoco lo rompe.
  assert.deepEqual(target(beforePassover, { lastRouteId: 'otra' }), fromStart(exodus, 'u1-l2'));
});

test('si la lección cambió en una actualización, se abre desde el inicio', () => {
  const changed = structuredClone(units);
  changed
    .flatMap((unit) => unit.lessons)
    .find((lesson) => lesson.id === 'u1-l2')!
    .exercises.pop();
  const last = { lastRouteId: exodus.id, lastLessonId: 'u1-l2', inProgressLesson: halfway };
  assert.deepEqual(target(beforePassover, last, { content: changed }), fromStart(exodus, 'u1-l2'));
});

test('un punto imposible o una lección que ya no toca se descartan', () => {
  const withPoint = (change: Partial<InProgressLesson>, done = beforePassover) =>
    target(
      done,
      { lastRouteId: exodus.id, inProgressLesson: { ...halfway, ...change } },
      { openRouteId: exodus.id },
    );
  assert.deepEqual(withPoint({ exerciseIndex: 5 }), fromStart(exodus, 'u1-l2'));
  assert.deepEqual(withPoint({ failedIndexes: [3] }), fromStart(exodus, 'u1-l2'));
  assert.deepEqual(withPoint({ lessonId: 'ya-no-existe' }), fromStart(exodus, 'u1-l2'));
  assert.deepEqual(withPoint({}, [...beforePassover, 'u1-l2']), fromStart(exodus, 'u1-l3'));
  assert.deepEqual(withPoint({ lessonId: 'u3-l3' }), fromStart(exodus, 'u1-l2'));
});

test('las lecciones que se insertaron en Éxodo no borran nada de lo guardado', () => {
  const done = ['u1-l1', 'u1-l2', 'u1-l3', 'u2-l1'];
  const last = { lastRouteId: exodus.id, lastLessonId: 'u2-l1' };
  // El botón ofrece las nuevas en su orden, sin pedir otra vez las completadas.
  assert.equal(target(done, last)?.lessonId, 'u1-l4');
  assert.equal(target([...done, 'u1-l4'], last)?.lessonId, 'u1-l5');
  assert.equal(target([...done, 'u1-l4', 'u1-l5'], last)?.lessonId, 'u2-l4');
  assert.equal(target([...done, 'u1-l4', 'u1-l5', 'u2-l4'], last)?.lessonId, 'u2-l2');
  // Una lección a medias no se puede seguir hasta completar la nueva que va justo antes.
  assert.equal(target(['u1-l1'], { ...last, inProgressLesson: halfway })?.lessonId, 'u1-l4');
});
