import type { DailyVerse } from '../types/lesson';
import { toDayNumber } from './date';

/**
 * Versículo que toca en una fecha local AAAA-MM-DD. Primero busca uno con esa fecha exacta.
 * Si no hay, los "default" se turnan, uno por día, de modo que la misma fecha da siempre el mismo versículo.
 */
export function getDailyVerse(verses: DailyVerse[], dateKey: string): DailyVerse | undefined {
  const exact = verses.find((verse) => verse.dateKey === dateKey);
  if (exact) return exact;
  const rotation = verses.filter((verse) => verse.dateKey === 'default');
  return rotation[toDayNumber(dateKey) % rotation.length];
}
