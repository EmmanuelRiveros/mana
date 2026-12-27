/** Regla de «¡Casi lo tienes!»: la primera vez que solo falta intercambiar dos sucesos, se avisa en vez de fallar. */

/** Un orden completo al que solo le falta intercambiar dos sucesos. */
export interface NearMiss {
  order: string[];
  correctCount: number;
  total: number;
}

export type Verdict = 'correct' | 'almost' | 'wrong';

/** Con los mismos ids en los dos órdenes, dos puestos distintos son siempre un par intercambiado. */
export function findNearMiss(order: string[], correctOrderIds: string[]): NearMiss | undefined {
  const total = correctOrderIds.length;
  if (order.length !== total) return undefined;
  const wrongCount = order.filter((id, index) => id !== correctOrderIds[index]).length;
  return wrongCount === 2 ? { order, correctCount: total - wrongCount, total } : undefined;
}

/** `warned` es el orden que ya recibió el aviso en este turno, si lo hubo: solo se avisa una vez. */
export function judge(isCorrect: boolean, nearMiss?: NearMiss, warned?: NearMiss): Verdict {
  if (isCorrect) return 'correct';
  return nearMiss && !warned ? 'almost' : 'wrong';
}

/** El mismo orden que recibió el aviso no se puede comprobar otra vez: así un doble toque no quita una vida. */
export function isSameTry(nearMiss?: NearMiss, warned?: NearMiss): boolean {
  if (!nearMiss || !warned) return false;
  return nearMiss.order.every((id, index) => id === warned.order[index]);
}
