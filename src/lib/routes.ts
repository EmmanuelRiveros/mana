import type { Route, Unit } from '../types/lesson';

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

/**
 * La ruta que se ve en Aprender: la elegida o, si aún no se ha elegido ninguna, la de la última lección completada.
 * Así, quien ya tenía progreso antes de que hubiera rutas sigue donde estaba. Sin progreso, es la primera.
 */
export function getCurrentRoute(
  routes: Route[],
  units: Unit[],
  chosenId: string | null,
  completedLessonIds: string[],
): Route {
  const lastLessonId = completedLessonIds.at(-1);
  const lastUnit = units.find((unit) => unit.lessons.some((lesson) => lesson.id === lastLessonId));
  return (
    routes.find((route) => route.id === chosenId) ??
    routes.find((route) => lastUnit && route.unitIds.includes(lastUnit.id)) ??
    routes[0]
  );
}
