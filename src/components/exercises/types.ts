import type { NearMiss } from '../../lib/nearMiss';
import type { Exercise } from '../../types/lesson';

/** Contrato que cumplen todos los ejercicios. LessonRunner no sabe nada más de cada uno. */
export interface ExerciseProps<T extends Exercise = Exercise> {
  exercise: T;
  /** true tras pulsar «Comprobar»: la respuesta ya no cambia y se muestra la solución. */
  checked: boolean;
  /** Elementos resaltados por el aviso «¡Casi lo tienes!». Se vacía en cuanto cambia la respuesta. */
  flaggedIds: string[];
  /**
   * Avisa en cada cambio: si la respuesta es correcta, o null mientras esté incompleta. Con `nearMiss`, el primer
   * fallo no cuenta y se puede corregir.
   */
  onAnswer: (isCorrect: boolean | null, nearMiss?: NearMiss) => void;
}
