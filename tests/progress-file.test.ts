import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INITIAL_LAST_LESSON, type LastLesson } from '../src/lib/continueLesson';
import { PROGRESS_VERSION } from '../src/lib/migrateProgress';
import { INITIAL_PROGRESS, type Progress } from '../src/lib/progress';
import { getExportFileName, parseProgressFile, serializeProgress } from '../src/lib/progressFile';
import { MAX_NAME_LENGTH, type Profile } from '../src/types/profile';

const NOW = new Date(2026, 11, 27, 23, 30);
const LAST_LESSON: LastLesson = {
  lastRouteId: 'genesis',
  lastLessonId: 'g1-l3',
  inProgressLesson: {
    routeId: 'genesis',
    lessonId: 'g1-l3',
    exerciseIndex: 3,
    exerciseCount: 4,
    failedIndexes: [1],
  },
};
/** Como se guardaba antes de «Continuar». */
const OLD_STATE: Progress & Profile = {
  xp: 45,
  streak: 3,
  bestStreak: 5,
  lastStudyDate: '2026-12-27',
  hearts: 2,
  heartsUpdatedAt: NOW.getTime() - 60_000,
  completedLessonIds: ['g1-l1', 'g1-l2'],
  lastDailyVerseDate: '2026-12-26',
  completedVerseIds: ['dv-salmo-23-1'],
  name: 'Noemí',
  avatarId: 'fish',
};
const STATE = { ...OLD_STATE, ...LAST_LESSON };
/** Como la guardaba la versión 1: sin mejor racha ni versículos completados. */
const {
  bestStreak: _best,
  completedVerseIds: _verses,
  name: _name,
  avatarId: _avatar,
  ...STATE_V1
} = OLD_STATE;

const file = (progress: unknown, extra: object = {}) =>
  JSON.stringify({ app: 'mana', version: PROGRESS_VERSION, progress, ...extra });
const errorOf = (text: string) => {
  const result = parseProgressFile(text, NOW);
  return result.ok ? null : result.error;
};
function read(text: string) {
  const result = parseProgressFile(text, NOW);
  assert.ok(result.ok);
  return result;
}

test('el archivo lleva la fecha local en el nombre y solo datos, sin acciones de la tienda', () => {
  assert.equal(getExportFileName(NOW), 'mana-progreso-2026-12-27.json');
  const store = { ...STATE, resetProgress: () => {}, otro: 'dato' };
  assert.deepEqual(JSON.parse(serializeProgress(store, NOW)), {
    app: 'mana',
    version: PROGRESS_VERSION,
    exportedAt: NOW.toISOString(),
    progress: STATE,
  });
});

test('lo exportado se importa igual', () => {
  const result = read(serializeProgress(STATE, NOW));
  assert.deepEqual(result.progress, STATE);
  assert.deepEqual(result.exportedAt, NOW);
  const { name, avatarId, ...empty } = read(
    serializeProgress({ ...INITIAL_PROGRESS, ...INITIAL_LAST_LESSON, name: '', avatarId: 'sun' }, NOW),
  ).progress;
  assert.deepEqual(empty, { ...INITIAL_PROGRESS, ...INITIAL_LAST_LESSON });
  assert.deepEqual([name, avatarId], ['', 'sun']);
});

test('una copia de la versión 1 se pone al día sin perder nada', () => {
  const { progress } = read(file(STATE_V1, { version: 1 }));
  assert.deepEqual(progress, {
    ...STATE_V1,
    ...INITIAL_LAST_LESSON,
    // Le faltaban 3 de 5 vidas y le siguen faltando 3, ahora de 10.
    hearts: 7,
    bestStreak: 3,
    completedVerseIds: progress.completedVerseIds,
  });
  assert.equal(progress.completedVerseIds.length, 1);
  assert.match(progress.completedVerseIds[0], /^dv-/);
  // Sin nombre ni avatar en la copia, no hay nada con que reemplazar los actuales.
  assert.ok(!('name' in progress) && !('avatarId' in progress));
  assert.deepEqual(
    read(file({ ...STATE_V1, lastDailyVerseDate: null }, { version: 1 })).progress.completedVerseIds,
    [],
  );
});

test('un archivo que no es de Maná se distingue de uno dañado', () => {
  for (const text of ['{}', '[]', 'null', '"mana"', '{"app":"otra","version":2,"progress":{}}'])
    assert.equal(errorOf(text), 'not_mana', text);
  const whole = serializeProgress(STATE, NOW);
  for (const text of ['', 'hola', whole.slice(0, -20)]) assert.equal(errorOf(text), 'damaged', text);
});

