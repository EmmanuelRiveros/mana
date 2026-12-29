/** Un ejercicio de «Emparejar parejas» para las pruebas. No está en `src/data/`: nunca llega a la app publicada. */
import { readFileSync } from 'node:fs';
import type { Language } from '../../src/i18n';
import type { MatchPairsExercise, Unit } from '../../src/types/lesson';

export const MATCH_PAIRS: Record<Language, MatchPairsExercise> = JSON.parse(
  readFileSync(new URL('matchPairs.json', import.meta.url), 'utf8'),
);

/** Las mismas unidades, con el ejercicio de prueba en lugar del primero de la primera lección. */
export function withMatchPairs(units: Unit[], language: Language): Unit[] {
  const copy = structuredClone(units);
  copy[0].lessons[0].exercises[0] = structuredClone(MATCH_PAIRS[language]);
  return copy;
}
