import type { DailyVerse, Exercise, Lesson, Unit } from '../types/lesson';
import type { Progress } from './progress';

export const HEART_PRACTICE_SIZE = 3;

function shuffle<T>(list: T[], random: () => number): T[] {
  const result = [...list];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

/**
 * Ejercicios al azar de lo que ya se completó, sin repetir. Si no alcanzan, porque no hay nada completado o solo un
 * versículo del día, los que faltan salen de `firstLesson`, la primera lección de la ruta abierta.
 */
export function pickHeartPractice(
  units: Unit[],
  dailyVerses: DailyVerse[],
  progress: Pick<Progress, 'completedLessonIds' | 'completedVerseIds'>,
  firstLesson: Lesson,
  random: () => number = Math.random,
): Exercise[] {
  const completed = [
    ...units
      .flatMap((unit) => unit.lessons)
      .filter((lesson) => progress.completedLessonIds.includes(lesson.id)),
    ...dailyVerses.filter((verse) => progress.completedVerseIds.includes(verse.id)),
  ].flatMap((item) => item.exercises);
  const picked = shuffle(completed, random).slice(0, HEART_PRACTICE_SIZE);
  if (picked.length === HEART_PRACTICE_SIZE) return picked;
  const others = shuffle(firstLesson.exercises, random).filter((exercise) => !picked.includes(exercise));
  return [...picked, ...others].slice(0, HEART_PRACTICE_SIZE);
}
