import type { NearMiss } from '../../lib/nearMiss';
import type { Exercise } from '../../types/lesson';

/** Contrato que cumplen todos los ejercicios. LessonRunner no sabe nada más de cada uno. */
export interface ExerciseProps<T extends Exercise = Exercise> {
  exercise: T;
  /** true tras pulsar «Comprobar»: la respuesta ya no cambia y se muestra la solución. */
  checked: boolean;
  /** El aviso «¡Casi lo tienes!» que está a la vista, con lo que hay que mover. Se quita en cuanto cambia la respuesta. */
  warning?: NearMiss;
  /**
   * Avisa en cada cambio: si la respuesta es correcta, o null mientras esté incompleta. Con `nearMiss`, el primer
   * fallo no cuenta y se puede corregir.
   */
  onAnswer: (isCorrect: boolean | null, nearMiss?: NearMiss) => void;
  /**
   * Para los que se comprueban solos (`isSelfChecking`), en vez de `onAnswer`: avisa de cada intento. Con `isComplete`
   * ya está resuelto y sale la explicación.
   */
  onAttempt: (isCorrect: boolean, isComplete: boolean) => void;
}
