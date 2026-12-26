import type { Exercise } from '../../types/lesson';

/** Contrato que cumplen todos los ejercicios. LessonRunner no sabe nada más de cada uno. */
export interface ExerciseProps<T extends Exercise = Exercise> {
  exercise: T;
  /** true tras pulsar «Comprobar»: la respuesta ya no cambia y se muestra la solución. */
  checked: boolean;
  /** Avisa en cada cambio: si la respuesta es correcta, o null mientras esté incompleta. */
  onAnswer: (isCorrect: boolean | null) => void;
}
