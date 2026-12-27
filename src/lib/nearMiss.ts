/** Regla de «¡Casi lo tienes!»: la primera vez que solo queda un error al ordenar, se avisa en vez de fallar. */

/**
 * - `swap`: hay dos sucesos intercambiados.
 * - `move_one`: un solo suceso está fuera de lugar y, al hacerlo, desplazó a otros. Ej. el último puesto primero.
 */
export type NearMissKind = 'swap' | 'move_one';

/** Un orden completo al que solo le queda un error. */
export interface NearMiss {
  kind: NearMissKind;
  order: string[];
  correctCount: number;
  total: number;
}

export type Verdict = 'correct' | 'almost' | 'wrong';

/** Con 3 sucesos, mover uno arregla casi cualquier orden: ahí solo cuenta el intercambio. */
const MIN_EVENTS_TO_MOVE_ONE = 4;

/** Cuántos elementos tiene la subsecuencia estrictamente creciente más larga. Ej. 3 en [3, 0, 1, 2]. */
export function longestIncreasing(positions: number[]): number {
  const lengths: number[] = [];
  for (const [index, position] of positions.entries()) {
    lengths.push(
      1 + Math.max(0, ...lengths.filter((_, other) => other < index && positions[other] < position)),
    );
  }
  return Math.max(0, ...lengths);
}

/** Espera los mismos ids en los dos órdenes. Sin errores, incompleto o con más de uno, no devuelve nada. */
export function findNearMiss(order: string[], correctOrderIds: string[]): NearMiss | undefined {
  const total = correctOrderIds.length;
  if (order.length !== total) return undefined;
  const positions = order.map((id) => correctOrderIds.indexOf(id));
  const wrongCount = positions.filter((position, index) => position !== index).length;
  const found = (kind: NearMissKind): NearMiss => ({ kind, order, correctCount: total - wrongCount, total });
  if (wrongCount === 2) return found('swap');
  if (total >= MIN_EVENTS_TO_MOVE_ONE && longestIncreasing(positions) === total - 1) return found('move_one');
  return undefined;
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
