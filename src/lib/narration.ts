import type { DailyVerse, Exercise, Lesson } from '../types/lesson';

/** Un texto que se puede escuchar. `key` es el nombre de su audio: public/audio/{idioma}/{key}.mp3 */
export interface Narration {
  key: string;
  text: string;
}

/** Los `id` son iguales en todos los idiomas, así que las claves también. La usan la app y scripts/make-audio.ts. */
export const narrateVerse = (id: string, text: string): Narration => ({ key: `${id}-verse`, text });
export const narrateContext = (id: string, text: string): Narration => ({ key: `${id}-context`, text });
export const narrateExplanation = ({ id, explanation }: Exercise): Narration => ({
  key: `${id}-explanation`,
  text: explanation,
});
export const narratePrompt = ({ id, prompt }: Exercise): Narration => ({ key: `${id}-prompt`, text: prompt });
export const narrateStatement = (id: string, statement: string): Narration => ({
  key: `${id}-statement`,
  text: statement,
});

/** Lo que se lee al entrar a un ejercicio: el enunciado y, en verdadero o falso, la afirmación. */
export function narrateExercise(exercise: Exercise): Narration[] {
  const prompt = narratePrompt(exercise);
  return exercise.type === 'true_false'
    ? [prompt, narrateStatement(exercise.id, exercise.statement)]
    : [prompt];
}

const narrateExercises = (exercises: Exercise[]) =>
  exercises.flatMap((exercise) => [...narrateExercise(exercise), narrateExplanation(exercise)]);

/** Todos los textos de una lección que se pueden escuchar. */
export const narrateLesson = (lesson: Lesson): Narration[] => [
  narrateVerse(lesson.id, lesson.verseText),
  narrateContext(lesson.id, lesson.contextNote),
  ...narrateExercises(lesson.exercises),
];

/** Todos los textos de un versículo del día que se pueden escuchar. */
export const narrateDailyVerse = (verse: DailyVerse): Narration[] => [
  narrateVerse(verse.id, verse.text),
  narrateContext(verse.id, verse.context),
  ...narrateExercises(verse.exercises),
];
