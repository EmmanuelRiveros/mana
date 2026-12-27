import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatCountdown, toDateKey } from '../src/lib/date';
import { migrateProgress } from '../src/lib/migrateProgress';
import {
  completeDailyVerse,
  completeHeartPractice,
  completeLesson,
  getHearts,
  getLessonStatus,
  getNextHeartMs,
  getStreak,
  HEART_RECHARGE_MS,
  INITIAL_PROGRESS,
  isDailyVerseDone,
  loseHeart,
  MAX_HEARTS,
  type Progress,
} from '../src/lib/progress';

const at = (day: number, hour = 12) => new Date(2026, 11, day, hour);
const completeVerse = (progress: Progress, id: string, now: Date) =>
  completeDailyVerse(progress, id, toDateKey(now), now);
const minutesLater = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60_000);

test('la racha sube una vez por día y se pierde al saltarse uno', () => {
  let progress = completeLesson(INITIAL_PROGRESS, 'a', 10, at(1));
  progress = completeLesson(progress, 'b', 10, at(1, 20));
  assert.equal(getStreak(progress, at(1, 23)), 1);
  progress = completeVerse(progress, 'v1', at(2, 0));
  assert.equal(getStreak(progress, at(3)), 2);
  assert.equal(getStreak(progress, at(4)), 0);
  assert.equal(completeLesson(progress, 'c', 10, at(4)).streak, 1);
});

test('la mejor racha se conserva aunque se pierda la actual', () => {
  let progress = INITIAL_PROGRESS;
  for (const day of [1, 2, 3]) progress = completeLesson(progress, `l${day}`, 10, at(day));
  progress = completeLesson(progress, 'l4', 10, at(9));
  assert.equal(progress.streak, 1);
  assert.equal(progress.bestStreak, 3);
});

test('cada versículo del día completado se guarda una sola vez', () => {
  let progress = completeVerse(INITIAL_PROGRESS, 'v1', at(1));
  progress = completeVerse(progress, 'v2', at(2));
  progress = completeVerse(progress, 'v1', at(3));
  assert.deepEqual(progress.completedVerseIds, ['v1', 'v2']);
});

test('repetir una lección no vuelve a dar XP', () => {
  const once = completeLesson(INITIAL_PROGRESS, 'a', 10, at(1));
  const twice = completeLesson(once, 'a', 10, at(2));
  assert.equal(twice.xp, 10);
  assert.deepEqual(twice.completedLessonIds, ['a']);
  assert.equal(twice.streak, 2);
});

test('el versículo del día da XP una sola vez por día', () => {
  const once = completeVerse(INITIAL_PROGRESS, 'v1', at(1));
  assert.equal(completeVerse(once, 'v1', at(1, 20)).xp, 5);
  assert.equal(completeVerse(once, 'v2', at(2)).xp, 10);
});

test('un versículo terminado pasada la medianoche cuenta para su día, no para el nuevo', () => {
  const done = completeDailyVerse(INITIAL_PROGRESS, 'v1', '2026-12-01', at(2, 0));
  assert.equal(done.xp, 5);
  assert.equal(done.lastStudyDate, '2026-12-02');
  assert.equal(isDailyVerseDone(done, at(2, 0)), false);
  assert.equal(completeVerse(done, 'v2', at(2)).xp, 10);
});

test('las vidas bajan hasta 0 y se recuperan de una en una hasta 10', () => {
  let progress = INITIAL_PROGRESS;
  for (let i = 0; i < 12; i++) progress = loseHeart(progress, at(1));
  assert.equal(getHearts(progress, at(1)), 0);
  assert.equal(getHearts(progress, minutesLater(at(1), 29)), 0);
  assert.equal(getHearts(progress, new Date(at(1).getTime() + HEART_RECHARGE_MS)), 1);
  assert.equal(getHearts(progress, at(3)), 10);
});

test('al pasar de un máximo de 5 vidas a 10, a cada quien le faltan las mismas que antes', () => {
  const justNow = at(1).getTime();
  const migrate = (hearts: number) =>
    migrateProgress({ ...INITIAL_PROGRESS, hearts, heartsUpdatedAt: justNow }, 2);
  assert.deepEqual(
    [5, 3, 0].map((hearts) => getHearts(migrate(hearts), at(1))),
    [10, 8, 5],
  );
  // La espera que estaba en marcha sigue igual, y lo guardado ya con 10 no se toca.
  assert.equal(getNextHeartMs(migrate(3), minutesLater(at(1), 10)), 20 * 60_000);
  assert.equal(migrateProgress({ ...INITIAL_PROGRESS, hearts: 3 }, 3).hearts, 3);
});

test('perder una vida no reinicia la espera de la siguiente', () => {
  const first = loseHeart(INITIAL_PROGRESS, at(1));
  const second = loseHeart(first, minutesLater(at(1), 20));
  assert.equal(getHearts(second, minutesLater(at(1), 20)), 8);
  assert.equal(getHearts(second, minutesLater(at(1), 30)), 9);
});

test('cada lección se abre al completar la anterior', () => {
  const status = (id: string, done: string[]) => getLessonStatus(id, ['a', 'b', 'c'], done);
  assert.deepEqual(
    ['a', 'b', 'c'].map((id) => status(id, ['a'])),
    ['completed', 'available', 'locked'],
  );
  assert.equal(status('a', []), 'available');
});

test('la cuenta atrás de la próxima vida coincide con la recarga', () => {
  assert.equal(getNextHeartMs(INITIAL_PROGRESS, at(1)), null);
  const progress = loseHeart(loseHeart(INITIAL_PROGRESS, at(1)), at(1));
  assert.equal(formatCountdown(getNextHeartMs(progress, minutesLater(at(1), 5.8))!), '24:12');
  assert.equal(formatCountdown(getNextHeartMs(progress, minutesLater(at(1), 30))!), '30:00');
  assert.equal(getNextHeartMs(progress, minutesLater(at(1), 60)), null);
});

test('la práctica de recuperación da una vida, cuenta para la racha y no da XP', () => {
  let progress = INITIAL_PROGRESS;
  for (let i = 0; i < MAX_HEARTS; i++) progress = loseHeart(progress, at(1));
  const practiced = completeHeartPractice(progress, minutesLater(at(1), 20));
  assert.equal(getHearts(practiced, minutesLater(at(1), 20)), 1);
  assert.equal(practiced.xp, 0);
  assert.equal(practiced.streak, 1);
  // La recarga que ya estaba en marcha sigue su curso.
  assert.equal(getHearts(practiced, minutesLater(at(1), 30)), 2);
});

test('la práctica de recuperación no pasa de 10 vidas', () => {
  const almostFull = loseHeart(INITIAL_PROGRESS, at(1));
  const full = completeHeartPractice(almostFull, at(1));
  assert.equal(getHearts(full, at(1)), 10);
  // Se recuperó sola durante la práctica: sigue habiendo 10 y la próxima recarga empieza de cero al perder otra.
  const alreadyFull = completeHeartPractice(almostFull, at(2));
  assert.equal(getHearts(alreadyFull, at(2)), 10);
  assert.equal(getNextHeartMs(loseHeart(alreadyFull, at(3)), at(3)), HEART_RECHARGE_MS);
});
