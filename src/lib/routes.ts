import type { Route, Unit } from '../types/lesson';
import type { LastLesson } from './continueLesson';
import type { Progress } from './progress';

/** Las unidades de una ruta, en orden. */
export function getRouteUnits(route: Route, units: Unit[]): Unit[] {
  return route.unitIds.flatMap((id) => units.find((unit) => unit.id === id) ?? []);
}

/** Cuántas lecciones de la ruta se han completado, y cuántas tiene. */
export function getRouteProgress(route: Route, units: Unit[], completedLessonIds: string[]) {
  const lessons = getRouteUnits(route, units).flatMap((unit) => unit.lessons);
  const done = lessons.filter((lesson) => completedLessonIds.includes(lesson.id)).length;
  return { done, total: lessons.length };
}

/** Lo que dice qué lecciones se usaron por última vez. */
type RecentProgress = Pick<LastLesson, 'lastLessonId' | 'inProgressLesson'> &
  Pick<Progress, 'completedLessonIds'>;

/** De la más reciente a la más antigua: la que está a medias, la última abierta y las completadas. */
const getRecentLessonIds = ({ inProgressLesson, lastLessonId, completedLessonIds }: RecentProgress) =>
  [inProgressLesson?.lessonId, lastLessonId, ...[...completedLessonIds].reverse()].filter((id) => id != null);

/** La ruta donde está una lección. Cada lección está en una sola. */
export function findLessonRoute(routes: Route[], units: Unit[], lessonId: string): Route | undefined {
  const unit = units.find(({ lessons }) => lessons.some(({ id }) => id === lessonId));
  return unit && routes.find(({ unitIds }) => unitIds.includes(unit.id));
}

/**
 * La ruta que se ve en Aprender: la elegida o, si aún no se ha elegido ninguna, la de la última lección que se usó.
 * Así, quien ya tenía progreso antes de que hubiera rutas sigue donde estaba. Sin progreso, es la primera.
 */
export function getCurrentRoute(
  routes: Route[],
  units: Unit[],
  chosenId: string | null,
  progress: RecentProgress,
): Route {
  const chosen = routes.find((route) => route.id === chosenId);
  if (chosen) return chosen;
  for (const lessonId of getRecentLessonIds(progress)) {
    const route = findLessonRoute(routes, units, lessonId);
    if (route) return route;
  }
  return routes[0];
}

/** Rutas que tenían varios libros, con las que ocupan su lugar. Sus `id` pueden seguir guardados en un dispositivo. */
const SPLIT_ROUTES: Record<string, string[]> = {
  exodus: ['exodus', 'joshua'],
  gospels: ['matthew', 'mark', 'luke'],
};

/**
 * Pone al día una ruta elegida antes de que cada libro tuviera la suya: de los libros en que se dividió, lleva al de la
 * última lección que se usó o, si no se usó ninguna, al primero.
 */
export function migrateChosenRoute(
  routes: Route[],
  units: Unit[],
  chosenId: string | null,
  progress: RecentProgress,
): string | null {
  const parts = chosenId && SPLIT_ROUTES[chosenId];
  if (!parts) return chosenId;
  const recent = getRecentLessonIds(progress).map((id) => findLessonRoute(routes, units, id)?.id);
  return recent.find((id) => id !== undefined && parts.includes(id)) ?? parts[0];
}

/**
 * Corrige las rutas guardadas junto a la última lección. Manda la lección, que nunca cambia de `id`: así valen el
 * progreso y las copias de antes de dividir una ruta, sin convertirlos ni subir de versión.
 */
export function updateLessonRoutes<T extends Partial<LastLesson>>(
  routes: Route[],
  units: Unit[],
  last: T,
): T {
  const { lastRouteId, lastLessonId, inProgressLesson } = last;
  const routeOf = (lessonId: string | null | undefined, savedId: string) =>
    (lessonId && findLessonRoute(routes, units, lessonId)?.id) || savedId;
  return {
    ...last,
    ...(lastRouteId && { lastRouteId: routeOf(lastLessonId, lastRouteId) }),
    ...(inProgressLesson && {
      inProgressLesson: {
        ...inProgressLesson,
        routeId: routeOf(inProgressLesson.lessonId, inProgressLesson.routeId),
      },
    }),
  };
}
