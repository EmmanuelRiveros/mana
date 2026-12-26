import { toDateKey, toDayNumber } from './date';

export const MAX_HEARTS = 5;
/** Tiempo que tarda en recuperarse cada vida. */
export const HEART_RECHARGE_MS = 30 * 60 * 1000;
export const DAILY_VERSE_XP = 5;

export interface Progress {
  xp: number;
  /** Días seguidos hasta `lastStudyDate`. Para mostrarla, usa `getStreak`, que ve si ya se perdió. */
  streak: number;
  /** La racha más larga que se ha alcanzado. */
  bestStreak: number;
  /** Último día con algo completado, como AAAA-MM-DD en hora local. */
  lastStudyDate: string | null;
  /** Vidas que había en `heartsUpdatedAt`. Para mostrarlas, usa `getHearts`, que suma las recuperadas. */
  hearts: number;
  heartsUpdatedAt: number;
  completedLessonIds: string[];
  /** Último día en que se completó el versículo del día. */
  lastDailyVerseDate: string | null;
  /** Versículos del día completados alguna vez. */
  completedVerseIds: string[];
}

export const INITIAL_PROGRESS: Progress = {
  xp: 0,
  streak: 0,
  bestStreak: 0,
  lastStudyDate: null,
  hearts: MAX_HEARTS,
  heartsUpdatedAt: 0,
  completedLessonIds: [],
  lastDailyVerseDate: null,
  completedVerseIds: [],
};

export type LessonStatus = 'locked' | 'available' | 'completed';

function daysSinceStudy(progress: Progress, now: Date): number {
  if (!progress.lastStudyDate) return Infinity;
  return toDayNumber(toDateKey(now)) - toDayNumber(progress.lastStudyDate);
}

/** Racha vigente: se conserva durante el día siguiente al último estudio y después vuelve a 0. */
export function getStreak(progress: Progress, now: Date): number {
  return daysSinceStudy(progress, now) <= 1 ? progress.streak : 0;
}

export function hasStudiedToday(progress: Progress, now: Date): boolean {
  return progress.lastStudyDate === toDateKey(now);
}

export function isDailyVerseDone(progress: Progress, now: Date): boolean {
  return progress.lastDailyVerseDate === toDateKey(now);
}

function recoveredHearts(progress: Progress, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - progress.heartsUpdatedAt) / HEART_RECHARGE_MS));
}

export function getHearts(progress: Progress, now: Date): number {
  return Math.min(MAX_HEARTS, progress.hearts + recoveredHearts(progress, now));
}

/** Milisegundos hasta recuperar la próxima vida, o null si están todas. */
export function getNextHeartMs(progress: Progress, now: Date): number | null {
  if (getHearts(progress, now) === MAX_HEARTS) return null;
  const elapsed = Math.max(0, now.getTime() - progress.heartsUpdatedAt);
  return HEART_RECHARGE_MS - (elapsed % HEART_RECHARGE_MS);
}

/** Con todas las vidas no hay recarga en marcha: empezaría ahora. Si la hay, conserva el tiempo ya esperado. */
function getRechargeStart(progress: Progress, now: Date): number {
  if (getHearts(progress, now) === MAX_HEARTS) return now.getTime();
  return progress.heartsUpdatedAt + recoveredHearts(progress, now) * HEART_RECHARGE_MS;
}

export function loseHeart(progress: Progress, now: Date): Progress {
  const hearts = Math.max(0, getHearts(progress, now) - 1);
  return { ...progress, hearts, heartsUpdatedAt: getRechargeStart(progress, now) };
}

function addStudy(progress: Progress, xp: number, now: Date): Progress {
  const streak = hasStudiedToday(progress, now) ? progress.streak : getStreak(progress, now) + 1;
  const bestStreak = Math.max(progress.bestStreak, streak);
  return { ...progress, xp: progress.xp + xp, streak, bestStreak, lastStudyDate: toDateKey(now) };
}

/** Repetir una lección cuenta para la racha, pero no vuelve a dar XP. */
export function completeLesson(progress: Progress, lessonId: string, xpReward: number, now: Date): Progress {
  if (progress.completedLessonIds.includes(lessonId)) return addStudy(progress, 0, now);
  return {
    ...addStudy(progress, xpReward, now),
    completedLessonIds: [...progress.completedLessonIds, lessonId],
  };
}

/** Devuelve una vida, sin pasar del máximo. Cuenta para la racha y no da XP. */
export function completeHeartPractice(progress: Progress, now: Date): Progress {
  return {
    ...addStudy(progress, 0, now),
    hearts: Math.min(MAX_HEARTS, getHearts(progress, now) + 1),
    heartsUpdatedAt: getRechargeStart(progress, now),
  };
}

/** `dateKey` es el día del versículo. Si se termina pasada la medianoche, el del día nuevo sigue pendiente. */
export function completeDailyVerse(
  progress: Progress,
  verseId: string,
  dateKey: string,
  now: Date,
): Progress {
  if (progress.lastDailyVerseDate === dateKey) return progress;
  const { completedVerseIds } = progress;
  return {
    ...addStudy(progress, DAILY_VERSE_XP, now),
    lastDailyVerseDate: dateKey,
    completedVerseIds: completedVerseIds.includes(verseId)
      ? completedVerseIds
      : [...completedVerseIds, verseId],
  };
}

/** Una lección se abre al completar la anterior. `lessonIds` va en el orden de la ruta, con todas las unidades. */
export function getLessonStatus(lessonId: string, lessonIds: string[], completedIds: string[]): LessonStatus {
  if (completedIds.includes(lessonId)) return 'completed';
  const index = lessonIds.indexOf(lessonId);
  return index === 0 || completedIds.includes(lessonIds[index - 1]) ? 'available' : 'locked';
}
