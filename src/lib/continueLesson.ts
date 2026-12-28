import type { Lesson, Route, Unit } from '../types/lesson';
import { getLessonStatus, type Progress } from './progress';
import { getCurrentRoute, getRouteUnits } from './routes';

/** Regla del botón «Continuar» de Aprender: qué se guarda de la última lección y a cuál lleva. */

/** Dónde se quedó una lección. Los ejercicios fallados vuelven al final, en el orden en que se fallaron. */
export interface LessonPoint {
  /** Turno por el que se sigue, desde 0. Tras el último ejercicio van los repasos. */
  exerciseIndex: number;
  /** Ejercicios que se fallaron al primer intento, desde 0. */
  failedIndexes: number[];
}

export interface InProgressLesson extends LessonPoint {
  routeId: string;
  lessonId: string;
  /** Cuántos ejercicios tenía la lección. Si una actualización los cambia, este punto ya no sirve. */
  exerciseCount: number;
}

/** Se guarda junto al progreso. Un progreso anterior no lo trae y empieza con `INITIAL_LAST_LESSON`. */
export interface LastLesson {
  lastRouteId: string | null;
  /** La última lección que se empezó o se completó. */
  lastLessonId: string | null;
  /** La lección sin completar que se dejó a medias. */
  inProgressLesson: InProgressLesson | null;
}

export const INITIAL_LAST_LESSON: LastLesson = {
  lastRouteId: null,
  lastLessonId: null,
  inProgressLesson: null,
};

export interface ContinueTarget {
  route: Route;
  lesson: Lesson;
  /** Dónde seguir, o null para abrirla desde el inicio. */
  point: LessonPoint | null;
  /** Es la primera lección de alguien que aún no ha empezado ninguna. */
  isFirst: boolean;
}

/** Si ya hizo algo: una lección, aunque quedara a medias, o un versículo del día. */
export const hasStarted = (
  progress: LastLesson & Pick<Progress, 'completedLessonIds' | 'lastStudyDate'>,
): boolean =>
  progress.completedLessonIds.length > 0 ||
  progress.lastLessonId !== null ||
  progress.inProgressLesson !== null ||
  progress.lastStudyDate !== null;

/** Qué dice el botón: seguir lo que está a medias, abrir la siguiente o empezar por primera vez. */
export function getContinueKind({ point, isFirst }: ContinueTarget): 'start' | 'next' | 'resume' {
  if (isFirst) return 'start';
  return point ? 'resume' : 'next';
}

/** Al completar una lección ya no está a medias. Si la que quedó a medias es otra, se conserva. */
export function finishLesson(last: LastLesson, routeId: string, lessonId: string): LastLesson {
  const { inProgressLesson } = last;
  return {
    lastRouteId: routeId,
    lastLessonId: lessonId,
    inProgressLesson: inProgressLesson?.lessonId === lessonId ? null : inProgressLesson,
  };
}

/** Lo que se ha completado de la lección: lo acertado a la primera y lo ya repasado. */
export const getDoneCount = ({ exerciseIndex, failedIndexes }: LessonPoint) =>
  exerciseIndex - failedIndexes.length;

const isIndex = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

/** Si se puede llegar a ese punto en una lección con esos ejercicios. */
function isPointIn({ exerciseIndex, failedIndexes }: LessonPoint, exerciseCount: number): boolean {
  const answered = Math.min(exerciseIndex, exerciseCount);
  return (
    exerciseIndex < exerciseCount + failedIndexes.length &&
    failedIndexes.every(
      (failed, position) => failed < answered && (position === 0 || failedIndexes[position - 1] < failed),
    )
  );
}

const readId = (value: unknown) => (typeof value === 'string' && value !== '' ? value : null);

function readInProgressLesson(value: unknown): InProgressLesson | null {
  if (typeof value !== 'object' || value === null) return null;
  const saved = value as Record<keyof InProgressLesson, unknown>;
  const { exerciseIndex, exerciseCount, failedIndexes } = saved;
  const routeId = readId(saved.routeId);
  const lessonId = readId(saved.lessonId);
  if (!routeId || !lessonId || !isIndex(exerciseIndex) || !isIndex(exerciseCount)) return null;
  if (!Array.isArray(failedIndexes) || !failedIndexes.every(isIndex)) return null;
  const lesson = { routeId, lessonId, exerciseIndex, exerciseCount, failedIndexes };
  return isPointIn(lesson, exerciseCount) ? lesson : null;
}

/**
 * Lee estos datos de una copia sin fiarse de ella. Lo que falte o no sirva queda vacío: solo es un atajo, así que
 * nunca impide recuperar el resto del progreso.
 */
export function readLastLesson(data: Record<string, unknown>): LastLesson {
  return {
    lastRouteId: readId(data.lastRouteId),
    lastLessonId: readId(data.lastLessonId),
    inProgressLesson: readInProgressLesson(data.inProgressLesson),
  };
}

/**
 * A dónde lleva «Continuar»: a la lección a medias; si no la hay, a la siguiente de la última ruta; y si esa ruta
 * está completa, a la primera pendiente de las demás. Quien no ha empezado ninguna va a la primera de la ruta que
 * tiene abierta (`openRouteId`). Es null si ya están todas.
 */
export function getContinueTarget(
  routes: Route[],
  units: Unit[],
  progress: LastLesson & Pick<Progress, 'completedLessonIds'>,
  openRouteId: string | null = null,
): ContinueTarget | null {
  const { completedLessonIds, lastRouteId, lastLessonId, inProgressLesson } = progress;
  const isFirst = !lastLessonId && !inProgressLesson && completedLessonIds.length === 0;

  const findAvailable = (route: Route, lessonId?: string) => {
    const lessons = getRouteUnits(route, units).flatMap((unit) => unit.lessons);
    const ids = lessons.map((lesson) => lesson.id);
    return lessons.find(
      ({ id }) =>
        (lessonId === undefined || id === lessonId) &&
        getLessonStatus(id, ids, completedLessonIds) === 'available',
    );
  };

  if (inProgressLesson) {
    for (const route of routes) {
      const lesson = findAvailable(route, inProgressLesson.lessonId);
      if (!lesson) continue;
      const { exerciseCount, exerciseIndex, failedIndexes } = inProgressLesson;
      const isCurrent =
        lesson.exercises.length === exerciseCount && isPointIn(inProgressLesson, exerciseCount);
      return { route, lesson, point: isCurrent ? { exerciseIndex, failedIndexes } : null, isFirst };
    }
  }

  // Un progreso anterior no tiene `lastRouteId`: vale la ruta de la última lección completada.
  const lastRoute = getCurrentRoute(routes, units, isFirst ? openRouteId : lastRouteId, completedLessonIds);
  for (const route of [lastRoute, ...routes.filter((other) => other !== lastRoute)]) {
    const lesson = findAvailable(route);
    if (lesson) return { route, lesson, point: null, isFirst };
  }
  return null;
}