test('una copia de una versión futura pide actualizar, y una versión imposible está dañada', () => {
  assert.equal(errorOf(file(STATE, { version: PROGRESS_VERSION + 1 })), 'newer_version');
  for (const version of [0, -1, 1.5, '2', null]) assert.equal(errorOf(file(STATE, { version })), 'damaged');
});

test('cualquier dato que falte o tenga otro tipo invalida la copia', () => {
  const wrong: Record<string, unknown[]> = {
    xp: [-5, 1.5, '45', null],
    streak: [-1, '3'],
    bestStreak: [null, '5'],
    lastStudyDate: ['ayer', '2026-02-31', '2026-13-01', 20261227],
    hearts: [11, -1, '2'],
    heartsUpdatedAt: [-1, 'hoy', null],
    completedLessonIds: ['g1-l1', [1], [''], null, {}],
    lastDailyVerseDate: ['2026-1-1', 5],
    completedVerseIds: [[null], 'dv'],
    name: [7, null],
    avatarId: ['dragon', 1],
  };
  for (const [key, values] of Object.entries(wrong))
    for (const value of values)
      assert.equal(errorOf(file({ ...STATE, [key]: value })), 'damaged', `${key}: ${JSON.stringify(value)}`);
  for (const key of Object.keys(INITIAL_PROGRESS))
    assert.equal(errorOf(file({ ...STATE, [key]: undefined })), 'damaged', `sin ${key}`);
  for (const progress of [null, [], 'x', undefined]) assert.equal(errorOf(file(progress)), 'damaged');
  // En la versión 1 se comprueba antes de migrar: una fecha que no es texto haría fallar la conversión.
  assert.equal(errorOf(file({ ...STATE_V1, lastDailyVerseDate: 5 }, { version: 1 })), 'damaged');
});

test('lo importado se deja coherente y no trae nada de más', () => {
  const { progress, exportedAt } = read(
    '\uFEFF' +
      file(
        {
          ...STATE,
          bestStreak: 1,
          heartsUpdatedAt: NOW.getTime() + 1e9,
          completedLessonIds: ['a', 'a', 'b'],
          name: ` ${'n'.repeat(40)}`,
          completeLesson: 'no es una función',
        },
        { exportedAt: 'nunca' },
      ),
  );
  assert.equal(progress.bestStreak, 3);
  assert.equal(progress.heartsUpdatedAt, NOW.getTime());
  assert.deepEqual(progress.completedLessonIds, ['a', 'b']);
  assert.equal(progress.name, 'n'.repeat(MAX_NAME_LENGTH));
  assert.ok(!('completeLesson' in progress));
  assert.equal(exportedAt, null);
});

test('la última lección es opcional: si falta o no sirve, el resto de la copia se recupera igual', () => {
  assert.deepEqual(read(file(OLD_STATE)).progress, { ...OLD_STATE, ...INITIAL_LAST_LESSON });
  const inProgress = LAST_LESSON.inProgressLesson!;
  const { exerciseCount: _count, ...incomplete } = inProgress;
  for (const inProgressLesson of [
    'g1-l3',
    [],
    incomplete,
    { ...inProgress, lessonId: '' },
    { ...inProgress, exerciseIndex: -1 },
    { ...inProgress, exerciseIndex: 1.5 },
    { ...inProgress, exerciseIndex: 5 },
    { ...inProgress, failedIndexes: null },
    { ...inProgress, failedIndexes: ['1'] },
    { ...inProgress, failedIndexes: [3] },
    { ...inProgress, failedIndexes: [1, 1] },
  ])
    assert.deepEqual(
      read(file({ ...STATE, lastRouteId: 7, inProgressLesson })).progress,
      { ...STATE, lastRouteId: null, inProgressLesson: null },
      JSON.stringify(inProgressLesson),
    );
});

test('una copia de cuando una ruta tenía varios libros se importa con la ruta del suyo', () => {
  const inProgressLesson = { ...LAST_LESSON.inProgressLesson!, routeId: 'exodus', lessonId: 'u3-l2' };
  const old = {
    ...STATE,
    completedLessonIds: ['e1-l1', 'u3-l1'],
    lastRouteId: 'gospels',
    lastLessonId: 'e1-l1',
    inProgressLesson,
  };
  assert.deepEqual(read(file(old)).progress, {
    ...old,
    lastRouteId: 'luke',
    inProgressLesson: { ...inProgressLesson, routeId: 'joshua' },
  });
});
