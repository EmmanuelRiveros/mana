import { toDayNumber } from './date';
import type { Progress } from './progress';

/** Los campos de `LastLesson` no la suben: son opcionales y, si faltan, la tienda usa su valor inicial. */
export const PROGRESS_VERSION = 2;

/** Versículos que se turnaban con la versión 1. El banco actual es mayor y da otro para la misma fecha. */
const VERSE_IDS_V1 = ['dv-salmo-23-1', 'dv-isaias-41-10', 'dv-filipenses-4-6'];

type ProgressV1 = Omit<Progress, 'bestStreak' | 'completedVerseIds'>;

/**
 * Pone al día un progreso guardado por una versión anterior, sin perder nada. La versión 1 no guardaba la mejor
 * racha ni los versículos del día completados: se parte de la última racha y del último versículo, que sí se saben.
 */
export function migrateProgress(saved: unknown, version: number): Progress {
  if (version >= PROGRESS_VERSION) return saved as Progress;
  const old = saved as ProgressV1;
  const { lastDailyVerseDate } = old;
  const completedVerseIds = lastDailyVerseDate
    ? [VERSE_IDS_V1[toDayNumber(lastDailyVerseDate) % VERSE_IDS_V1.length]]
    : [];
  return { ...old, bestStreak: old.streak, completedVerseIds };
}
